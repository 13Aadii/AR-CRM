# AR-CRM
AR CRM- Real-time compliance tracking, automated expiry alerts, and seamless carrier management — all in one quiet, powerful platform.

---

## Overview

**AR-CRM** is a multi-tenant fleet and compliance management platform built for commercial carriers. It centralizes vehicle fleets, driver profiles, compliance documents, expiration tracking, and role-based workflows in a single workspace—with strict organization-level data isolation.

---

## How It Works

1. **Multi-Tenant Architecture:** Every carrier agency operates as an isolated organization. All API requests verify organization membership and role permissions in the database before returning or modifying data.
2. **Authentication & Security:** Uses `HttpOnly` cookie-based JWTs with refresh token rotation, email OTP verification, Cloudflare Turnstile protection, `zod` input validation, rate limiting, and `Helmet` security headers.
3. **Document & Expiry Tracking:** Compliance documents (CDLs, Medical Cards, Registrations, Inspections, Insurance) are validated on upload (size, magic-byte, and threat checks) and stored locally in development or in AWS S3 in production.
4. **Automated Alerts:** A scheduled expiry worker (`worker:expiry`) checks upcoming document and vehicle expirations and sends in-app and email notifications.

---

## User Roles & Responsibilities

| Role | What They Do |
| :--- | :--- |
| **Super Admin** | Oversees the entire platform: manages registered carrier agencies (activate/suspend), inspects global audit logs, monitors platform growth reports (1M / 3M / 1Y), and configures system-wide security controls. |
| **Carrier Admin** | Manages their carrier agency: adds and tracks fleet vehicles/units, manages drivers and team members, monitors carrier health/compliance/safety/insurance gauges, and configures agency notification preferences. |
| **Compliance Manager** | Reviews and verifies uploaded compliance documents (CDL, Medical Card, Registration, Inspection) in the Document Vault, tracks upcoming expirations in the Expiration Matrix, and monitors vehicle compliance. |
| **Driver** | Views their assigned vehicle, checks their personal compliance status, uploads required driver/vehicle documents, and receives expiry/verification alerts. |

---

## Tech Stack

- **Frontend (`apps/web`):** React 19, Vite, Tailwind CSS v4, React Router, Lenis
- **Backend (`apps/api`):** Node.js, Express 5, Prisma ORM (MariaDB / MySQL), Zod, JWT, AWS S3 SDK, Nodemailer
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) gating on lint, API tests, Web tests, and production build

---

## Project Structure
ar-crm/
├── apps/
│   ├── api/          # Express API, Prisma schema & migrations, background worker, tests
│   └── web/          # React + Vite frontend, role-based dashboards, tests
├── .github/
│   └── workflows/    # CI pipeline (lint, test, build)
└── package.json      # Workspace scripts


---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy the example files and fill in your local values:
- `apps/api/.env.example` → `apps/api/.env`
- `apps/web/.env.example` → `apps/web/.env.local`

### 3. Set up the database
```bash
npx prisma migrate dev --schema=apps/api/prisma/schema.prisma
```

### 4. Run in development
```bash
# Terminal 1: Start API
npm run dev:api

# Terminal 2: Start Web
npm run dev:web
```

### 5. Run tests, lint & build
```bash
npm run lint
npm test --workspace=apps/api
npm test --workspace=apps/web
npm run build
```
```


