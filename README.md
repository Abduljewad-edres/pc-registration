# HU-PCReg — Haramaya University Personal Computer Registration System

> *"Register Once. Identify Instantly. Manage Securely."*

HU-PCReg is a centralized MERN-stack web application designed for Haramaya University to register, identify, verify, manage, and retrieve personal computers belonging to students and university staff.

## Architecture

- **`server/`** — Node.js + Express.js REST API, Mongoose ODM, Zod validation, JWT HTTP-only cookie & Bearer authentication, atomic `RegistrationCounter` (`HU-PC-YYYY-000001`), CSV & Excel (`.xlsx`) export via `exceljs`, and `AuditLog` tracking.
- **`client/`** — React + Vite SPA with dedicated Public, PC Owner, and Administrator portals, role-based route protection, and printable A4 Registration Confirmation Certificates.

## Quick Start

### 1. Backend (`server/`)
```bash
cd server
npm install
npm run seed   # Optional: seeds sample owner & admin accounts if MongoDB is running
npm run dev    # Starts API on http://localhost:5000
```

> **Note:** Configure `server/.env` (see `server/.env.example`). If a local or Atlas `MONGODB_URI` is not running and `USE_IN_MEMORY_FALLBACK=true`, the server automatically starts an in-memory MongoDB engine and seeds demo accounts for immediate development/testing.

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173 (proxies /api to :5000)
```

## Default Administrator Account
- **Administrator:** `admin@pc.com` / `1234`

## Running Automated Tests
```bash
cd server
npm test
```
