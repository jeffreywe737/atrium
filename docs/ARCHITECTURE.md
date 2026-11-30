# Atrium — Architecture & Technical Decisions

Version 1.0 · 1 December 2026 · Owner: Jeffrey

## 1. Product vision

Atrium lets a buyer or tenant walk through a home in 3D and meet the agent inside it, so most people never need a first physical visit. Everything else in the app serves that moment: finding the right home, trusting the listing, and deciding.

Three things make a listing on Atrium different from OLX or a classic agency site:

- **Walk it, don't just look at it.** Every home with a tour opens in a game-engine walkthrough: move with arrows, keyboard, joystick or by tapping the floor; switch to dollhouse view; read room sizes as you walk.
- **Meet the agent in the house.** Besides in-person visits and video calls, a buyer can book a *live guided visit*: the agent and buyer are in the same 3D home at the same time, talking, with the agent able to point at things and lead the way.
- **All the information, in one place.** Price history, price per m² against the area, verification checks, title deed type, electricity (EDL) hours and generator cost, water, building fees, buying costs (5% registration, stamp duty, lawyer), nearby places and a due-diligence checklist.

Success measure: the share of serious buyers who shortlist or make an offer after a virtual visit only, and fewer wasted in-person visits for agents.

## 2. System overview

```mermaid
flowchart TB
  subgraph Clients["Buyers, tenants and agents"]
    WEB["Web app — Next.js + TypeScript<br/>Hosted on Vercel<br/>Tour engine: web engine now, Unity WebGL next"]
    MOB["iOS and Android apps (phase 4)<br/>Tour engine: Unity as a Library"]
  end
  subgraph Supabase["Supabase (managed backend)"]
    PG["PostgreSQL + PostGIS<br/>listings, meetings, chat, geo"]
    AUTH["Auth<br/>Google, Apple, phone codes"]
    ST["Storage + CDN<br/>photos, 360° rooms, 3D scans"]
    RT["Realtime<br/>chat, alerts, live-visit sync"]
  end
  LK["LiveKit<br/>voice inside the live guided visit"]
  UNITY["Unity 6 project (C#)<br/>builds the tour engine"]
  Clients -->|data, sign-in, files, live updates| Supabase
  Clients -->|voice, video| LK
  UNITY -.->|WebGL / native build| Clients
```

![System overview](system-overview.png)

The apps hold no business data of their own: everything lives in Supabase, voice runs through LiveKit, and the tour engine is a plug-in the apps load through the protocol.

## 3. Technology decisions

