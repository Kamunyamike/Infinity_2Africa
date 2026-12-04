# CloudDesk — Roadmap to the Commercial Edition

The hackathon edition proves the user experience. The commercial edition replaces each simulated component with real infrastructure while keeping the same UI and module boundaries.

## Phase 1 — Real backend (weeks 1–4)

- **Django REST Framework + PostgreSQL** API replacing the Pinia “service” stores (`auth`, `files`, `wallet`, `workspace`). The stores become thin API clients.
- **Identity**: server-side accounts with Argon2 password hashing, email verification, HTTPS-only session cookies or OIDC, rate limiting and audit logs.
- **Ledger**: double-entry wallet ledger; `lib/billing.ts` pricing logic moves server-side unchanged.

## Phase 2 — Real cloud workspaces (weeks 4–10)

- **Workspace image**: Ubuntu + Xfce + LibreOffice + Firefox in a hardened container (or Firecracker micro-VM for stronger isolation).
- **Orchestrator**: Kubernetes operator implementing the same lifecycle the prototype shows (`stopped → provisioning → running → stopping → stopped`, plus `error`).
- **Scheduler & capacity**: resource requests/limits per plan, cluster autoscaling, launch queueing with honest “capacity unavailable” responses (no charge).
- **Streaming**: Apache Guacamole or KasmVNC over WebSockets/WebRTC behind TLS; adaptive quality for low-bandwidth mobile networks; touch-friendly input layer.
- **Idle policy**: auto-stop when no client is connected for a configurable period.

## Phase 3 — Storage, metering and payments (weeks 8–14)

- **Persistent storage**: per-user encrypted block volumes, snapshot backups to object storage, quotas per plan.
- **Metering**: per-second usage events (Prometheus + event stream) feeding the billing service; billing stops at confirmed shutdown.
- **Payments**: mobile money (e.g. M-Pesa, Airtel Money) and cards via a licensed payment provider; local-currency pricing; spending limits and low-balance notifications (SMS / push).

## Phase 4 — Scale and trust (months 4–9)

- Data centres / cloud regions close to users (latency matters for streaming).
- Security review and penetration testing, data-protection compliance (e.g. Kenya DPA, GDPR where applicable).
- Observability (SLOs, alerting), support tooling, abuse prevention.
- Offerings for schools, co-working spaces and employers (team wallets, managed images).

## Product extensions

- Pre-installed learning paths (coding, digital skills) for students.
- Bluetooth keyboard / external display mode on Android.
- Offline-tolerant file sync for intermittent connectivity.
- Marketplace of workspace images (design, data science, development).
