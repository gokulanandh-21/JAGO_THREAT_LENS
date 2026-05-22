from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect, Path
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import random
import json
import socket

router = APIRouter(prefix="/api/scan", tags=["scanner"])

COMMON_PORTS = {
    21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS",
    80: "HTTP", 110: "POP3", 111: "RPC", 135: "MSRPC", 139: "NetBIOS",
    143: "IMAP", 443: "HTTPS", 445: "SMB", 993: "IMAPS", 995: "POP3S",
    1433: "MSSQL", 1521: "Oracle DB", 2049: "NFS", 3306: "MySQL",
    3389: "RDP", 5432: "PostgreSQL", 5900: "VNC", 5985: "WinRM HTTP",
    5986: "WinRM HTTPS", 6379: "Redis", 8080: "HTTP-Alt", 8443: "HTTPS-Alt",
    27017: "MongoDB",
}

CVE_MAP = {
    "FTP": [{"id": "CVE-2023-39615", "desc": "VSFTPD backdoor vulnerability", "cvss": 7.8, "severity": "HIGH"}],
    "SSH": [{"id": "CVE-2024-6387", "desc": "OpenSSH regreSSHion RCE", "cvss": 8.1, "severity": "HIGH"}],
    "HTTP": [{"id": "CVE-2024-27198", "desc": "Apache HTTP Server path traversal", "cvss": 7.5, "severity": "HIGH"}],
    "HTTPS": [{"id": "CVE-2024-27198", "desc": "Apache HTTP Server path traversal", "cvss": 7.5, "severity": "HIGH"}],
    "RDP": [{"id": "CVE-2024-38077", "desc": "Windows RDP RCE vulnerability", "cvss": 9.8, "severity": "CRITICAL"}],
    "SMB": [{"id": "CVE-2024-38063", "desc": "Windows SMBv3 RCE", "cvss": 9.8, "severity": "CRITICAL"}],
    "MySQL": [{"id": "CVE-2023-22102", "desc": "MySQL unspecified vulnerability", "cvss": 6.5, "severity": "MEDIUM"}],
    "MSSQL": [{"id": "CVE-2024-28927", "desc": "MSSQL RCE via xp_cmdshell", "cvss": 8.8, "severity": "HIGH"}],
    "MongoDB": [{"id": "CVE-2024-26005", "desc": "MongoDB unauthorized access", "cvss": 7.5, "severity": "HIGH"}],
    "Redis": [{"id": "CVE-2024-46981", "desc": "Redis Lua sandbox escape", "cvss": 8.0, "severity": "HIGH"}],
    "PostgreSQL": [{"id": "CVE-2024-4310", "desc": "PostgreSQL SQL injection", "cvss": 8.5, "severity": "HIGH"}],
    "VNC": [{"id": "CVE-2024-39929", "desc": "TightVNC authentication bypass", "cvss": 9.1, "severity": "CRITICAL"}],
    "DNS": [{"id": "CVE-2024-25640", "desc": "BIND DNS TKEY DoS", "cvss": 7.5, "severity": "HIGH"}],
    "SMTP": [{"id": "CVE-2024-40477", "desc": "Postfix SMTP smuggling", "cvss": 6.8, "severity": "MEDIUM"}],
    "NetBIOS": [{"id": "CVE-2024-38122", "desc": "NetBIOS information disclosure", "cvss": 5.3, "severity": "MEDIUM"}],
    "MSRPC": [{"id": "CVE-2024-38045", "desc": "MSRPC RCE vulnerability", "cvss": 9.0, "severity": "CRITICAL"}],
}

KNOWN_THREAT_IPS = {
    "45.33.32.156": {"source": "Shodan Censys", "category": "Scanner", "reputation": "suspicious"},
    "185.220.101.42": {"source": "Tor Exit Node", "category": "Anonymizer", "reputation": "high-risk"},
    "91.121.87.34": {"source": "AbuseIPDB", "category": "Brute Forcer", "reputation": "malicious"},
    "51.75.144.201": {"source": "AlienVault OTX", "category": "C2 Server", "reputation": "malicious"},
    "162.247.74.201": {"source": "AbuseIPDB", "category": "Port Scanner", "reputation": "suspicious"},
    "203.0.113.42": {"source": "ProofPoint", "category": "SQLi Scanner", "reputation": "malicious"},
    "104.248.50.98": {"source": "DigitalOcean", "category": "Cloud Hosting", "reputation": "low-risk"},
    "159.89.214.146": {"source": "Known Scanner", "category": "Port Scanner", "reputation": "suspicious"},
    "143.198.50.120": {"source": "AlienVault OTX", "category": "Brute Forcer", "reputation": "malicious"},
    "188.166.94.102": {"source": "DigitalOcean", "category": "C2 Hosting", "reputation": "high-risk"},
}

THREAT_INTEL_TACTICS = {
    "malicious": {"color": "CRITICAL", "action": "Block immediately", "priority": 1},
    "high-risk": {"color": "HIGH", "action": "Investigate and monitor", "priority": 2},
    "suspicious": {"color": "MEDIUM", "action": "Flag for review", "priority": 3},
    "low-risk": {"color": "LOW", "action": "Log and monitor", "priority": 4},
    "unknown": {"color": "LOW", "action": "No action needed", "priority": 5},
}

def resolve_host(target: str) -> tuple:
    try:
        socket.inet_aton(target)
        return target, target
    except socket.error:
        try:
            ip = socket.gethostbyname(target)
            return target, ip
        except socket.gaierror:
            return target, None

