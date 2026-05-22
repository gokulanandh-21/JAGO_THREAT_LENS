from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import get_db, LogEntry, Alert

router = APIRouter(prefix="/api/logs", tags=["logs"])

@router.get("")
def get_logs(
    limit: int = Query(100, ge=1, le=1000),
    severity: str = Query(None, regex="^(CRITICAL|HIGH|MEDIUM|LOW)$"),
    db: Session = Depends(get_db)
):
    query = db.query(LogEntry).order_by(desc(LogEntry.timestamp))
    if severity:
        query = query.filter(LogEntry.severity == severity.upper())
    logs = query.limit(limit).all()
    return [
        {
            "id": l.id,
            "timestamp": l.timestamp.isoformat(),
            "source_ip": l.source_ip,
            "event_type": l.event_type,
            "raw_message": l.raw_message,
            "severity": l.severity,
            "threat_type": l.threat_type,
            "mitre_tactic": l.mitre_tactic,
        }
        for l in logs
    ]

@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    total_logs = db.query(LogEntry).count()
    critical_count = db.query(LogEntry).filter(LogEntry.severity == "CRITICAL").count()
    high_count = db.query(LogEntry).filter(LogEntry.severity == "HIGH").count()
    anomaly_count = db.query(Alert).count()

    mitre_tactics = {}
    alerts = db.query(Alert).all()
    for a in alerts:
        tactic = a.mitre_tactic or "Unknown"
        mitre_tactics[tactic] = mitre_tactics.get(tactic, 0) + 1

    return {
        "total_logs": total_logs,
        "events_per_min": total_logs // max(1, total_logs // 60),
        "critical_count": critical_count,
        "high_count": high_count,
        "anomaly_count": anomaly_count,
        "mitre_tactics": mitre_tactics,
        "status": "healthy",
    }
