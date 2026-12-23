# KrishiSetu

Enterprise agricultural supply-chain intelligence platform built with **FastAPI**, **SQLAlchemy**, **React**, and **Vite**.

Tracks produce from farm gate to market — harvest batch registration, inventory shelf-life, warehouse cold-chain monitoring, route-adaptive vehicle dispatch, shipment tracking, retail surplus, NGO redistribution, and composting.

---

## Features

- **Multilingual UI (English, हिन्दी, मराठी):** Pre-login language selector plus top-bar switcher; translates the login screen, splash loader, navigation, and dashboard.
- **Per-Section Visual Themes:** All 13 sections have custom background imagery and harmonized accent palettes (in the **Default** glass theme), alongside dedicated **Dark** and **Light** modes.
- **Route Intelligence:** Multi-factor vehicle eligibility and route scoring for highways, narrow roads, and unpaved segments.
- **Fleet Catalogue:** Auto-loads vehicle photos from `frontend/src/assets/vehicles/<vehicle-slug>.{jpg,jpeg,png,webp}` with a clean fallback placeholder.
- **Cold-Chain & Quality Workflows:** Simulated ESP32/DHT22 storage telemetry, spoilage risk verification, NGO redistribution requests, and composting collection tracking.
- **Demo Mode:** Pre-seeded SQLite database (`agrichain.db`) is created and populated automatically on backend startup.

---

## Project Structure

```text
Krishisetu/
├── backend/
│   ├── app/
│   │   ├── database.py      # SQLAlchemy engine & session setup (SQLite / PostgreSQL)
│   │   ├── main.py          # FastAPI routes, auth, scoring & demo seed data
│   │   ├── models.py        # ORM models
│   │   └── schemas.py       # Pydantic request schemas
│   ├── .env.example         # Optional PostgreSQL & JWT config template
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   │   ├── sections/    # Per-section background images (13 screens)
│   │   │   └── vehicles/    # Fleet card photos (auto-loaded by slug)
│   │   ├── components/      # Views, modals, shell & reusable UI primitives
│   │   ├── i18n/            # English / Hindi / Marathi translations
│   │   ├── styles/          # Tokens, layout, components, themes & section palettes
│   │   ├── theme/           # Default / Dark / Light theme context
│   │   └── main.jsx         # App entry & routing
│   ├── index.html
│   └── package.json
└── README.md
```

---

## Getting Started (Localhost)

### Prerequisites
- **Node.js** 18+ and `npm`
- **Python** 3.11+ *(see note below for Python 3.14)*

Run the **backend** and **frontend** in **two separate terminals**.

### 1. Backend (Port 8000)

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

> **Note for Python 3.14 users (SQLite mode):** `psycopg2-binary==2.9.10` in `requirements.txt` may fail to build on Python 3.14 if PostgreSQL dev headers (`pg_config`) are missing. If you're using the default SQLite database, install the core packages directly:
> ```bash
> python -m pip install fastapi uvicorn sqlalchemy pydantic
> python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
> ```

- Health check: `http://localhost:8000/api/health`
- Interactive API docs: `http://localhost:8000/docs`
- Optional PostgreSQL: copy `backend/.env.example` to `.env` and set `DATABASE_URL` (and `JWT_SECRET`).

### 2. Frontend (Port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Demo Login Credentials

Automatically seeded on first startup:

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@agrichain.demo` | `admin123` |
| Farmer | `farmer@agrichain.demo` | `farmer123` |

---

## Customizing Branding & Images

- **Logo:** `frontend/src/assets/krishisetu-logo.png` (also supports `.svg`, `.webp`, `.jpg`, `.jpeg`).
- **Section Backgrounds:** `frontend/src/assets/sections/<section>.jpg` — configured in `frontend/src/styles/section-themes.css`.
- **Vehicle Photos:** Drop images into `frontend/src/assets/vehicles/` matching the slugified vehicle name (e.g., `mini-truck.jpg`, `light-commercial-vehicle.jpg`, `medium-truck.jpg`, `heavy-truck.jpg`, `refrigerated-truck.jpg`, `insulated-vehicle.jpg`).

---

## Build for Production

```bash
cd frontend
npm run build
```
