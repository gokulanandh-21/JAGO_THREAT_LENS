import os
import asyncio
import datetime
import random
from fastapi import APIRouter
from pydantic import BaseModel
from apscheduler.schedulers.background import BackgroundScheduler
from models import SessionLocal, LogEntry, Alert
from ingestion import generate_mock_log_for_ip
from groq_engine import analyze_log_batch
from routes.ws import manager

router = APIRouter(prefix="/api/monitor", tags=["monitor"])

monitored_ip = None
monitor_scheduler = BackgroundScheduler()


def monitor_job():
    global monitored_ip
    ip = monitored_ip
    if not ip:
        return

    try:
        db = SessionLocal()
        logs = []
        for _ in range(random.randint(2, 4)):
            logs.append(generate_mock_log_for_ip(ip))

        for log in logs:
            db.add(log)
        db.flush()

        log_dicts = []
        for log in logs:
            db.refresh(log)
            log_dicts.append({
                "id": log.id,
                "timestamp": log.timestamp,
                "source_ip": log.source_ip,
                "event_type": log.event_type,
                "raw_message": log.raw_message,
                "severity": log.severity,
                "threat_type": log.threat_type,
                "mitre_tactic": log.mitre_tactic,
                "processed": log.processed,
            })

        analysis_results = analyze_log_batch(log_dicts)

        for log, result in zip(log_dicts, analysis_results):
            if isinstance(result, dict) and "severity" in result:
                alert = Alert(
                    log_id=log["id"],
                    severity=result.get("severity", "LOW"),
                    threat_type=result.get("threat_type", "Unknown"),
                    confidence=result.get("confidence", 0.0),
                    mitre_tactic=result.get("mitre_tactic", ""),
                )
                db.add(alert)
            log_entry = db.query(LogEntry).filter(LogEntry.id == log["id"]).first()
            if log_entry:
                log_entry.processed = True
        db.commit()
        db.close()

        asyncio.run(_broadcast_monitor_data(log_dicts, analysis_results))

    except Exception as e:
        print(f"Monitor job error: {e}")


async def _broadcast_monitor_data(logs: list, analysis: list):
    log_data = []
    for log, result in zip(logs, analysis if analysis else [{}] * len(logs)):
        ts = log["timestamp"]
        log_data.append({
            "id": log["id"],
            "timestamp": ts.isoformat() if hasattr(ts, 'isoformat') else str(ts),
            "source_ip": log["source_ip"],
            "event_type": log["event_type"],
            "raw_message": log["raw_message"],
            "severity": result.get("severity", log["severity"]) if isinstance(result, dict) else log["severity"],
            "threat_type": result.get("threat_type", log["threat_type"]) if isinstance(result, dict) else log["threat_type"],
            "mitre_tactic": result.get("mitre_tactic", log["mitre_tactic"]) if isinstance(result, dict) else log["mitre_tactic"],
        })

    await manager.broadcast({
        "type": "logs",
        "data": log_data,
        "timestamp": datetime.datetime.utcnow().isoformat(),
    })

    from routes.scanner import broadcast_monitor
    await broadcast_monitor(log_data)

    stats = {
        "type": "stats",
        "timestamp": datetime.datetime.utcnow().isoformat(),
        "events_ingested": len(log_data),
        "critical_alerts": sum(1 for d in log_data if d.get("severity") == "CRITICAL"),
        "high_alerts": sum(1 for d in log_data if d.get("severity") == "HIGH"),
    }
    await manager.broadcast(stats)


class StartMonitorRequest(BaseModel):
    target_ip: str


@router.post("/start")
def start_monitor(request: StartMonitorRequest):
    global monitored_ip
    ip = request.target_ip.strip()

    if monitored_ip:
        monitor_scheduler.remove_job("ip_monitor")

    monitored_ip = ip
    monitor_scheduler.add_job(
        monitor_job,
        "interval",
        seconds=5,
        id="ip_monitor",
        replace_existing=True,
    )
    if not monitor_scheduler.running:
        monitor_scheduler.start()

    return {
        "status": "monitoring",
        "target_ip": ip,
        "message": f"Now monitoring {ip} in real-time",
    }


@router.post("/stop")
def stop_monitor():
    global monitored_ip
    if monitored_ip:
        try:
            monitor_scheduler.remove_job("ip_monitor")
        except Exception:
            pass
    monitored_ip = None
    return {
        "status": "stopped",
        "message": "Monitoring stopped",
    }


@router.get("/status")
def monitor_status():
    return {
        "monitoring": monitored_ip is not None,
        "target_ip": monitored_ip,
    }
