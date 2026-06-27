# PennyPilot

**PennyPilot** is a production-ready, AI-powered personal finance & budgeting SaaS — your intelligent financial operating system.

Track expenses, build budgets, hit savings goals, monitor subscriptions, and get personalized AI insights in a beautiful dashboard inspired by Stripe, Linear, and Copilot Money.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748)

## Features

| Area | Capabilities |
|------|-------------|
| **Dashboard** | Total balance, income/expenses, savings rate, cash flow, budget health, AI insights |
| **Transactions** | CRUD, categorization, search/filter, CSV import/export, infinite scroll |
| **Accounts** | Checking, savings, credit, cash, investment — net worth tracking |
| **Budgets** | Category budgets, rollover, alerts, AI recommendations |
| **Goals** | Progress bars, timeline, completion projections |
| **Subscriptions** | Recurring detection, renewal reminders, annual cost |
| **Analytics** | Cash flow, net worth, income/expense/savings trends, budget utilization |
| **Reports** | Monthly reports with PDF (print) and CSV export |
| **AI Assistant** | OpenAI-powered advisor with offline heuristic fallback |
| **Auth** | Email/password, Google OAuth, email verification, password reset |
| **Security** | Zod validation, rate limiting, protected routes, encrypted sessions |

## Tech Stack

- **Frontend:** Next.js 15 App Router, React 19, TypeScript, TailwindCSS, shadcn/ui, Framer Motion, Recharts
- **Backend:** Server Actions, Route Handlers
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** Auth.js (NextAuth v5)
- **State:** Zustand
- **AI:** OpenAI API
- **Email:** Resend
- **Testing:** Vitest, React Testing Library, Playwright
- **Deploy:** Vercel + Neon

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL (local or [Neon](https://neon.tech))

### 1. Clone & install

```bash
git clone <repo-url> pennypilot
cd pennypilot
npm install
```

### 2. Environment

```bash
cp .env.example .env
```

Fill in at minimum:

```env
DATABASE_URL="postgresql://..."
AUTH_SECRET="run: openssl rand -base64 32"
AUTH_URL="http://localhost:3000"
```

### 3. Database

```bash
npm run db:push      # push schema to Postgres
npm run db:seed      # optional demo data
```

Demo credentials after seeding:

- **Email:** `demo@pennypilot.app`
- **Password:** `Demo1234!`

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run db:push` | Push Prisma schema |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm test` | Run unit tests (Vitest) |
| `npm run test:e2e` | Run E2E tests (Playwright) |
| `npm run typecheck` | TypeScript check |

## Project Structure

```
src/
├── app/              # Next.js App Router pages & API routes
├── actions/          # Server Actions
├── ai/               # OpenAI assistant & context builder
├── analytics/        # Analytics queries
├── components/       # React components (ui/, layout/, feature/)
├── hooks/            # Custom React hooks
├── lib/              # Utilities, auth, prisma, finance
├── middleware.ts     # Route protection
├── services/         # Data access layer
├── store/            # Zustand stores
├── types/            # Shared TypeScript types
└── validators/       # Zod schemas
prisma/
├── schema.prisma     # Database schema
└── seed.ts           # Demo seed data
tests/
├── unit/             # Vitest unit tests
└── e2e/              # Playwright E2E tests
```

## Deployment (Vercel + Neon)

1. Create a [Neon](https://neon.tech) PostgreSQL database and copy the connection string.
2. Deploy to [Vercel](https://vercel.com) and set environment variables from `.env.example`.
3. Run `npm run db:push` against your production database (or use `db:migrate`).
4. Optional: set `OPENAI_API_KEY` for live AI, `RESEND_API_KEY` for emails, `CRON_SECRET` for scheduled notifications.

## AI Assistant

With `OPENAI_API_KEY` set, the assistant uses GPT to answer questions grounded in your real financial data. Without it, a built-in heuristic engine still provides useful, data-driven answers — so the app works fully offline.

## License

MIT
