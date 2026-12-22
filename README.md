# KrishiSetu

Enterprise agricultural supply-chain intelligence platform.

## Official logo setup

Drop the official KrishiSetu logo file at:

`frontend/src/assets/krishisetu-logo.png` (also supports `.svg`, `.webp`, `.jpg`, or `.jpeg`).

The `BrandLogo` component automatically loads the uploaded logo while preserving its original aspect ratio in both the sidebar and login page. Until a logo file is added, a clean typographic **KrishiSetu** fallback is displayed.

## Run backend

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

PostgreSQL is supported via `DATABASE_URL`. The default backend database remains SQLite (`agrichain.db`) for local demonstration so existing backend logic stays unchanged.

## Run frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Demo login credentials: `admin@agrichain.demo` / `admin123` (KrishiSetu Admin).
