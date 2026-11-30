# Atrium — Unity 3D tour plan (for the backend phase)

The web app has three tour modes today:
- **360° Photos:** real equirectangular photographs, room to room.
- **3D Walk:** a Three.js model built in the browser.
- **Dollhouse:** an overview of that model from above.

Unity makes sense later, for **photoreal, developer-built showcase homes** (new developments, off-plan projects) where an agency pays for a modelled tour. This document explains how to add it without breaking the current tours.

## When Unity is the right tool
| Need | Best tool |
|---|---|
| Real existing apartment, fast to publish | **360° photos** (any 360 camera, e.g. Insta360 / Ricoh Theta) — already supported |
| Accurate scan of an existing home | Matterport / Polycam / **Gaussian splats** (glTF/.ply) loaded in Three.js |
| Off-plan project, marketing-grade photoreal, furniture swaps, day/night | **Unity (URP) WebGL** or Unreal Pixel Streaming |

## Architecture
1. **Unity project (URP)** per development, or one shared "tour player" project that loads each home as an **Addressables** bundle from a CDN, so you don't make one 40 MB build per home.
2. **WebGL build** with Brotli compression, hosted on a CDN (Cloudflare R2/S3). Target under 25 MB for the first load, then stream room bundles.
3. **Embedding:** the Atrium tour screen gets a 4th mode, "Showcase (Unity)", rendered in an `<iframe>` or through `createUnityInstance()` in the tour stage.
4. **Bridge (JS ⇄ Unity)** keeps the existing tour UI (room bar, floor plan, help, fullscreen):
   - Web → Unity: `unityInstance.SendMessage('TourController', 'GoToRoom', 'kitchen')`
   - Unity → Web: a `.jslib` plugin calls `window.AtriumTour.onRoom('kitchen')`, `onPose(x, z, yaw)`, `onReady()`
   - These match the callbacks `createViewer()` already uses, so `TourView` needs no rewrite.
5. **Mobile:** detect low memory or iOS Safari and fall back automatically to 360° Photos (WebGL2 + 1 GB+ RAM needed for URP WebGL).

## Backend data model (suggested)
```
tour { id, listing_id, kind: 'pano' | 'model' | 'unity' | 'splat', status, created_at }
tour_room { id, tour_id, room_key, name, pano_url, width_m, depth_m, floor_plan_rect }
tour_link { from_room, to_room, yaw, pitch }   // hotspot placement per pano
unity_build { tour_id, loader_url, data_url, framework_url, wasm_url, addressables_catalog_url }
```

## Effort estimate
- Tour player Unity project + bridge: about 2–3 weeks for one Unity developer
- Each modelled home: 2–5 days of 3D work, depending on detail
- 360° photo tours (recommended for most listings): about 1 hour per home with a consumer 360 camera, no developer time

## Note on the current 3D Walk
The 3D Walk/Dollhouse model is procedurally generated from two standard floor plans and is labelled "Simulated model" in the UI. For real listings, replace it with 360° photos, scans or Unity builds as above.
