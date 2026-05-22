import socket
import threading
import datetime
import re
from models import SessionLocal, LogEntry

SYSLOG_PORT = 514
running = False
thread = None

SEVERITY_MAP = {
    0: "CRITICAL", 1: "CRITICAL", 2: "HIGH",
    3: "HIGH", 4: "MEDIUM", 5: "MEDIUM",
    6: "LOW", 7: "LOW",
}

EVENT_TYPE_PATTERNS = {
    r"(?i)ssh.*failed|Failed password": ("SSH Brute Force", "T1110"),
    r"(?i)port.*scan|scan.*port": ("Port Scan", "T1046"),
    r"(?i)sql.*inject|select.*from|union.*select": ("SQL Injection", "T1190"),
    r"(?i)malware|trojan|ransomware|worm": ("Malware", "T1204"),
    r"(?i)ddos|flood|amplification": ("DDoS", "T1498"),
    r"(?i)phishing|spoof": ("Phishing", "T1566"),
    r"(?i)privilege.*escalation|sudo.*fail": ("Privilege Escalation", "T1068"),
    r"(?i)firewall.*block|blocked": ("Firewall Block", "T1562"),
}

def parse_syslog(message: str) -> dict | None:
    ip_match = re.search(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', message)
    source_ip = ip_match.group(0) if ip_match else "0.0.0.0"

    severity = "LOW"
    prio_match = re.match(r'<(\d+)>', message)
    if prio_match:
        prio = int(prio_match.group(1))
        severity = SEVERITY_MAP.get(prio & 7, "LOW")

    event_type = "Syslog Event"
    mitre_tactic = ""
    for pattern, (etype, mitre) in EVENT_TYPE_PATTERNS.items():
        if re.search(pattern, message):
            event_type = etype
            mitre_tactic = mitre
            break

    return {
        "source_ip": source_ip,
        "event_type": event_type,
        "raw_message": message.strip(),
        "severity": severity,
        "mitre_tactic": mitre_tactic,
        "processed": False,
    }


def ingest_syslog_message(message: str):
    parsed = parse_syslog(message)
    if not parsed:
        return

    db = SessionLocal()
    try:
        entry = LogEntry(
            timestamp=datetime.datetime.utcnow(),
            source_ip=parsed["source_ip"],
            event_type=parsed["event_type"],
            raw_message=parsed["raw_message"],
            severity=parsed["severity"],
            threat_type=parsed["event_type"],
            mitre_tactic=parsed["mitre_tactic"],
            processed=False,
        )
        db.add(entry)
        db.commit()
    except Exception as e:
        print(f"Error ingesting syslog: {e}")
    finally:
        db.close()


def syslog_listener():
    global running
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.bind(("0.0.0.0", SYSLOG_PORT))
        sock.settimeout(1.0)
        print(f"Syslog listener started on UDP port {SYSLOG_PORT}")
    except OSError:
        # Fall back to a high port if 514 is not available
        sock.bind(("0.0.0.0", 1514))
        sock.settimeout(1.0)
        print(f"Syslog listener started on UDP port 1514 (514 unavailable)")

    while running:
        try:
            data, addr = sock.recvfrom(4096)
            message = data.decode("utf-8", errors="ignore")
            ingest_syslog_message(message)
        except socket.timeout:
            continue
        except Exception as e:
            print(f"Syslog listener error: {e}")

    sock.close()
    print("Syslog listener stopped")


def start_syslog_listener():
    global running, thread
    if running:
        return {"status": "already_running"}
    running = True
    thread = threading.Thread(target=syslog_listener, daemon=True)
    thread.start()
    return {"status": "started"}


def stop_syslog_listener():
    global running
    running = False
    return {"status": "stopped"}
