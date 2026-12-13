# SMS STORM 2026 — System Architecture

## 1. Overview
SMS STORM 2026 is a **100% locally sandboxed SMS simulation platform** built strictly for controlled demonstration, UI telemetry, and cybersecurity training workflows. **Zero telecom carriers, SMS gateways, or external messaging APIs exist anywhere in the codebase.**

## 2. High-Throughput Simulation Engine
To achieve up to **500 simulated messages/sec (STORM MAX)** with smooth 60fps UI updates and zero HTTP socket exhaustion:
- The client hook (`client/src/hooks/useSimulationEngine.js`) uses a frame-accurate `performance.now()` quota accumulator running every `16ms`.
- Visible terminal output maintains a bounded rolling window (`MAX_CONSOLE_MESSAGES = 260`) so the DOM remains crisp during 5,000-message runs.
- Every `250ms` (and on Pause/Stop/Complete), generated records flush in a batch to `POST /api/simulations/:id/batch`.
- The backend (`server/src/routes/simulations.js`) wraps each batch in a single SQLite `BEGIN ... COMMIT` transaction using WAL mode (`node:sqlite`).

## 3. Security & Privacy Architecture
- **No Real SMS / Telecom Isolation**: No outbound SMS SDKs or webhooks exist.
- **PII Protection**: `maskDemoPhone()` preserves only reserved fictional `555-01xx` numbers and `DEMO-` node identifiers while masking other digit inputs (`+XX (•••) •••-1234 [VIRTUAL-SINK]`) before database storage.
- **Unusable Fictional OTPs**: All generated codes use `DEMO-XXXX-VOID` formatting.
- **Authentication**: Passwords hashed via `crypto.scryptSync` + 16-byte per-user salts (`timingSafeEqual`). Sessions use HS256 JWTs signed with `JWT_SECRET`.
- **RBAC**: Admin routes require `requireAdmin` JWT authorization (`role === 'admin'`).
- **Rate Limiting & Headers**: Tiered `express-rate-limit` middleware + `helmet` + Zod runtime validation.
