# SMS STORM 2026 — REST API Reference

Base URL (local dev): `http://localhost:4000`

## Health & Telemetry
- `GET /api/health` — Returns service status, `demoMode: true`, `realSmsSendingEnabled: false`, SQLite latency, and active limits.
- `GET /api/dashboard` — Returns KPIs (`totalSimulatedMessages`, `activeSessions`, `totalDurationMs`, `messagesPerSession`), `recentActivity`, `recentSessions`, and `systemStatus`.

## Authentication
- `POST /api/auth/register` — Register a demo `operator` account (`name`, `email`, `password`).
- `POST /api/auth/login` — Authenticate and receive a Bearer JWT (`email`, `password`).
- `GET /api/auth/me` — Verify Bearer token and return current profile.
- `POST /api/auth/logout` — Record logout audit event.

## Simulations (Rate Limited)
- `GET /api/simulations` — List recent simulation sessions.
- `GET /api/simulations/:id` — Inspect session metadata and up to 500 simulated messages.
- `GET /api/simulations/messages/recent` — Retrieve latest messages across sessions.
- `POST /api/simulations` — Create a new local simulation session (`targetPhone`, `senderName`, `messageTemplate`, `quantity`, `speedMsgPerSec`, `randomize`, `category`).
- `POST /api/simulations/:id/batch` — Persist a batch of simulated messages in a single transaction.
- `POST /api/simulations/:id/generate` — Generate simulated messages server-side for API testing.
- `PATCH /api/simulations/:id/state` — Transition simulation status (`running`, `paused`, `stopped`, `completed`).

## Templates & Analytics
- `GET /api/templates?category=all` — List fictional SMS templates.
- `GET /api/templates/random-sample` — Generate one random fictional SMS payload.
- `POST /api/templates` — Save a custom local template.
- `DELETE /api/templates/:id` — Remove a custom template.
- `GET /api/analytics?range=all|24h|1h` — Retrieve Chart.js datasets (`messagesOverTime`, `sessionHistory`, `messagesPerMinute`, `categoryDistribution`).

## Admin Control Center (Requires `admin` Bearer JWT)
- `GET /api/admin/overview` — Global stats, sessions, users, audit logs, and settings.
- `PATCH /api/admin/sessions/:id/stop` — Force-stop an active session.
- `DELETE /api/admin/sessions/:id` — Delete a simulation session.
- `POST /api/admin/history/clear` — Wipe stored simulation sessions and messages.
- `GET /api/admin/logs?severity=all` — Filter security & simulation audit logs.
- `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id` — Manage demo accounts.
- `GET /api/admin/settings`, `PATCH /api/admin/settings` — Read/update speed caps, quantity limits, rate limits, and demo banner text.
