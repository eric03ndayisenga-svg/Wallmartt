# Walmart Smart Retail – Deployment Guide

This package contains the **Walmart Smart Retail & Fulfillment** full-stack web application (React + TypeScript + Vite frontend and Express API + SSE backend with persistent local JSON database storage).

## Quick Deploy on Render (Free Plan)
This lightweight GitHub repository includes `render.yaml` for direct Blueprint or Web Service deployment on Render:
1. Extract `walmart-github-render.zip` and upload the contents to a new GitHub repository (less than 70 lightweight files, no bloated build caches).
2. On **Render.com**, choose **New → Web Service** (or **New → Blueprint** to auto-detect `render.yaml`).
3. If configuring manually:
   - **Runtime:** `Node`
   - **Plan:** `Free ($0/month)`
   - **Build Command:** `npm install --include=dev --no-audit --no-fund && npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
   - **Health Check Path:** `/api/health`
   - **Environment Variables:** `NODE_ENV=production`, `NODE_VERSION=22.22.0`

## Manual / VPS / Railway / Cloud Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Build the production frontend (`dist/`):
   ```bash
   npm run build
   ```
3. Start the server:
   ```bash
   NODE_ENV=production npx tsx server.ts
   ```

## Environment Variables
Copy `.env.example` to `.env` if needed:
- `PORT`: Defaults to `3000` (automatically respects platform `PORT`).
- `NODE_ENV`: Set to `production` to serve static files directly from `dist/`.
- `WALMART_SESSION_SECRET`: Recommended persistent secret on free hosts so sessions survive container restarts.
