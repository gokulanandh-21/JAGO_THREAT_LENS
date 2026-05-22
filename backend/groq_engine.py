import os
import json
import requests
from typing import List, Dict

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama3-70b-8192")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """You are a SOC analyst. Classify each security log as CRITICAL/HIGH/MEDIUM/LOW severity.
Detect these threat types: brute force, port scan, SQL injection, LFI, CVE exploit, lateral movement, C2 beaconing, privilege escalation, credential dumping, malware, reverse shell.
For each log, return a JSON array with objects containing: log_id, severity, threat_type, confidence (0.0-1.0), mitre_tactic.
Respond ONLY with valid JSON array, no other text."""

def analyze_log_batch(logs: list) -> List[Dict]:
    if not GROQ_API_KEY:
        return _fallback_analysis(logs)

    log_entries = []
    for i, log in enumerate(logs):
        log_id = log["id"] if isinstance(log, dict) else log.id
        ts = log["timestamp"] if isinstance(log, dict) else log.timestamp
        entry = {
            "id": log_id,
            "timestamp": ts.isoformat() if hasattr(ts, 'isoformat') else str(ts),
            "source_ip": log["source_ip"] if isinstance(log, dict) else log.source_ip,
            "event_type": log["event_type"] if isinstance(log, dict) else log.event_type,
            "raw_message": log["raw_message"] if isinstance(log, dict) else log.raw_message,
            "severity": log["severity"] if isinstance(log, dict) else log.severity,
        }
        log_entries.append(entry)

    try:
        payload = {
            "model": GROQ_MODEL,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": json.dumps(log_entries, indent=2)}
            ],
            "temperature": 0.1,
            "max_tokens": 2000,
        }

        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }

        resp = requests.post(GROQ_URL, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]

        cleaned = content.strip()
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        if cleaned.startswith("```"):
            cleaned = cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()

        results = json.loads(cleaned)
        if isinstance(results, list):
            return results
        return _fallback_analysis(logs)

    except Exception as e:
        print(f"Groq API error: {e}")
        return _fallback_analysis(logs)


def _fallback_analysis(logs: list) -> List[Dict]:
    results = []
    for log in logs:
        log_id = log["id"] if isinstance(log, dict) else getattr(log, 'id', 0)
        severity_map = {
            "CRITICAL": 0.95, "HIGH": 0.80, "MEDIUM": 0.55, "LOW": 0.30
        }
        threat_types_map = {
            "SSH Login Attempt": ("Brute Force", "T1110 - Brute Force"),
            "Failed Password": ("Brute Force", "T1110 - Brute Force"),
            "Port Scan Detected": ("Port Scan", "T1046 - Network Service Scanning"),
            "SQL Injection Attempt": ("SQL Injection", "T1190 - Exploit Public-Facing Application"),
            "C2 Beacon Detected": ("C2 Beaconing", "T1071 - Application Layer Protocol"),
            "Privilege Escalation": ("Privilege Escalation", "T1548 - Abuse Elevation Control Mechanism"),
            "Malware Hash Match": ("Malware", "T1204 - User Execution"),
            "Reverse Shell Detected": ("Reverse Shell", "T1059 - Command and Scripting Interpreter"),
            "Credential Dump": ("Credential Dumping", "T1003 - OS Credential Dumping"),
            "RDP Brute Force": ("Brute Force", "T1110 - Brute Force"),
            "Network Scan Detected": ("Port Scan", "T1046 - Network Service Scanning"),
            "SMB Enumeration": ("Lateral Movement", "T1021 - Remote Services"),
            "DNS Query Suspicious": ("C2 Beaconing", "T1572 - Protocol Tunneling"),
            "HTTP 404 Flood": ("Reconnaissance", "T1498 - Network Denial of Service"),
            "File Access Denied": ("Credential Dumping", "T1003 - OS Credential Dumping"),
        }

        event_type = log["event_type"] if isinstance(log, dict) else getattr(log, 'event_type', "Unknown")
        raw_message = (log["raw_message"] if isinstance(log, dict) else getattr(log, 'raw_message', "")).lower()
        severity = log["severity"] if isinstance(log, dict) else getattr(log, 'severity', "LOW")

        threat_info = threat_types_map.get(event_type, None)
        if not threat_info:
            keyword_map = [
                ("failed password", "Brute Force", "T1110 - Brute Force"),
                ("ssh", "SSH Brute Force", "T1110 - Brute Force"),
                ("port scan", "Port Scan", "T1046 - Network Service Scanning"),
                ("sql injection", "SQL Injection", "T1190 - Exploit Public-Facing Application"),
                ("union select", "SQL Injection", "T1190 - Exploit Public-Facing Application"),
                ("c2 beacon", "C2 Beaconing", "T1071 - Application Layer Protocol"),
                ("reverse shell", "Reverse Shell", "T1059 - Command and Scripting Interpreter"),
                ("privilege escalation", "Privilege Escalation", "T1548 - Abuse Elevation Control Mechanism"),
                ("sudo su", "Privilege Escalation", "T1548 - Abuse Elevation Control Mechanism"),
                ("malware", "Malware", "T1204 - User Execution"),
                ("trojan", "Malware", "T1204 - User Execution"),
                ("credential dump", "Credential Dumping", "T1003 - OS Credential Dumping"),
                ("lsass", "Credential Dumping", "T1003 - OS Credential Dumping"),
                ("rdp brute", "Brute Force", "T1110 - Brute Force"),
                ("smb enumeration", "Lateral Movement", "T1021 - Remote Services"),
                ("dns query", "C2 Beaconing", "T1572 - Protocol Tunneling"),
                ("404 flood", "Reconnaissance", "T1498 - Network Denial of Service"),
                ("file access denied", "Credential Dumping", "T1003 - OS Credential Dumping"),
            ]
            for keyword, ttype, mitre in keyword_map:
                if keyword in raw_message:
                    threat_info = (ttype, mitre)
                    break

        if not threat_info:
            threat_info = ("Suspicious Activity", "T1078 - Valid Accounts")

        results.append({
            "log_id": log_id,
            "severity": severity,
            "threat_type": threat_info[0],
            "confidence": severity_map.get(severity, 0.5),
            "mitre_tactic": threat_info[1],
        })

    return results
