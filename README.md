# HU-PCReg — Haramaya University Personal Computer Registration System

> *"Register Once. Identify Instantly. Manage Securely."*

HU-PCReg is a centralized MERN-stack web application designed for Haramaya University to register, identify, verify, manage, and retrieve personal computers belonging to students and university staff.

## Architecture

- **`server/`** — Node.js + Express.js REST API, Mongoose ODM, Zod validation, JWT HTTP-only cookie & Bearer authentication, atomic `RegistrationCounter` (`HU-PC-YYYY-000001`), CSV & Excel (`.xlsx`) export via `exceljs`, and `AuditLog` tracking. In production, Express also serves the built React frontend (`client/dist/`).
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

## Deploy Both Frontend & Backend Together on Render

This repository is configured with [`render.yaml`](render.yaml) and root [`package.json`](package.json) so both the React frontend and Express backend deploy together as a single Render Web Service:

1. **Create a MongoDB Database**: Set up a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) (allow network access `0.0.0.0/0` for Render) and copy the connection string (`MONGODB_URI`).
2. **Deploy via Render Blueprint (recommended)** or **Manual Web Service**:
   - **Blueprint**: In Render Dashboard, choose **New → Blueprint**, select this GitHub repository, and enter your `MONGODB_URI` when prompted.
   - **Manual Web Service**:
     - **Build Command:** `npm run build`
     - **Start Command:** `npm start`
     - **Health Check Path:** `/api/health`
     - **Environment Variables:** `NODE_ENV=production`, `USE_IN_MEMORY_FALLBACK=false`, `JWT_SECRET=<random-secret>`, `MONGODB_URI=<your-atlas-uri>`

## Default Administrator Account
- **Administrator:** `admin@pc.com` / `1234`

## Running Automated Tests
```bash
cd server
npm test
```
