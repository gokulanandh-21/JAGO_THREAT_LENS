import datetime
import random
import socket
import struct
import ipaddress
from models import SessionLocal, LogEntry

MOCK_IPS = [
    "192.168.1.105", "203.0.113.42", "10.0.0.88", "172.16.0.15",
    "45.33.32.156", "91.121.87.34", "185.220.101.42", "198.51.100.7",
    "51.75.144.201", "162.247.74.201", "104.248.50.98", "143.198.50.120",
    "159.89.214.146", "67.205.138.123", "188.166.94.102"
]

MOCK_EVENTS = [
    ("SSH Login Attempt", "sshd"),
    ("Failed Password", "auth"),
    ("Port Scan Detected", "ids"),
    ("DNS Query Suspicious", "dns"),
    ("HTTP 404 Flood", "nginx"),
    ("SQL Injection Attempt", "waf"),
    ("File Access Denied", "auditd"),
    ("C2 Beacon Detected", "ids"),
    ("Privilege Escalation", "auditd"),
    ("Network Scan Detected", "ids"),
    ("Malware Hash Match", "clamav"),
    ("Reverse Shell Detected", "ids"),
    ("SMB Enumeration", "smb"),
    ("Credential Dump", "auth"),
    ("RDP Brute Force", "rdp"),
]

SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
SEVERITY_WEIGHTS = [0.35, 0.30, 0.25, 0.10]

def generate_mock_log():
    event_name, event_source = random.choice(MOCK_EVENTS)
    source_ip = random.choice(MOCK_IPS)
    severity = random.choices(SEVERITIES, weights=SEVERITY_WEIGHTS, k=1)[0]

    raw_templates = {
        "SSH Login Attempt": f"Failed password for root from {source_ip} port 22 ssh2",
        "Failed Password": f"authentication failure; logname= uid=0 euid=0 tty=ssh ruser= rhost={source_ip}",
        "Port Scan Detected": f"Port scan detected from {source_ip}: scanned ports 1-1024",
        "DNS Query Suspicious": f"Suspicious DNS query to {source_ip}: unusual TLD detected",
        "HTTP 404 Flood": f"{source_ip} - - [GET] /wp-admin/admin-ajax.php 404 329",
        "SQL Injection Attempt": f"SQLi blocking: {source_ip} attempted UNION SELECT on /products?id=",
        "File Access Denied": f"audispd: user root attempted access to /etc/shadow from {source_ip}",
        "C2 Beacon Detected": f"ALERT: C2 beacon pattern detected to {source_ip}:443 interval 60s",
        "Privilege Escalation": f"user gokul: TTY=tty1 executed sudo su from {source_ip}",
        "Network Scan Detected": f"SYN scan detected from {source_ip} across subnet 10.0.0.0/24",
        "Malware Hash Match": f"ClamAV: Win.Trojan.Agent-{random.randint(1000,9999)} detected on {source_ip}",
        "Reverse Shell Detected": f"REVERSE SHELL: {source_ip} connected to external C2 on port 4444",
        "SMB Enumeration": f"SMB enumeration attempt from {source_ip}: listing shares on ADMIN$",
        "Credential Dump": f"LSASS process accessed by suspicious PID {random.randint(1000,9999)} from {source_ip}",
        "RDP Brute Force": f"RDP brute force: {source_ip} - 500 failed login attempts in 5 minutes",
    }

    raw_message = raw_templates.get(event_name, f"Event from {source_ip}: {event_name}")

    mitre_map = {
        "SSH Login Attempt": "T1110 - Brute Force",
        "Failed Password": "T1110 - Brute Force",
        "Port Scan Detected": "T1046 - Network Service Scanning",
        "DNS Query Suspicious": "T1572 - Protocol Tunneling",
        "HTTP 404 Flood": "T1498 - Network Denial of Service",
        "SQL Injection Attempt": "T1190 - Exploit Public-Facing Application",
        "File Access Denied": "T1003 - OS Credential Dumping",
        "C2 Beacon Detected": "T1071 - Application Layer Protocol",
        "Privilege Escalation": "T1548 - Abuse Elevation Control Mechanism",
        "Network Scan Detected": "T1046 - Network Service Scanning",
        "Malware Hash Match": "T1204 - User Execution",
        "Reverse Shell Detected": "T1059 - Command and Scripting Interpreter",
        "SMB Enumeration": "T1021 - Remote Services",
        "Credential Dump": "T1003 - OS Credential Dumping",
        "RDP Brute Force": "T1110 - Brute Force",
    }

    return LogEntry(
        timestamp=datetime.datetime.utcnow(),
        source_ip=source_ip,
        event_type=event_name,
        raw_message=raw_message,
        severity=severity,
        threat_type=event_name,
        mitre_tactic=mitre_map.get(event_name, "T1078 - Valid Accounts"),
        processed=False,
    )

