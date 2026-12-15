# Zirodha — Full-Stack Stock Trading & Portfolio Platform

A full-stack Zerodha-inspired trading platform built as a monorepo with a public landing/auth **frontend**, a **Kite-style trading dashboard**, and an **Express + MongoDB REST API** with Passport JWT authentication, role-based access control (RBAC), user-scoped orders/holdings/positions, and funds management.

## Repository Structure

```text
Zirodha/
├── frontend/    # Public landing pages, product showcase, and signup/login (React + Vite)
├── dashboard/   # Authenticated trading terminal, portfolio, watchlist, orders, and funds (React + Vite + MUI + Chart.js)
└── backend/     # REST API, Passport JWT auth, RBAC middleware, and Mongoose models (Express 5 + MongoDB)
```

## Key Features

- **Authentication & RBAC**: Signup/login with Passport JWT (HTTP-only cookie and Bearer token support) and role-based access control (`viewer`, `user`, `admin`) with `/admin` role management routes.
- **User-Scoped Trading**: Orders, holdings, positions, and funds are linked to each user via MongoDB `ObjectId` references with ownership checks on every query and mutation.
- **Orders & Portfolio Sync**: Server-side validation for order quantity, price/amount, order mode (`BUY`/`SELL`), and available holdings/balance, automatically syncing holdings on execution.
- **Funds Management**: `GET /funds`, `POST /funds/add`, and `POST /funds/withdraw` with balance validation and `InsufficientFundsError` handling.
- **Live Dashboard**: Real-time portfolio summary, holdings/positions tables, Chart.js visualizations, and an `AddFundsModal` UI.

## Tech Stack

- **Frontend (`frontend/`)**: React 19, Vite, React Router, Axios
- **Dashboard (`dashboard/`)**: React 18, Vite, Material UI (`@mui/material`), Chart.js (`react-chartjs-2`), React Router, Axios
- **Backend (`backend/`)**: Node.js, Express 5, MongoDB & Mongoose, Passport (`passport-jwt`, `passport-local-mongoose`), JSON Web Tokens, CORS

## Local Development

### 1. Environment Variables

Copy each `.env.example` to `.env` in its respective folder and fill in your values:

- `backend/.env` (from `backend/.env.example`):
  - `MONGO_URL` — MongoDB connection string
  - `PORT` — API port (default: `3002`)
  - `JWT_SECRET` — Secret key for signing JWTs
  - `JWT_EXPIRES_IN` — Token expiration (e.g., `7d`)
  - `FRONTEND_URL` — Allowed CORS origin for `frontend` (default: `http://localhost:3000`)
  - `DASHBOARD_URL` — Allowed CORS origin for `dashboard` (default: `http://localhost:3001`)
- `dashboard/.env` (from `dashboard/.env.example`):
  - `VITE_API_URL` — Backend API base URL (default: `http://localhost:3002`)
- `frontend/.env` (from `frontend/.env.example`):
  - `VITE_API_URL` — Backend API base URL (default: `http://localhost:3002`)
  - `VITE_DASHBOARD_URL` — Dashboard URL (default: `http://localhost:3001`)

### 2. Install & Run

Run each service in a separate terminal:

```bash
# Backend (http://localhost:3002)
cd backend
npm install
npm start

# Frontend (http://localhost:3000)
cd frontend
npm install
npm start

# Dashboard (http://localhost:3001)
cd dashboard
npm install
npm start
```

## Testing & Production Builds

```bash
# Run backend RBAC & trading tests
npm --prefix backend test

# Build frontend and dashboard for production
npm --prefix frontend run build
npm --prefix dashboard run build
```

## Deployment Notes

- Deploy `backend/` as a Node.js web service and set `MONGO_URL`, `JWT_SECRET`, `FRONTEND_URL`, and `DASHBOARD_URL`.
- Deploy `frontend/` and `dashboard/` as static sites (`npm run build` -> `dist/`), setting `VITE_API_URL` (and `VITE_DASHBOARD_URL` for `frontend/`) to your deployed URLs.
