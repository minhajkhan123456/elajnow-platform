# Elajnow Platform

A telemedicine web application connecting patients with qualified doctors for online consultations. Patients
describe a health concern, pay for a consultation, and are matched by a care coordinator (agent) with an available
doctor for a real-time chat/audio/video consultation, ending in a digital prescription.

The platform has four authenticated portals — **Patient**, **Doctor**, **Agent/Care Coordinator**, and **Admin** —
plus a public marketing site.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, PostgreSQL, Prisma ORM
- **Real-time:** Socket.IO
- **Auth:** JWT-based auth with role-based access control (RBAC)

## Project Structure

```
server/   Express + Prisma API, Socket.IO, Prisma schema, seed script
web/      Next.js 14 frontend (public site + 4 portals)
docker-compose.yml  Postgres + server + web for a one-command local stack
```

## Quick Start (Docker Compose)

```bash
docker compose up --build
```

This starts PostgreSQL, runs migrations, and serves:
- Web app: http://localhost:3000
- API: http://localhost:4000

After the stack is up, seed demo data (see below).

## Manual Setup

### 1. Database

Start a local PostgreSQL instance (or use Docker: `docker run -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=elajnow -p 5432:5432 postgres:16-alpine`).

### 2. Backend (`server/`)

```bash
cd server
cp .env.example .env   # fill in DATABASE_URL, JWT_SECRET, etc.
npm install
npm run prisma:generate
npm run prisma:migrate   # creates schema
npm run seed              # loads demo data
npm run dev                # starts API on http://localhost:4000
```

### 3. Frontend (`web/`)

```bash
cd web
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev   # starts on http://localhost:3000
```

## Demo Accounts

The seed script (`server/prisma/seed.ts`) creates realistic demo data across every consultation state. All demo
accounts use the password `Demo1234!`. Example logins:

| Role    | Email                    |
|---------|--------------------------|
| Admin   | `admin@elajnow.demo`     |
| Agent   | `agent1@elajnow.demo`    |
| Doctor  | `doctor1@elajnow.demo`   |
| Patient | `patient1@elajnow.demo`  |

## Consultation Lifecycle

```
DRAFT → AWAITING_PAYMENT → PAID → WAITING_FOR_ASSIGNMENT → DOCTOR_ASSIGNED
  → AWAITING_DOCTOR_ACCEPTANCE → ACCEPTED → IN_PROGRESS → COMPLETED
                                          ↘ CANCELLED (at various points)
```

Payment is required before a request enters the assignment queue, matching the core business rule.

## Known Simplifications (MVP scope)

This build focuses on a fully functional, real (non-mocked) implementation of the core business logic and all four
portals, but scopes down a few third-party integrations that would require paid provider accounts / production
secrets:

- **Payments** use a modular mock provider (`POST /api/consultations/:id/pay`) rather than a live payment gateway —
  the payment status model (`PENDING → PAID → REFUNDED`) is fully implemented so a real provider can be dropped in.
- **File storage** uses placeholder file references instead of a real cloud object storage upload flow.
- **Google OAuth** uses a demo-mode flow that calls the real backend endpoint without a full OAuth redirect.
- **Prescription downloads** generate a plain-text file client-side rather than a formatted PDF.
- **Audio/video calls** provide the UI/state layer for a consultation room; no third-party WebRTC/SFU provider
  (Agora/Daily/Twilio) is wired in.
- **Email/SMS/push notifications** are implemented as in-app notifications only; the notification service is
  structured so an email/SMS provider can be added without changing calling code.

## Known Vulnerabilities Caveat

`npm audit` reports advisories in `next@14.2.x` that are only fixed in Next.js 15/16. Next.js 14 was kept per the
project's tech-stack requirement; upgrading would be a breaking change out of scope for this build.