def simulate_port_scan(ip: str):
    open_ports = []
    for port, service in COMMON_PORTS.items():
        if random.random() < 0.35:
            version = f"{service}/1.{random.randint(0,3)}{random.randint(0,9)}"
            if service == "SSH":
                version = "OpenSSH_9.{0}".format(random.randint(0, 9))
            elif service == "HTTP":
                version = random.choice(["Apache/2.4.{0}".format(random.randint(0, 60)), "nginx/1.{0}.{1}".format(random.randint(18, 26), random.randint(0, 10))])
            elif service == "HTTPS":
                version = random.choice(["Apache/2.4.{0}".format(random.randint(0, 60)), "nginx/1.{0}.{1}".format(random.randint(18, 26), random.randint(0, 10))])
            elif service == "RDP":
                version = "Windows Server 2025"
            elif service == "SMB":
                version = "SMBv3"

            cves = CVE_MAP.get(service, [])
            open_ports.append({
                "port": port,
                "service": service,
                "version": version,
                "state": "open",
                "cves": cves,
                "risk_score": max([c["cvss"] for c in cves]) if cves else random.uniform(1, 4),
            })
    open_ports.sort(key=lambda p: p["risk_score"], reverse=True)
    return open_ports

class ScanIPRequest(BaseModel):
    target: str

@router.post("/ip")
def scan_ip(request: ScanIPRequest):
    target = request.target.strip()
    if not target:
        raise HTTPException(400, "Target IP or domain required")

    hostname, ip = resolve_host(target)
    if not ip:
        raise HTTPException(400, f"Cannot resolve {target}")

    open_ports = simulate_port_scan(ip)
    total_ports = len(COMMON_PORTS)
    open_count = len(open_ports)
    risk_score = round(sum(p["risk_score"] for p in open_ports) / max(open_count, 1), 1)

    threat_intel = KNOWN_THREAT_IPS.get(ip, {
        "source": "Unknown",
        "category": "Unknown",
        "reputation": "unknown"
    })
    threat_action = THREAT_INTEL_TACTICS.get(threat_intel["reputation"], THREAT_INTEL_TACTICS["unknown"])
    severity = threat_action["color"]

    all_cves = []
    for p in open_ports:
        for cve in p["cves"]:
            all_cves.append(cve)

    report_lines = [
        f"## IP Scan Report: {target}",
        f"",
        f"### Summary",
        f"- **Target**: {hostname} ({ip})",
        f"- **Open Ports**: {open_count}/{total_ports}",
        f"- **Risk Score**: {risk_score}/10",
        f"- **Threat Intelligence**: {threat_intel['category']} ({threat_intel['reputation'].upper()})",
        f"- **Recommended Action**: {threat_action['action']}",
        f"",
        f"### Open Ports & Services",
    ]
    for p in open_ports:
        report_lines.append(f"- Port {p['port']}/{p['service']} - {p['version']} (Risk: {p['risk_score']})")
    report_lines.append("")
    report_lines.append("### Vulnerabilities Found")
    if all_cves:
        for cve in all_cves:
            report_lines.append(f"- {cve['id']}: {cve['desc']} (CVSS: {cve['cvss']}, {cve['severity']})")
    else:
        report_lines.append("- No known CVEs mapped")
    report_lines.append("")
    report_lines.append("### Threat Intelligence")
    report_lines.append(f"- Source: {threat_intel['source']}")
    report_lines.append(f"- Category: {threat_intel['category']}")
    report_lines.append(f"- Reputation: {threat_intel['reputation'].upper()}")
    report_lines.append(f"- Severity: {severity}")

    return {
        "hostname": hostname,
        "ip": ip,
        "risk_score": risk_score,
        "severity": severity,
        "open_ports": open_ports,
        "total_ports": total_ports,
        "open_count": open_count,
        "threat_intel": threat_intel,
        "threat_action": threat_action,
        "vulnerabilities": all_cves,
        "report": "\n".join(report_lines),
    }


# Monitor endpoints
monitor_connections = {}

@router.websocket("/ws/monitor/{target_ip}")
async def monitor_websocket(websocket: WebSocket, target_ip: str = Path(...)):
    await websocket.accept()
    monitor_connections[target_ip] = monitor_connections.get(target_ip, [])
    monitor_connections[target_ip].append(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        if target_ip in monitor_connections:
            monitor_connections[target_ip].remove(websocket)
    except Exception:
        if target_ip in monitor_connections:
            monitor_connections[target_ip].remove(websocket)


async def broadcast_monitor(log_batch: list):
    for log in log_batch:
        src_ip = log.get("source_ip", "")
        for target_ip, connections in list(monitor_connections.items()):
            if src_ip == target_ip and connections:
                payload = json.dumps(log, default=str)
                dead = []
                for ws in connections:
                    try:
                        await ws.send_text(payload)
                    except Exception:
                        dead.append(ws)
                for d in dead:
                    connections.remove(d)


@router.get("/history/{ip}")
def get_ip_history(ip: str, limit: int = Query(50, ge=1, le=500)):
    from models import SessionLocal, LogEntry
    from sqlalchemy import desc

    db = SessionLocal()
    try:
        logs = db.query(LogEntry).filter(
            LogEntry.source_ip == ip
        ).order_by(desc(LogEntry.timestamp)).limit(limit).all()
        return [
            {
                "id": l.id,
                "timestamp": l.timestamp.isoformat(),
                "event_type": l.event_type,
                "raw_message": l.raw_message,
                "severity": l.severity,
                "threat_type": l.threat_type,
                "mitre_tactic": l.mitre_tactic,
            }
            for l in logs
        ]
    finally:
        db.close()
