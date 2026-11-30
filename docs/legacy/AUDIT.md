# Atrium — Audit & Upgrade Notes

## 1. What was there (v1)

| File | Role | State |
|---|---|---|
| `index.html` | All CSS (design tokens, light/dark via `light-dark()`), CDN scripts (React 18 UMD, htm, Three r128) | Good base: consistent tokens, 8/12px radii, Geist, cobalt accent |
| `js/data.js` | 20 listings, 5 agents, places (region → city → hood), palettes | No districts, no status/verification/freshness, no owner listings, no commercial |
| `js/art.js` | Procedural SVG "photography" per listing (apartment, penthouse, house, villa, land) | Works offline; no commercial art |
| `js/tour3d.js` | Custom Three.js interior builder (2 floor plans, doors, windows, furniture), walk-between-rooms engine with BFS path through doorways, hotspots, floor-plan pose, still renderer for the gallery | The strongest part of the project. Missing: loading state, help, room progress, measurements, mobile performance tuning, pausing when hidden |
| `js/app-core.js` | Store, formatting, filters, icons, shared components, auth, nav, search box, simulated SVG map, Explore, filter panel, Search | Filters work and combine correctly; limited filter set |
| `js/app-views.js` | Gallery/lightbox, contact, schedule, details, tour UI, saved, messages, profile, App root + routing | Working; App root and boot lived at the bottom |

Routing: hash-based (`#search`, `#listing-p01`, `#tour-p01`). State: React context + `localStorage` (`atrium.*` keys), every access guarded.

## 2. Weaknesses found
- **Auth**: demo login button, printed demo credentials, guest mode; passwords stored in plain text; reset flow stopped at "check inbox".
- **Transparency**: no listing status, verification, freshness, expiry, owner vs agent, history, completeness, reporting, duplicates.
- **Search**: no district, amenities (furnished/parking/balcony/garden/pool/sea view/generator), verified, owner/agent, availability, freshness, max size or size sorting.
- **Missing screens**: comparison, collections/collaboration, notifications, listing creation, listing management, appointment history.
- **Profile**: no photo, language, privacy, notification preferences beyond two toggles.
- **Tour**: no loading overlay (blank canvas while building), no instructions panel after the first hint, no room progress, no measurements, full 2048 shadow maps and DPR 2 on phones, keeps rendering in background tabs.
- **Data**: 20 listings (brief asks ≥ 25), no Commercial, Gemmayzeh/Hamra etc. present but no Jbeil/Keserwan district layer.
- **A11y**: map pins and cards OK; menu lacked Escape/outside-click close; some icon-only buttons fine. Contrast OK.

## 3. Decisions
- **No framework migration.** React UMD + htm stays; same file layout plus two new files:
  - `js/app-features.js` — compare, collections & collaboration, notifications, listing wizard, my listings, appointments.
  - `js/app-main.js` — App root (state, actions, routing) + boot (moved out of `app-views.js` so later files load first).
- **Tour engine preserved** — same LAYOUTS, builder, walking & hotspot logic. Additions only: `onReady` loading, help overlay, progress, room measurements, keyboard room jumps, adaptive quality, pause when hidden.
- **User listings** are merged into the shared `PROPS` array at runtime, so search, map, compare and details all work on them with no special cases.
- **All simulated data is labelled** (cards say "Sample listing" in details; agent metrics and verification note "simulated"; tours are labelled "Simulated 3D walkthrough").
- **Passwords** are hashed with SHA-256 before going into localStorage. This is still not secure authentication — it is a frontend simulation.

## 4. Rollback
The untouched original is in `Atrium_BACKUP_original_2026-11-30.zip`.
