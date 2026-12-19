# HU-PCReg — Haramaya University Personal Computer Registration System

> *"Register Once. Identify Instantly. Manage Securely."*

HU-PCReg is a centralized MERN-stack web application designed for Haramaya University to register, identify, verify, manage, and retrieve personal computers belonging to students and university staff.

## Architecture

- **`server/`** — Node.js + Express.js REST API, Mongoose ODM, Zod validation, JWT HTTP-only cookie & Bearer authentication, atomic `RegistrationCounter` (`HU-PC-YYYY-000001`), CSV & Excel (`.xlsx`) export via `exceljs`, and `AuditLog` tracking.
- **`client/`** — React + Vite SPA with Public, PC Owner, and Administrator portals, role-based route protection, Dark/Light mode toggle, owner photo upload, and printable A4 Registration Confirmation Certificates.

## Local Development

### 1. Backend (`server/`)
```bash
cd server
npm install
npm run dev    # Starts API on http://localhost:5000
```

> **Note:** Configure `server/.env` (see `server/.env.example`). If a local or Atlas `MONGODB_URI` is not running and `USE_IN_MEMORY_FALLBACK=true`, the server automatically starts an in-memory MongoDB engine and seeds initial data for development.

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173 (proxies /api to :5000)
```

## Split Production Deployment (Backend on Render + Frontend on Vercel)

### Step 1: Deploy Backend (`server/`) on Render
1. Set up a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) (allow network access `0.0.0.0/0` for Render) and copy your `MONGODB_URI`.
2. In Render Dashboard, create a **Web Service** (or use **New → Blueprint** with [`render.yaml`](render.yaml)):
   - **Root Directory:** `server`
   - **Build Command:** `npm install --omit=dev`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Environment Variables:**
     - `NODE_ENV=production`
     - `USE_IN_MEMORY_FALLBACK=false`
     - `AUTO_SEED=true`
     - `JWT_SECRET=<random-secret>`
     - `MONGODB_URI=<your-mongodb-atlas-uri>`
     - `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app` *(update after Step 2)*
3. Copy your Render backend URL (e.g. `https://hu-pcreg-api.onrender.com`).

### Step 2: Deploy Frontend (`client/`) on Vercel
1. In Vercel Dashboard, click **Add New → Project** and import this GitHub repository.
2. Set **Root Directory** to `client` (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add **Environment Variable**:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com`
4. Deploy and copy your Vercel URL (e.g. `https://hu-pcreg.vercel.app`), then paste it into `CLIENT_ORIGIN` on Render (and redeploy Render if needed).

## Default Administrator Account
- **Administrator:** `admin@pc.com` / `1234`

## Running Automated Tests
```bash
cd server
npm test
```
