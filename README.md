# 🕐 Retime

> Cloud-based, multi-tenant employee attendance tracking system with hierarchical organization support.

---

## Overview

Retime is a scalable SaaS platform that enables organizations to track employee attendance in real time. Built for multi-tenancy, each organization operates in complete isolation with full support for nested hierarchical structures — from company-wide policies down to individual departments and teams.

---

## Features

- **Multi-Tenant Architecture** — Complete data isolation per organization with shared infrastructure
- **Hierarchical Organizations** — Support for nested org structures (Company → Division → Department → Team)
- **Real-Time Attendance Recording** — Clock-in/out with timestamp, location, and device metadata
- **Role-Based Access Control** — Permissions scoped to hierarchy level (Admin, Manager, Employee)
- **Session & Cache Management** — Redis-backed sessions and fast attendance state lookups
- **Audit Logs** — Immutable records of all attendance events per tenant
- **REST API** — Clean, versioned API for integration with HR and payroll systems

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB |
| Cache / Sessions | Redis |
| Auth | JWT + Redis session store |
| Multi-Tenancy | Tenant-scoped MongoDB collections / namespacing |

---

## Architecture

```
┌─────────────────────────────────────────────┐
│                  Client Apps                │
│          (Web / Mobile / Kiosk)             │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│              API Gateway / LB               │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│           Node.js Application               │
│                                             │
│  ┌──────────────┐   ┌─────────────────────┐ │
│  │  Auth Module │   │  Attendance Module  │ │
│  └──────────────┘   └─────────────────────┘ │
│  ┌──────────────┐   ┌─────────────────────┐ │
│  │  Org / Hier. │   │  Reporting Module   │ │
│  └──────────────┘   └─────────────────────┘ │
└────────┬────────────────────┬───────────────┘
         │                    │
┌────────▼────────┐  ┌────────▼────────┐
│    MongoDB      │  │     Redis       │
│  (per-tenant    │  │  (sessions,     │
│   collections)  │  │   cache, queues)│
└─────────────────┘  └─────────────────┘
```

### Multi-Tenant Data Model

Each tenant's data is namespace-isolated in MongoDB. Organizations support unlimited hierarchy depth:

```
Organization (Tenant Root)
└── Division
    └── Department
        └── Team
            └── Employee
```

---

## Prerequisites

- **Node.js** v18+
- **MongoDB** v6+
- **Redis** v7+

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-org/retime-back.git
cd retime-back
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# App
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000

# MongoDB
MONGO_URI=mongodb://localhost:27017/retime

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Auth
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=1d
SESSION_TTL=86400

# Multi-tenancy
DEFAULT_TENANT_PLAN=free
```

### 4. Run the application

```bash
# Development
npm run dev

# Production
npm start
```

---

## Redis Usage

Redis is used for three purposes:

- **Session Store** — JWT session tracking with TTL-based expiry
- **Attendance State Cache** — Fast lookup of an employee's current clock-in status (avoids frequent DB reads)
- **Rate Limiting** — Per-tenant API rate limiting to ensure fair usage across tenants

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push and open a Pull Request

---

