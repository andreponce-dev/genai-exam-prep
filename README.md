# AIP-C01 Practice Lab

A scenario-driven practice app for the **AWS Certified Generative AI Developer — Professional
(AIP-C01)** exam. Every scenario is a realistic case with stated constraints (traffic, budget,
latency, compliance) asking you to **optimize an existing system**, **design an agentic system from
scratch**, or **produce a full architecture** — not a theory quiz.

## What's inside

- **31 scenarios** spanning all 8 exam domains and all three difficulty levels, each answerable two
  ways:
  - **Exam mode** — pick from 4 options, graded instantly against a fixed rubric that explains why
    the correct option wins and why each of the other three fails.
  - **Open mode** — write your own answer in free text; an AI grader (Claude, called from the
    backend) scores it on correctness, cost, performance, security, and reliability, tells you what
    you missed and what would break in production, then shows a reference solution.
- **Dashboard** tracking your scores over time by exam domain, by skill tag, and by mode, surfacing
  your weakest areas.
- **Service Catalog** — 26 AWS services with what they're for, when to choose them over
  alternatives, and their real limits/numbers.
- **Pattern Library** — 10 recurring architecture patterns with capacity, cost profile, and
  trade-offs.
- **Architecture Canvas** — drag AWS services onto a visual canvas and connect them into your own
  diagrams, or just type an instruction ("connect S3 to Lambda, then Lambda to DynamoDB") and let
  the AI wire it up for you.
- **Notes** — attach freeform notes to any scenario, service, or pattern, and search them later.
- **`docs/`** — the full reference material (organized by domain) this app's content was built
  from, if you want to read straight through instead of practicing scenario-by-scenario.

All progress, answers, and notes persist in SQLite via Prisma — a local file in dev, or a remote
[Turso](https://turso.tech) database in production (see [Deploying to Vercel](#deploying-to-vercel)).

## Running it locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

That's it — `npm run dev` automatically runs the database migration and seeds all scenarios/
services/patterns the first time (and is a safe no-op on every run after that; your attempts and
notes are never touched by it). Open <http://localhost:4300>.

### Enabling AI features (Open Mode grading + Canvas assist)

Open Mode's grading and the Canvas's "tell the AI what to connect" assistant both need a Claude API
key. Copy `env.example` to `.env` and fill in:

```bash
ANTHROPIC_API_KEY="sk-ant-..."
```

Get a key at <https://console.anthropic.com/>. Without a key, Exam Mode and manual drag-and-drop
diagramming still work fully — only the two AI-assisted features need it. The key is only ever read
server-side (`src/lib/grading.ts`, `src/lib/diagram-assist.ts`) and never sent to the browser.

### Other useful commands

```bash
npm run build        # production build (also migrates + seeds first)
npm run start         # run the production build
npm run db:studio     # open Prisma Studio to browse the database
npm run db:seed        # re-run the seed manually
```

## Deploying to Vercel

Vercel's filesystem is ephemeral, so the local SQLite file (`dev.db`) can't be used in production —
notes, attempts, and custom scenarios would vanish between requests. Instead, this app talks to
[Turso](https://turso.tech) (hosted, SQLite-compatible libSQL) in production; the Prisma client
(`src/lib/prisma.ts`) and CLI (`prisma.config.ts`) both already switch transparently between a
local file and a remote Turso database based on `DATABASE_URL`/`DATABASE_AUTH_TOKEN` alone — no
code changes needed either way.

### 1. Create a Turso database (one-time, needs your own Turso account)

```bash
# Install the CLI (if you don't have it) - see https://docs.turso.tech/cli/installation
irm https://get.tur.so/install.ps1 | iex     # Windows PowerShell
curl -sSfL https://get.tur.so/install.sh | bash   # macOS/Linux

turso auth login
turso db create genai-exam-prep
turso db show genai-exam-prep --url            # -> DATABASE_URL (libsql://...)
turso db tokens create genai-exam-prep         # -> DATABASE_AUTH_TOKEN
```

### 2. Push the schema to it

With those two values in your shell (or a temporary `.env`):

```bash
DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npx prisma migrate deploy
DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npx prisma db seed
```

### 3. Deploy

```bash
npx vercel link
npx vercel env add DATABASE_URL        # paste the libsql:// URL
npx vercel env add DATABASE_AUTH_TOKEN # paste the token
npx vercel env add ANTHROPIC_API_KEY   # optional, for AI grading/diagram assist/scenario generation
npx vercel --prod
```

Vercel's build runs `prebuild` (`prisma migrate deploy && prisma db seed`) automatically using those
env vars, so new migrations apply on every deploy; the seed is idempotent (upserts) and never
touches existing attempts/notes/custom scenarios.

## Tech stack

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui, Prisma + SQLite for persistence,
React Flow (`@xyflow/react`) for the architecture canvas, the Anthropic SDK for AI grading and the
diagram assistant. Single app, no external services required beyond the AI API.

## Project structure

```
src/app/                 Pages (dashboard, scenarios, services, patterns, notes) and API routes
src/components/          Shared UI (nav, badges, the scenario workspace, notes widget)
src/lib/                 Prisma client singleton, AI grading logic
prisma/schema.prisma      Data model
prisma/seed.ts            Seeds domains/tags/services/patterns, then scenarios
prisma/seed-data/         The 31 scenarios themselves (situation, constraints, options, rubrics)
docs/                      Reference material the scenario content is grounded in, by domain
```
