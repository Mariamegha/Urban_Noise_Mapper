# 🎧 Urban Noise Mapper

**AI-powered urban noise pollution mapper** with real-time heatmaps, ML audio classification, quiet-route finding, and crowdsourced community reporting.

Built with React + TypeScript, Node.js/Express, Socket.IO, MongoDB geospatial queries, and a Python Flask ML service.

> Monitor noise levels in real time · Classify sound sources with AI · Find the quietest route · Track exposure against WHO/NIOSH guidelines · Report hotspots with your community.

---

## ✨ Features

- **Real-time noise heatmap** — Leaflet map with color-coded readings, live user location, time-of-day slider, and WebSocket streaming.
- **AI noise analysis** — Live waveform, level meters (current/peak/5-min avg), 9-category sound classification, and a canvas spectrogram. Heavy audio math runs in a Web Worker.
- **Quiet route finder** — Compares quietest / balanced / fastest routes with per-segment noise profiles (noise-weighted routing engine).
- **Statistics dashboard** — 24-hour noise pattern with WHO/danger reference lines, AI source breakdown, weekly trends, and exposure summary.
- **Health alerts** — Exposure warnings vs WHO/NIOSH limits, alert history, configurable thresholds, and cron-based monitoring with push notifications.
- **Community reports** — Crowdsourced noise reports with type, severity, notes, and audio; nearby feed, voting, flagging, and a contributor leaderboard.
- **PWA** — Installable, offline caching, and push notifications via a service worker.

## 🏗️ Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   React +   │────▶│  Express +  │────▶│  Flask ML   │
│  TypeScript │◀────│  Socket.IO  │◀────│  Classifier │
└─────────────┘     └─────────────┘     └─────────────┘
       │                    │
   Leaflet map        ┌─────┴─────┐
                  ┌────▼───┐  ┌───▼────┐
                  │MongoDB │  │ Redis  │
                  │(geo)   │  │(cache) │
                  └────────┘  └────────┘
```

| Layer | Stack |
|-------|-------|
| Frontend | React 18, TypeScript, Vite, MUI, Leaflet, Recharts, Zustand, Framer Motion |
| Backend | Node.js, Express, Socket.IO, Mongoose, JWT, Helmet, rate limiting |
| ML | Python, Flask, NumPy (optional TensorFlow/librosa for full model) |
| Data | MongoDB (2dsphere geospatial), Redis (caching) |

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- (Optional) Docker for MongoDB + Redis

### Frontend
```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

### Backend
```bash
cd backend
npm install
npm run dev          # http://localhost:5000
```
The backend supports an **in-memory MongoDB** for zero-setup local dev — set `USE_MEMORY_DB=true` in `backend/.env` (auto-seeds ~3000 sample readings). Redis is optional (`REDIS_DISABLED=true`).

### ML Service
```bash
cd ml-model
python3 -m venv venv && source venv/bin/activate
pip install flask numpy gunicorn          # core (heuristic mode)
# pip install -r requirements.txt          # full model (librosa + tensorflow)
python -m flask --app inference/flask_api run --port 8000
```

### Docker (full stack)
```bash
docker-compose up --build
```

## 📡 API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` · `/api/auth/login` | Auth (JWT) |
| GET | `/api/noise/readings` | Readings within map bounds |
| GET | `/api/noise/heatmap` · `/api/noise/stats` | Aggregations |
| POST | `/api/noise/classify` | Audio classification (proxies ML service) |
| GET | `/api/routes/find` | Noise-weighted route options |
| GET/POST | `/api/community/reports` | Crowdsourced reports |
| GET | `/api/community/leaderboard` | Top contributors |
| GET | `/api/alerts` | Exposure alerts |

WebSocket events: `noise:reading`, `noise:alert`, `community:new-report`, `subscribe:area`.

## 📁 Project Structure

```
urban-noise-mapper/
├── frontend/      React + TypeScript (Vite) app
├── backend/       Node.js + Express API, WebSocket, Mongoose models
├── ml-model/      Flask classification API + training scripts
├── nginx/         Reverse proxy config
└── docker-compose.yml
```

## ⚠️ Notes & Roadmap

- Reported dB values are **relative levels**, not calibrated SPL — calibration is on the roadmap.
- Browser audio (webm/opus) needs ffmpeg + librosa for full ML classification; the service runs in heuristic mode otherwise.
- Routing uses interpolated waypoints; integration with a real road graph (OSM/OSRM) is planned.
- Add automated tests, bundle code-splitting, and WebSocket auth hardening before production.

## 📄 License

MIT
