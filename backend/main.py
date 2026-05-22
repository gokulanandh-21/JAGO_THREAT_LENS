import os
import sys
import asyncio
from datetime import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from contextlib import asynccontextmanager

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models import init_db, SessionLocal, Alert, LogEntry
from ingestion import ingest_logs
from groq_engine import analyze_log_batch
from routes.logs import router as logs_router
from routes.alerts import router as alerts_router
from routes.analysis import router as analysis_router
from routes.ws import manager, router as ws_router
from routes.scanner import router as scanner_router
from routes.monitor import router as monitor_router
from routes.auth import router as auth_router
from syslog_ingestion import start_syslog_listener, stop_syslog_listener

cors_origins = os.getenv("CORS_ORIGINS", "*").split(",")

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    scheduler.start()
    yield
    scheduler.shutdown()

app = FastAPI(
    title="JAGO THREAT LENS",
    description="AI-Powered Security Information and Event Management Dashboard",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(logs_router)
app.include_router(alerts_router)
app.include_router(analysis_router)
app.include_router(ws_router)
app.include_router(scanner_router)
app.include_router(monitor_router)
app.include_router(auth_router)


def ingestion_job():
    try:
        logs = ingest_logs()
        if not logs:
            return

        analysis_results = analyze_log_batch(logs)

        db = SessionLocal()
        try:
            for log, result in zip(logs, analysis_results):
                log_id = log["id"]
                if isinstance(result, dict) and "severity" in result:
                    alert = Alert(
                        log_id=log_id,
                        severity=result.get("severity", "LOW"),
                        threat_type=result.get("threat_type", "Unknown"),
                        confidence=result.get("confidence", 0.0),
                        mitre_tactic=result.get("mitre_tactic", ""),
                    )
                    db.add(alert)
                log_entry = db.query(LogEntry).filter(LogEntry.id == log_id).first()
                if log_entry:
                    log_entry.processed = True
            db.commit()
        finally:
            db.close()

        asyncio.run(_broadcast_logs(logs, analysis_results))

    except Exception as e:
        print(f"Ingestion job error: {e}")


async def _broadcast_logs(logs: list, analysis: list):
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
        "timestamp": datetime.utcnow().isoformat(),
    })

    from routes.scanner import broadcast_monitor
    await broadcast_monitor(log_data)

    stats = {
        "type": "stats",
        "timestamp": datetime.utcnow().isoformat(),
        "events_ingested": len(log_data),
        "critical_alerts": sum(1 for d in log_data if d.get("severity") == "CRITICAL"),
        "high_alerts": sum(1 for d in log_data if d.get("severity") == "HIGH"),
    }
    await manager.broadcast(stats)


scheduler = BackgroundScheduler()


@app.get("/")
def root():
    return {
        "service": "JAGO THREAT LENS",
        "version": "1.0.0",
        "status": "active",
        "endpoints": {
            "logs": "/api/logs",
            "alerts": "/api/alerts",
            "analysis": "/api/analysis",
            "websocket": "/ws/logs",
            "stats": "/api/logs/stats",
        }
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.post("/api/syslog/start")
def syslog_start():
    return start_syslog_listener()


@app.post("/api/syslog/stop")
def syslog_stop():
    return stop_syslog_listener()


@app.get("/api/syslog/status")
def syslog_status():
    from syslog_ingestion import running
    return {"running": running, "port": 514}


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("backend.main:app", host="0.0.0.0", port=port, reload=True)
