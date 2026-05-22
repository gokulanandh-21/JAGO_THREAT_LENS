import os
import json
import requests
from typing import List, Dict

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
CLAUDE_MODEL = "claude-sonnet-4-20250514"
ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"

SYSTEM_PROMPT = """You are a senior threat analyst at a SOC. Given security alerts, provide:
1) Attack pattern summary - what's happening across the environment
2) MITRE ATT&CK mapping - tactic + technique IDs for each alert type
3) Affected assets - which IPs/systems are impacted
4) Recommended immediate actions - step by step
5) IOCs to block - IPs, patterns to watch

Be concise, structured, and actionable. Use markdown formatting."""

CACHED_REPORT = None
CACHED_ALERTS_HASH = None

def deep_analysis(alerts: list) -> str:
    global CACHED_REPORT, CACHED_ALERTS_HASH

    if not ANTHROPIC_API_KEY:
        return _fallback_report(alerts)

    alerts_hash = json.dumps([{
        "severity": a.get("severity"),
        "threat_type": a.get("threat_type"),
        "source_ip": a.get("source_ip", "unknown"),
        "mitre_tactic": a.get("mitre_tactic", "")
    } for a in alerts], sort_keys=True)

    if CACHED_ALERTS_HASH == alerts_hash and CACHED_REPORT:
        return CACHED_REPORT

    alert_summary = []
    for a in alerts:
        alert_summary.append({
            "severity": a.get("severity", "LOW"),
            "threat_type": a.get("threat_type", "Unknown"),
            "source_ip": a.get("source_ip", "unknown"),
            "mitre_tactic": a.get("mitre_tactic", ""),
            "confidence": a.get("confidence", 0.0),
        })

    try:
        payload = {
            "model": CLAUDE_MODEL,
            "max_tokens": 2000,
            "system": SYSTEM_PROMPT,
            "messages": [
                {
                    "role": "user",
                    "content": f"Analyze these security alerts:\n\n{json.dumps(alert_summary, indent=2)}"
                }
            ]
        }

        headers = {
            "x-api-key": ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json"
        }

        resp = requests.post(ANTHROPIC_URL, json=payload, headers=headers, timeout=60)
        resp.raise_for_status()
        content = resp.json()["content"][0]["text"]

        CACHED_REPORT = content
        CACHED_ALERTS_HASH = alerts_hash
        return content

    except Exception as e:
        print(f"Claude API error: {e}")
        return _fallback_report(alerts)


def _fallback_report(alerts: list) -> str:
    critical = [a for a in alerts if a.get("severity") == "CRITICAL"]
    high = [a for a in alerts if a.get("severity") == "HIGH"]
    medium = [a for a in alerts if a.get("severity") == "MEDIUM"]
    total = len(alerts)

    return f"""## Threat Analysis Report

### Attack Pattern Summary
- **Total Alerts**: {total}
- **Critical**: {len(critical)} | **High**: {len(high)} | **Medium**: {len(medium)}
- **Top Threat Types**: {', '.join(set(a.get('threat_type', 'Unknown') for a in alerts[:5]))}

### MITRE ATT&CK Mapping
| Alert Type | Tactic | Technique |
|---|---|---|
{chr(10).join(f"| {a.get('threat_type', 'Unknown')} | {a.get('mitre_tactic', 'T1078').split(' - ')[1] if ' - ' in a.get('mitre_tactic', '') else a.get('mitre_tactic', 'Unknown')} | {a.get('mitre_tactic', 'T1078').split(' - ')[0] if ' - ' in a.get('mitre_tactic', '') else 'T1078'} |" for a in alerts[:8])}

### Affected Assets
{', '.join(set(a.get('source_ip', 'unknown') for a in alerts[:10]))}

### Recommended Actions
1. Isolate affected systems immediately
2. Block suspicious IPs at firewall level
3. Review authentication logs for unauthorized access
4. Run full antivirus scan on affected endpoints
5. Enable additional logging for forensic analysis

### IOCs to Block
{chr(10).join(f'- {a.get("source_ip", "unknown")} ({a.get("threat_type", "Unknown")})' for a in alerts[:5])}
"""