The stack is Next.js + TypeScript for the app, Unity (C#) for the 3D walkthrough, and PostgreSQL on Supabase for data, sign-in, files and realtime.

| Layer | Choice | Why this one | Considered instead |
| --- | --- | --- | --- |
| Web app | Next.js (App Router) + TypeScript | Listing pages render on the server, so they appear on Google and show rich previews when shared on WhatsApp. TypeScript catches mistakes before users do. Deploys natively on Vercel. | Plain React + Vite (no server rendering, weaker SEO) |
| 3D walkthrough engine | Unity 6 (C#), URP | A real game engine: physics, collision, lighting, input for keyboard, touch and gamepad. One project builds for the web (WebGL/WebGPU) and runs inside iOS and Android apps ("Unity as a Library"). | Unreal (C++): best visuals, but no web build; streaming needs a GPU server per viewer, too costly. Three.js only: great on the web, but no shared engine for mobile apps. |
| Engine language | C# | Unity scripts are written in C#. C++ only applies to Unreal or Unity native plugins, which Atrium does not need. | C++ via Unreal |
| Database | PostgreSQL (Supabase) + PostGIS | Real estate data is relational: listings, agents, agencies, meetings, offers. Postgres gives transactions, constraints that make double-booking an agent impossible, map and distance search with PostGIS, and full-text search, in one engine. | Firebase/Firestore (weak filtering and joins for 20+ search filters), MongoDB (no relational integrity), MySQL (no PostGIS-level geo) |
| Sign-in | Supabase Auth | Google, Apple, email and phone one-time codes out of the box; issues the tokens the database uses for row-level security. | Auth0, Clerk (extra vendor and cost) |
| Access rules | Postgres row-level security | Rules live next to the data: a buyer sees only their own favourites and messages, an agent edits only their own listings. | Rules in app code only (easy to miss one) |
| Files | Supabase Storage + CDN | Photos, 360° panoramas, floor plans and 3D house files, served fast; image resizing on the fly. | Cloudflare R2 later if 3D downloads get expensive |
| Live updates | Supabase Realtime | Chat, notifications, and syncing the agent's and buyer's positions during a live guided visit. | Firebase, Pusher |
| Voice and video | LiveKit (WebRTC) | Open source, with a web SDK and a Unity SDK, so voice works inside the 3D tour; hosted or self-hosted. | Twilio Video (ended for new customers), Zoom SDK |
| Hosting | Vercel (web) + Supabase (data) + LiveKit Cloud | All managed; the team ships features instead of running servers. | A single VPS (cheaper, but one person must run it) |
| Quality | TypeScript, Vitest, Playwright, GitHub Actions | Type checks, unit tests, end-to-end journeys in a real browser, and database tests run on every push before Vercel deploys. | Manual testing |

## 4. The 3D walkthrough

The app never talks to Unity directly. It talks to a **tour engine** through one small message protocol, so the Unity build and the web engine used in the prototype are interchangeable.

### Engine design (game-engine style)

- A fixed-step game loop (update, then render) at 60 fps, lowering quality automatically on weak phones.
- An input system that merges keyboard (W A S D, arrows, Q/E), on-screen pad, touch joystick, drag-to-look and tap-to-walk into one movement intent.
- A first-person player controller at 1.6 m eye height, with collision against walls and furniture, walking through doors only.
- A scene built from a house description: rooms, walls, doors, windows, furniture, materials, plus optional 360° photos per room.
- Modes: walk, 360° photos, dollhouse (whole house from above).
- Multiplayer presence for live guided visits: the agent's avatar, a pointer the agent can place, and "follow the agent".

### Protocol between the app and the engine (JSON messages, versioned)

| Direction | Message | Meaning |
| --- | --- | --- |
| App → engine | `load` | Open a listing's house description and media |
| App → engine | `setMode` | walk, photos, dollhouse |
| App → engine | `goToRoom` | Jump to a named room |
| App → engine | `input` | Movement and turn intent from the app's controls |
| App → engine | `presence` | Another participant's position and pointer (live visit) |
| Engine → app | `ready` | Scene loaded, list of rooms |
| Engine → app | `roomChanged` | Player walked into another room |
| Engine → app | `pose` | Player position and view, about 10 times a second during a live visit |
| Engine → app | `error` | Loading failed; the app falls back to photos |

In Unity, the web build receives messages through `SendMessage` and answers through a small JavaScript bridge (`.jslib`); inside the mobile apps the same messages go through Unity as a Library.

### How a real house becomes 3D

1. **Phone LiDAR scan (main path).** The agent scans the home with an iPhone Pro using Apple RoomPlan or Polycam. The result (USDZ or glTF) is uploaded, cleaned and compressed, then loaded by Unity at runtime with glTFast.
2. **360° photos per room (minimum).** Any phone or a cheap 360° camera. The engine places them in the rooms of the floor plan, so the walkthrough works even without a scan.
3. **Floor plan to model (fallback).** From the floor plan and room sizes, the engine builds the house procedurally, as the prototype does today.

An agent can start with option 2 the same day and upgrade the listing to option 1 later. A listing's tour shows which kind it is, so buyers know what they are seeing.

## 5. Data model

Twenty tables in PostgreSQL; the meetings table is built so the database itself refuses to book an agent twice at the same time.

| Table | Holds | Key rules |
| --- | --- | --- |
| profiles | Every user: buyer, agent, owner, admin | One row per sign-in account; role decides permissions |
| agencies | Real estate agencies | Agents belong to at most one |
| listings | The home: deal (sale or rent), type, price, size, rooms, location point, Lebanon facts (EDL hours, generator, water, title deed, fees) | Location is a PostGIS point; price history kept separately |
| listing_media | Photos, floor plans, videos | Ordered; each photo labelled with its room |
| tours | A listing's 3D: kind (scan, 360°, procedural), house description, file paths, version | One active tour per listing |
| tour_rooms | Rooms with their 360° photo and position | Used for room-to-room jumps |
| price_history | Every price change with date | Written automatically when a price changes |
| verifications | Checks: identity, ownership documents, photos match, agent licence | Status and date per check |
| availability | An agent's weekly free hours | No overlapping slots per agent |
| meetings | In-person visit, video call, or live guided 3D visit | Time range; database rule: no two active meetings for the same agent overlap |
| meeting_participants | Who joins each meeting | Buyer, agent, invited family |
| favorites | Saved homes | One per user and listing |
| collections, collection_members, collection_items | Shared shortlists with family, with votes and status per home | Members can view or edit |
| saved_searches | Filters with alerts | Alert frequency per search |
| threads, messages | Chat between buyer and advertiser | Only participants can read |
| reports, notifications | Listing reports, in-app notifications | Reports reviewed by admins |

The SQL lives in `packages/db/migrations` and is tested against a real PostgreSQL engine.

## 6. Repository structure

```
atrium/
  apps/web/                 Next.js + TypeScript app
    src/app/                routes: /, /search, /listing/[id], /tour/[id], /visits, /saved, ...
    src/app-shell/          workspace state, router, navigation
    src/features/           listings, search, tour, meetings, messages, saved, compare, sell, account
    src/domain/             types and pure rules: filters, buying costs, quality score, scheduling
    src/data/               repository interfaces + mock adapter (Supabase adapter next)
    src/engine/             web tour engine: loop, input, player, scene, presence
    src/ui/                 shared components and design tokens
    e2e/                    Playwright journeys
  packages/tour-protocol/   message types shared by the app and the engines (TypeScript + C# copy)
  packages/db/              SQL migrations, seed data, database tests
  apps/tour-unity/          Unity 6 project: C# scripts for player, rooms, bridge, presence
  docs/                     architecture notes and decisions
  .github/workflows/        CI: type-check, unit, database and end-to-end tests
```

The screens only call `src/data` repositories. Today those return mock data stored in the browser; switching to Supabase means adding one adapter, not rewriting screens.

## 7. Testing strategy

Every push runs these layers on GitHub, and Vercel only deploys when they pass.

| Layer | Tool | What it proves |
| --- | --- | --- |
| Type check | TypeScript | No broken types |
| Unit tests | Vitest | Search filters, buying costs, quality score, meeting slots, protocol messages, engine collision and movement |
| Database tests | PGlite (real PostgreSQL in Node) | Migrations run cleanly; an agent cannot be double-booked; users only see their own rows |
| End-to-end journeys | Playwright in Chrome, desktop and phone sizes | Sign up, search and filter, open a listing, walk the 3D tour, book a live guided visit, message the agent, save and compare |
| Engine tests (Unity) | Unity Test Framework (C#) | Player collision, room detection, protocol parsing; runs in CI once a Unity licence is added |

## 8. What is built and tested now (phase 0)

| Area | State | Tests |
| --- | --- | --- |
| Web app (Next.js + TypeScript) | All screens ported; real URLs on Vercel, hash URLs in the static prototype | Type check, 29 unit tests |
| Tour engine protocol | TypeScript package + C# copy; web engine speaks it | Protocol unit tests |
| Live guided 3D visit | Booking, Visits page, join, agent avatar walks room to room with captions and questions; simulated agent | Unit + end-to-end (desktop and phone) |
| Database | 6 migrations, 20 tables, row-level security on every table, no double-booking constraint | 17 tests on real PostgreSQL (PGlite) |
| Unity project | C# scripts for bridge, player, house builder, presence, dollhouse; EditMode tests | Syntax-checked; not yet compiled in the Unity Editor |
| End-to-end | 9 journeys + 5 responsive checks | Playwright, desktop and phone |

UI components carried over from the first prototype use an open props type (`AnyProps`); new code (scheduling, meetings, engine, router, repositories) is fully typed. Each feature gets its own props types as it is touched.

## 9. Roadmap

| Phase | Delivers | Replaces |
| --- | --- | --- |
| 0. Prototype (now) | Next.js + TypeScript app, web tour engine with the protocol, live guided visit simulated, meeting booking, SQL schema tested, Unity project scripts, CI | The no-build prototype |
| 1. Real backend | Supabase project, Google, Apple and phone sign-in, listings and favourites in the database, photo uploads | Browser-only storage and simulated sign-in |
| 2. Real 3D | Unity WebGL build of the tour, scan upload (RoomPlan/Polycam), 360° room photos | The web tour engine for scanned homes |
| 3. Live guided visits | LiveKit voice inside the tour, presence synced through Realtime, agent calendar | The simulated agent |
| 4. Mobile apps | iOS and Android apps with the Unity tour embedded | Web-only access |
| 5. Trust and operations | Admin dashboard, verification workflow, reports review, analytics | Manual checks |

### Open questions

- Will agents pay per listing, per month, or per completed virtual visit?
- Who scans homes at first: agents themselves, or an Atrium scanning team?
- Arabic and French interface at launch, or English first?
