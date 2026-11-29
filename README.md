# Atrium — Homes & 3D Walkthroughs (frontend prototype v2)

Property discovery for Lebanon: **Explore. Verify. Compare. Walk through.**
All listings, advertisers, metrics, verifications and tours are simulated sample data.

## v3 (current)
- Warm Mediterranean redesign, real Unsplash photos (81 verified), Google & Apple sign-in buttons (backend TODO marked in `js/app-core.js`).
- Tours: 360° Photos (CC0 Poly Haven panoramas) · 3D Walk (improved lighting) · Dollhouse. See `UNITY_PLAN.md`.
- Put it online: drag this folder onto https://app.netlify.com/drop, or run `npx vercel` inside it (uses `vercel.json`).

## Run
Open `index.html` through any static server (for example `python3 -m http.server`) and visit `http://localhost:8000`.
An internet connection is needed for React, htm, Three.js and the Geist font, which load from CDNs. There's no backend and no API keys.

Create an account on the sign-in screen. Accounts and all activity are stored in this browser's localStorage.

## Files
| File | Contents |
|---|---|
| `index.html` | Styles (design tokens, light/dark) and script order |
| `js/data.js` | 30 sample listings, region → district → city → neighbourhood, agents, owners, verification & history |
| `js/art.js` | Procedural exterior imagery (now including commercial buildings) |
| `js/tour3d.js` | Original Three.js interior builder and walk engine (preserved), plus loading/ready, adaptive quality, room hot-keys and reset view |
| `js/app-core.js` | Listing intelligence (freshness, verification, quality score, duplicates, price context), filters, shared components, auth, nav, home, search, map |
| `js/app-views.js` | Details & transparency, contact / WhatsApp sim / visits / report / share, 3D tour UI, messages, trust page |
| `js/app-features.js` | Saved, collections & collaboration, compare, notifications, visits, profile, listing wizard, my listings |
| `js/app-main.js` | App root: per-account state, simulated replies/collaboration/notifications, routing, boot |

## What's new in v2
- Real-feeling auth: sign up, sign in, remember me, show password, strength meter, forgot → reset password. Demo login, guest mode and printed credentials removed. Passwords are hashed before storage, but this is still a simulation.
- Transparency: status (available / under offer / rented / sold), four explained verification checks, freshness and expiry, owner vs agent, history timeline, quality score, duplicate detection, report listing, price per m² vs area.
- Search: 25+ working filters, 7 sort orders, map with clustering and a results strip, saved searches with alerts.
- Compare up to 4 homes with best-value highlighting and a differences-only view.
- Collections with members, votes, comments, statuses and share/invite (simulated).
- Visits: request → confirm (simulated) → history, cancel, reschedule, .ics calendar download.
- Notifications, profile photo, language, privacy and notification settings.
- Seven-step listing wizard with validation, photo upload, live quality score, preview, draft; plus listing management (status, confirm availability, renew, edit, delete).
- Tour: loading and fallback states, help panel, room progress, room measurements, floor-plan rooms you've seen, keys 1–9, F for full screen, lighter rendering on phones.

See `AUDIT.md` for the audit and design decisions.