def generate_mock_log_for_ip(source_ip):
    event_name, event_source = random.choice(MOCK_EVENTS)
    severity = random.choices(SEVERITIES, weights=SEVERITY_WEIGHTS, k=1)[0]

    raw_templates = {
        "SSH Login Attempt": f"Failed password for root from {source_ip} port 22 ssh2",
        "Failed Password": f"authentication failure; logname= uid=0 euid=0 tty=ssh ruser= rhost={source_ip}",
        "Port Scan Detected": f"Port scan detected from {source_ip}: scanned ports 1-1024",
        "DNS Query Suspicious": f"Suspicious DNS query to {source_ip}: unusual TLD detected",
        "HTTP 404 Flood": f"{source_ip} - - [GET] /wp-admin/admin-ajax.php 404 329",
        "SQL Injection Attempt": f"SQLi blocking: {source_ip} attempted UNION SELECT on /products?id=",
        "File Access Denied": f"audispd: user root attempted access to /etc/shadow from {source_ip}",
        "C2 Beacon Detected": f"ALERT: C2 beacon pattern detected to {source_ip}:443 interval 60s",
        "Privilege Escalation": f"user gokul: TTY=tty1 executed sudo su from {source_ip}",
        "Network Scan Detected": f"SYN scan detected from {source_ip} across subnet 10.0.0.0/24",
        "Malware Hash Match": f"ClamAV: Win.Trojan.Agent-{random.randint(1000,9999)} detected on {source_ip}",
        "Reverse Shell Detected": f"REVERSE SHELL: {source_ip} connected to external C2 on port 4444",
        "SMB Enumeration": f"SMB enumeration attempt from {source_ip}: listing shares on ADMIN$",
        "Credential Dump": f"LSASS process accessed by suspicious PID {random.randint(1000,9999)} from {source_ip}",
        "RDP Brute Force": f"RDP brute force: {source_ip} - 500 failed login attempts in 5 minutes",
    }

    raw_message = raw_templates.get(event_name, f"Event from {source_ip}: {event_name}")

    mitre_map = {
        "SSH Login Attempt": "T1110 - Brute Force",
        "Failed Password": "T1110 - Brute Force",
        "Port Scan Detected": "T1046 - Network Service Scanning",
        "DNS Query Suspicious": "T1572 - Protocol Tunneling",
        "HTTP 404 Flood": "T1498 - Network Denial of Service",
        "SQL Injection Attempt": "T1190 - Exploit Public-Facing Application",
        "File Access Denied": "T1003 - OS Credential Dumping",
        "C2 Beacon Detected": "T1071 - Application Layer Protocol",
        "Privilege Escalation": "T1548 - Abuse Elevation Control Mechanism",
        "Network Scan Detected": "T1046 - Network Service Scanning",
        "Malware Hash Match": "T1204 - User Execution",
        "Reverse Shell Detected": "T1059 - Command and Scripting Interpreter",
        "SMB Enumeration": "T1021 - Remote Services",
        "Credential Dump": "T1003 - OS Credential Dumping",
        "RDP Brute Force": "T1110 - Brute Force",
    }

    return LogEntry(
        timestamp=datetime.datetime.utcnow(),
        source_ip=source_ip,
        event_type=event_name,
        raw_message=raw_message,
        severity=severity,
        threat_type=event_name,
        mitre_tactic=mitre_map.get(event_name, "T1078 - Valid Accounts"),
        processed=False,
    )

def simulate_log_files():
    logs = []
    for _ in range(random.randint(3, 8)):
        logs.append(generate_mock_log())
    return logs

def ingest_logs():
    db = SessionLocal()
    try:
        logs = simulate_log_files()
        for log in logs:
            db.add(log)
        db.flush()
        result = []
        for log in logs:
            db.refresh(log)
            result.append({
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
        db.commit()
        return result
    except Exception as e:
        print(f"Ingestion error: {e}")
        db.rollback()
        return []
    finally:
        db.close()
