# Deployment Guide (Vercel Frontend + Node Backend)

## 1. Backend Deployment (Render or Railway)
Because the backend uses Express + persistent SQLite (`node:sqlite` requiring Node >= 22.13), deploy `server/` to a persistent Node host such as **Render** or **Railway**:

### Option A: Render (Blueprint included via `render.yaml`)
1. Push repository to GitHub/GitLab.
2. In Render, choose **New + -> Blueprint** and select this repository (`render.yaml` is pre-configured).
3. After Vercel is deployed, set `CORS_ORIGIN` in Render to your Vercel URL (e.g., `https://sms-storm-2026.vercel.app`).
4. Note: On free ephemeral disks, SQLite resets on redeploy; attach a Render Persistent Disk mounted at `/opt/render/project/src/server/data` for permanent storage.

### Option B: Railway (Config included via `railway.json` & `server/Dockerfile`)
1. Create a new Railway project from GitHub (`railway.json` uses `server/Dockerfile` running `node:24-alpine`).
2. Set environment variables:
   - `NODE_ENV=production`
   - `JWT_SECRET=<64-char random secret>`
   - `CORS_ORIGIN=https://your-vercel-app.vercel.app`
3. Attach a Railway Volume mounted at `/app/data` for persistent SQLite storage.

## 2. Frontend Deployment (Vercel)
1. Import the repository into Vercel and set **Root Directory** to `client`.
2. Framework Preset: **Vite** (`client/vercel.json` handles SPA rewrites and security headers).
3. Add Environment Variable in Vercel:
   - `VITE_API_URL=https://your-backend-service.onrender.com` (no trailing slash).
4. Deploy!
