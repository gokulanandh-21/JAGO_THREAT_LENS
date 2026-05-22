import os
import json
import requests
from datetime import datetime
from models import SessionLocal, CVECache

NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"

def lookup_cve(cve_id: str) -> dict:
    if not cve_id or not cve_id.startswith("CVE-"):
        return {"error": "Invalid CVE ID format"}

    db = SessionLocal()
    try:
        cached = db.query(CVECache).filter(CVECache.cve_id == cve_id.upper()).first()
        if cached:
            return cached.data_json

        resp = requests.get(
            f"{NVD_API_URL}",
            params={"cveId": cve_id.upper()},
            timeout=15,
            headers={"User-Agent": "JAGOThreatLens/1.0"}
        )
        resp.raise_for_status()
        data = resp.json()

        vulnerability = data.get("vulnerabilities", [{}])[0].get("cve", {})
        metrics = vulnerability.get("metrics", {})
        cvss_v31 = metrics.get("cvssMetricV31", [{}])[0].get("cvssData", {})
        cvss_v30 = metrics.get("cvssMetricV30", [{}])[0].get("cvssData", {})
        cvss_data = cvss_v31 or cvss_v30

        result = {
            "cve_id": cve_id.upper(),
            "description": vulnerability.get("descriptions", [{}])[0].get("value", "No description"),
            "cvss_score": cvss_data.get("baseScore", "N/A"),
            "severity": cvss_data.get("baseSeverity", "UNKNOWN"),
            "published_date": vulnerability.get("published", "Unknown"),
            "vector": cvss_data.get("vectorString", "N/A"),
            "attack_vector": cvss_data.get("attackVector", "N/A"),
            "privileges_required": cvss_data.get("privilegesRequired", "N/A"),
            "user_interaction": cvss_data.get("userInteraction", "N/A"),
        }

        cache_entry = CVECache(
            cve_id=cve_id.upper(),
            data_json=result,
            cached_at=datetime.utcnow()
        )
        db.add(cache_entry)
        db.commit()

        return result

    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 404:
            return {"error": f"CVE {cve_id} not found", "cve_id": cve_id}
        return {"error": f"NVD API error: {str(e)[:100]}", "cve_id": cve_id}
    except Exception as e:
        return {"error": f"Lookup failed: {str(e)[:100]}", "cve_id": cve_id}
    finally:
        db.close()
