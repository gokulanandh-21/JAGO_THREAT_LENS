from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import get_db, Alert, LogEntry
from claude_engine import deep_analysis
from groq_engine import analyze_log_batch
from cve_lookup import lookup_cve
import threading
from datetime import datetime
from typing import List, Optional

class ScanLogEntry(BaseModel):
    raw_message: str
    source_ip: Optional[str] = "0.0.0.0"
    event_type: Optional[str] = "Manual Input"
    timestamp: Optional[str] = None

class ScanRequest(BaseModel):
    logs: List[ScanLogEntry]
    deep_analysis: bool = True

router = APIRouter(prefix="/api/analysis", tags=["analysis"])

latest_report = "No analysis has been run yet. Trigger an analysis to get actionable threat intelligence."
analysis_lock = threading.Lock()

@router.get("/latest")
def get_latest_analysis():
    return {
        "report": latest_report,
        "generated_at": "Latest",
    }

@router.post("/trigger")
def trigger_analysis(db: Session = Depends(get_db)):
    global latest_report
    alerts_data = []
    unacknowledged = db.query(Alert).filter(Alert.acknowledged == False).order_by(desc(Alert.created_at)).limit(25).all()

    for a in unacknowledged:
        log = None
        source_ip = "unknown"
        if a.log_id:
            from models import LogEntry
            log = db.query(LogEntry).filter(LogEntry.id == a.log_id).first()
            if log and log.source_ip:
                source_ip = log.source_ip

        alerts_data.append({
            "severity": a.severity,
            "threat_type": a.threat_type or "Unknown",
            "source_ip": source_ip,
            "mitre_tactic": a.mitre_tactic or "",
            "confidence": a.confidence,
        })

    if not alerts_data:
        return {"report": "No unacknowledged alerts to analyze.", "generated_at": "now"}

    with analysis_lock:
        latest_report = deep_analysis(alerts_data)

    return {
        "report": latest_report,
        "generated_at": "now",
        "alerts_analyzed": len(alerts_data),
    }

@router.post("/scan")
def scan_logs(request: ScanRequest):
    if not request.logs:
        raise HTTPException(status_code=400, detail="No logs provided")

    log_dicts = []
    for i, log in enumerate(request.logs):
        log_dicts.append({
            "id": i + 1,
            "timestamp": log.timestamp or datetime.utcnow().isoformat(),
            "source_ip": log.source_ip or "0.0.0.0",
            "event_type": log.event_type or "Manual Input",
            "raw_message": log.raw_message,
            "severity": "LOW",
        })

    analysis_results = analyze_log_batch(log_dicts)

    alerts_data = []
    for log, result in zip(log_dicts, analysis_results):
        if isinstance(result, dict):
            alerts_data.append({
                "log_id": log["id"],
                "raw_message": log["raw_message"],
                "source_ip": log["source_ip"],
                "severity": result.get("severity", "LOW"),
                "threat_type": result.get("threat_type", "Unknown"),
                "confidence": result.get("confidence", 0.0),
                "mitre_tactic": result.get("mitre_tactic", ""),
            })

    report = ""
    if request.deep_analysis and alerts_data:
        report = deep_analysis(alerts_data)

    return {
        "total_logs": len(log_dicts),
        "alerts_found": len(alerts_data),
        "critical": sum(1 for a in alerts_data if a["severity"] == "CRITICAL"),
        "high": sum(1 for a in alerts_data if a["severity"] == "HIGH"),
        "medium": sum(1 for a in alerts_data if a["severity"] == "MEDIUM"),
        "low": sum(1 for a in alerts_data if a["severity"] == "LOW"),
        "results": alerts_data,
        "deep_report": report,
    }

@router.get("/cve/{cve_id}")
def get_cve_analysis(cve_id: str):
    result = lookup_cve(cve_id)
    return result
