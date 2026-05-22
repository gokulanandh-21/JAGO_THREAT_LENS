# JAGO THREAT LENS

**AI-Powered Security Information and Event Management Dashboard**

A production-ready SIEM dashboard that ingests security logs in real-time, detects anomalies using Groq AI, performs deep threat analysis with Claude AI, and provides a cyberpunk-themed live dashboard.

![Version](https://img.shields.io/badge/version-2.0.0-neon)
![Python](https://img.shields.io/badge/python-3.12-blue)
![React](https://img.shields.io/badge/react-18.3-blue)
![FastAPI](https://img.shields.io/badge/fastapi-0.115-teal)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

### Authentication & RBAC
- JWT-based authentication (login/register)
- Role-based access control (Admin/Analyst)
- Protected routes with token validation

### IP Monitoring
- Enter any IP and click **Watch** to start real-time monitoring
- Generates realistic security logs for the target IP every 5s
- Auto-creates alerts with Groq AI analysis
- All dashboard components (chart, threat feed, log stream, metrics) show live data
- Click **Stop** to end monitoring

### AI-Powered Anomaly Detection (Groq)
- Real-time classification of security events
- Detects: brute force, port scans, SQL injection, C2 beaconing, privilege escalation, and more
- Severity classification: CRITICAL / HIGH / MEDIUM / LOW
- MITRE ATT&CK tactic mapping

### Deep Threat Analysis (Claude)
- Comprehensive threat analysis reports
- Attack pattern summaries with actionable insights
- IOC extraction and recommended response steps

### Live Dashboard
- Real-time log stream via WebSockets
- Event volume area chart with threat overlay
- Threat category pie chart
- Live threat feed with severity badges and acknowledge controls
- IP Scanner with CVE lookup and threat intelligence
- Manual log scan with AI analysis

### Syslog Ingestion
- UDP syslog listener (port 514/1514)
- Automatic syslog message parsing and classification
- MITRE ATT&CK mapping on parsed events

### Docker Support
- Multi-service Docker deployment
- Nginx reverse proxy for frontend
- Persistent SQLite volume

---

## Project Structure

```
jago-threat-lens/
├── backend/
│   ├── main.py                 # FastAPI app entry, scheduler
│   ├── auth.py                 # JWT & password hashing utilities
│   ├── ingestion.py            # Log collector (mock + real)
│   ├── groq_engine.py          # Groq AI anomaly detection
│   ├── claude_engine.py        # Claude AI deep analysis
│   ├── cve_lookup.py           # NVD CVE API integration
│   ├── models.py               # SQLAlchemy models (LogEntry, Alert, User, CVECache)
│   ├── syslog_ingestion.py     # UDP syslog listener
│   ├── routes/
│   │   ├── auth.py             # /api/auth (login, register, me, verify)
│   │   ├── logs.py             # /api/logs, /api/logs/stats
│   │   ├── alerts.py           # /api/alerts, acknowledge
│   │   ├── analysis.py         # /api/analysis, /api/analysis/scan, /api/analysis/cve
│   │   ├── monitor.py          # /api/monitor (start/stop/status IP monitoring)
│   │   ├── scanner.py          # /api/scan/ip, /api/scan/history, WS monitor
│   │   └── ws.py               # WebSocket connection manager
│   ├── tests/
│   │   ├── test_auth.py        # Auth endpoint tests
│   │   └── requirements-test.txt
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # Main app with routing
│   │   ├── main.jsx            # Entry point
│   │   ├── index.css           # Tailwind + custom cyberpunk styles
│   │   ├── api/
│   │   │   └── axios.js        # API client with auth interceptor
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state management
│   │   ├── pages/
│   │   │   └── LoginPage.jsx   # Login/Register page
│   │   ├── hooks/
│   │   │   └── useWebSocket.js # WebSocket hook
│   │   ├── components/
│   │   │   ├── TopBar.jsx
│   │   │   ├── Sidebar.jsx     # Navigation + user info + logout
│   │   │   ├── PrivateRoute.jsx
│   │   │   ├── MetricCards.jsx
│   │   │   ├── EventChart.jsx
│   │   │   ├── ThreatPieChart.jsx
│   │   │   ├── LiveThreatFeed.jsx
│   │   │   ├── LogStream.jsx
│   │   │   ├── ClaudeAnalysis.jsx
│   │   │   ├── ManualScan.jsx
│   │   │   ├── IpScanner.jsx
│   │   │   ├── LiveMonitor.jsx
│   │   │   └── ArchitectureDiagram.jsx
│   │   └── tests/
│   │       ├── setup.js
│   │       └── LoginPage.test.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── Dockerfile.backend
├── Dockerfile.frontend
├── docker-compose.yml
├── nginx.conf
├── .dockerignore
├── start.ps1
├── start.bat
├── railway.toml
├── Procfile
├── .env.example
└── README.md
```

---

## Quick Start

### Prerequisites
- Python 3.12+
- Node.js 18+

### Using Docker

```bash
docker compose up -d
# Frontend: http://localhost:3000
# Backend:  http://localhost:8000
```

### Manual Setup

**Backend:**
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend (separate terminal):**
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

**Default admin credentials** (created on first register):
- Register a new account at `/login` — first user gets admin role.

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register new user |
| `POST` | `/api/auth/login` | Login (form-data: username, password) |
| `GET` | `/api/auth/me` | Get current user info |
| `POST` | `/api/auth/verify` | Verify token validity |

### Logs & Alerts
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/logs` | Get logs (query: `limit`, `severity`) |
| `GET` | `/api/logs/stats` | Dashboard statistics |
| `GET` | `/api/alerts` | Get alerts (query: `acknowledged`) |
| `POST` | `/api/alerts/{id}/acknowledge` | Acknowledge an alert |

### IP Monitoring
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/monitor/start` | Start monitoring an IP (`{target_ip}`) |
| `POST` | `/api/monitor/stop` | Stop monitoring |
| `GET` | `/api/monitor/status` | Current monitor status |

### Network Scanner
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/scan/ip` | Scan IP/domain for open ports and CVEs |
| `GET` | `/api/scan/history/{ip}` | Get scan history for an IP |
| `WS` | `/api/scan/ws/monitor/{target_ip}` | WebSocket for IP monitoring |

### Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/analysis/latest` | Latest Claude analysis report |
| `POST` | `/api/analysis/trigger` | Trigger Claude analysis |
| `POST` | `/api/analysis/scan` | Manual log scan |
| `GET` | `/api/analysis/cve/{cve_id}` | Lookup CVE details |

### Syslog
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/syslog/start` | Start syslog UDP listener |
| `POST` | `/api/syslog/stop` | Stop syslog listener |
| `GET` | `/api/syslog/status` | Check syslog listener status |

### WebSocket
| Endpoint | Description |
|----------|-------------|
| `/ws/logs` | Real-time log stream |

---

## Running Tests

**Backend:**
```bash
pip install -r backend/tests/requirements-test.txt
pytest backend/tests/ -v
```

**Frontend:**
```bash
cd frontend
npm test
```

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| **Backend** | Python 3.12, FastAPI, SQLite, SQLAlchemy |
| **Auth** | JWT (python-jose), bcrypt |
| **AI / ML** | Groq API, Anthropic Claude API |
| **Frontend** | React 18, Vite, Recharts, TailwindCSS, React Router |
| **Real-time** | WebSockets, APScheduler |
| **Security** | NVD CVE API, MITRE ATT&CK Framework |
| **Deployment** | Docker, Docker Compose, Railway |

---

## Author

**Gokul** — Cyber Security Student at Mahalingam College of Engineering & Technology (MCET)

---

## License

MIT
