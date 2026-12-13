# SMS STORM 2026 — Advanced Local SMS Simulation Platform

> **DEMO MODE ONLY:** SMS STORM 2026 is a 100% locally sandboxed SMS simulation dashboard for UI/UX, load visualization, and cybersecurity training demos. It **never** sends real SMS messages, **never** connects to telecom gateways, and **only** generates fictional unusable OTPs (`DEMO-XXXX-VOID`).

## Features
- **Module 1 — Main Command Dashboard**: Live animated KPIs (Total Simulated Messages, Active Sessions, Total Duration, Messages/Session), Recent Activity feed, and System Status guardrails.
- **Module 2 — Ultra-Fast SMS Simulator**: Fictional `555-01xx` presets, custom sender/message with token interpolation (`{{SEQ}}`, `{{DEMO_OTP}}`, `{{TIME}}`), random fictional generator, adjustable speed up to **500 simulated msg/sec (STORM MAX)**, quantity up to 5,000, Start / Pause / Resume / Stop / Reset controls.
- **Module 3 — Live Message Console & Virtual Handset**: Real-time terminal with sequence IDs, millisecond timestamps, delivery status badges, search filtering, JSON/CSV local export, and live Virtual Sandbox Handset preview.
- **Module 4 — Message Templates**: Categorized fictional templates (`Welcome`, `Shopping`, `Banking Demo`, `Delivery`, `Educational`, `Demo OTP`) plus custom template creation.
- **Module 5 — Chart.js Analytics**: Messages over time, session history, messages per minute, and average simulation speed curves with time-range filtering.
- **Module 6 — Admin Control Center**: JWT-protected session management, security/audit logs, demo user management, application settings, and confirmed history wipe.
- **Module 7 — Security & Safety**: Zod validation, tiered rate limiting (`express-rate-limit`), Helmet headers, `scrypt` password hashing, HS256 JWT auth, PII phone masking, and zero real telecom transmission.
- **Module 8 — UX Polish**: Responsive collapsible sidebar + mobile drawer, Dark/Light theme toggle, Framer Motion transitions, glassmorphism UI, Toast notifications, and Confirmation dialogs.

## Prerequisites
- **Node.js `>= 22.13.0`** (uses built-in `node:sqlite` — tested on Node `v24.11.1`)
- **npm**

## Local Installation & Development

```bash
# 1. Install backend and frontend dependencies
npm --prefix server install
npm --prefix client install

# 2. Configure environment variables (already seeded for local dev in server/.env)
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Start both Backend (port 4000) and Frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

### Demo Evaluation Accounts
- **Admin**: `admin@smsstorm.demo` / `AdminDemo!2026` (or click **1-Click Demo Admin Sign-In** in the Sign In modal)
- **Operator**: `operator@smsstorm.demo` / `OperatorDemo!2026`

## Testing & Verification

```bash
# Run backend API & security integration tests
npm test

# Build frontend production bundle
npm run build
```

## Deployment
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Vercel frontend deployment and Render/Railway backend deployment instructions.
