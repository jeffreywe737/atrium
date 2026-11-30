# Atrium — Homes & 3D walkthroughs in Lebanon

Walk through a home in 3D, meet the agent inside it, and see every fact before you visit.

- **Web app:** Next.js + TypeScript (`apps/web`)
- **3D engine:** web engine today, Unity 6 (C#) build next, both behind one protocol (`packages/tour-protocol`, `apps/tour-unity`)
- **Database:** PostgreSQL on Supabase, schema and tests in `packages/db`
- **Architecture and decisions:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

> Prototype: listings, people and prices are sample data; accounts and activity are stored in the browser.
> Listing photos are illustrative (Unsplash), 360° rooms are free sample panoramas (Poly Haven, CC0).

## Run it

```bash
npm install
npm run dev                 # http://localhost:3000 (real URLs, like Vercel)
npm run build:static        # self-contained prototype in apps/web/out (hash URLs)
```

## Test it

```bash
npm run typecheck                       # TypeScript
npm run test -w @atrium/web             # unit tests: filters, scheduling, protocol, routes, guided visit
npm run test -w @atrium/db              # database: migrations, no double-booking, row-level security
npm run build:static && cd apps/web && npx playwright test   # end-to-end journeys (desktop + phone)
```

CI (`.github/workflows/ci.yml`) runs all of these on every push.

## Repository

```
apps/web/                 Next.js app
  src/app/                routes (/, /listing/[id], /tour/[id], …) with listing metadata for search and sharing
  src/app-shell/          workspace state, router (real URLs on Vercel, hash URLs in the static prototype)
  src/features/           listings, search, tour, meetings, messages, saved, compare, sell, account, agents
  src/domain/             types and rules: filters, scheduling, formatting, listing intelligence
  src/data/               repositories (local now, Supabase next) and sample data
  src/engine/             tour engines: web (three.js) and Unity loader; live-visit presence
  e2e/                    Playwright journeys
  test/                   Vitest unit tests
packages/tour-protocol/   app ↔ engine messages (TypeScript) + house descriptions
packages/db/              SQL migrations for Supabase + tests on PGlite
apps/tour-unity/          Unity 6 project (C#): bridge, player, house builder, presence, tests
docs/                     architecture
```

## Deploy

Vercel project `atrium-lebanon`, root directory `apps/web`. Every push to `main` deploys.
Set `NEXT_PUBLIC_UNITY_BUILD_URL` to switch the tour to the Unity build.
