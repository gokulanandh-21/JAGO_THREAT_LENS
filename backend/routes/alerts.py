from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import get_db, Alert

router = APIRouter(prefix="/api/alerts", tags=["alerts"])

@router.get("")
def get_alerts(acknowledged: bool = None, db: Session = Depends(get_db)):
    query = db.query(Alert).order_by(desc(Alert.created_at))
    if acknowledged is not None:
        query = query.filter(Alert.acknowledged == acknowledged)
    alerts = query.limit(100).all()
    return [
        {
            "id": a.id,
            "log_id": a.log_id,
            "severity": a.severity,
            "threat_type": a.threat_type,
            "confidence": a.confidence,
            "mitre_tactic": a.mitre_tactic,
            "created_at": a.created_at.isoformat(),
            "acknowledged": a.acknowledged,
        }
        for a in alerts
    ]

@router.post("/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int = Path(...), db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        return {"error": "Alert not found"}
    alert.acknowledged = True
    db.commit()
    return {
        "id": alert.id,
        "acknowledged": True,
        "message": "Alert acknowledged successfully"
    }
