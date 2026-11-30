# Atrium tour — Unity 6 (C#)

The game-engine version of the Atrium 3D walkthrough. The web app talks to it only through the
tour protocol (`packages/tour-protocol`), so swapping the web engine for this build changes no screen.

## What is here

| Path | What it does |
| --- | --- |
| `Assets/Scripts/Protocol/TourMessages.cs` | C# copy of the protocol: message classes, validation, plan ↔ Unity coordinates |
| `Assets/Scripts/Bridge/TourBridge.cs` + `Assets/Plugins/WebGL/TourBridge.jslib` | Receives messages from the page (`SendMessage`) and emits replies to `window.__atriumTour` |
| `Assets/Scripts/TourController.cs` | Game loop glue: loads the house, drives player, cameras and presence, reports room and pose |
| `Assets/Scripts/House/*` | House description (same JSON as the web engine) and a builder for floors, walls, door openings and colliders |
| `Assets/Scripts/Player/PlayerController.cs` | First-person visitor: 1.6 m eye height, collision, walk-to-room through doorways |
| `Assets/Scripts/Presence/PresenceManager.cs` | Agent and family avatars in a live guided visit, with a pointer ring |
| `Assets/Scripts/CameraRig/DollhouseCamera.cs` | Whole-home view from above |
| `Assets/StreamingAssets/houses/*.json` | House descriptions exported from the web engine (apartment, villa) |
| `Assets/Tests/EditMode/*` | Protocol, coordinates, routing and wall/door tests (Unity Test Framework) |

## Status

The scripts are written and syntax-checked but have **not yet been compiled or run in the Unity
Editor** (no Unity licence in CI yet). Expect a short first pass in the Editor to wire the scene.

## First run

1. Install Unity 6 LTS (6000.0.x) with **WebGL Build Support**.
2. Open this folder in Unity Hub. Packages from `Packages/manifest.json` install automatically.
3. Create a scene `Tour`:
   - `TourBridge` GameObject with `TourBridge` (the name matters: the page sends to "TourBridge").
   - `Tour` GameObject with `TourController`, `HouseBuilder` (assign floor, wall and outdoor materials) and `PresenceManager` (avatar and pointer prefabs).
   - `Player`: `CharacterController` + `PlayerController`, with the main camera as a child.
   - `Dollhouse` camera with `DollhouseCamera`, disabled at start.
4. Window → General → Test Runner → EditMode → Run All.
5. Build: File → Build Profiles → Web. Set the product name to `tour` and the compression to Brotli. Build to `Build/`.

## Use it in the web app

Upload the build (`Build/tour.loader.js`, `.data`, `.framework.js`, `.wasm`) somewhere public, for
example Supabase Storage or `apps/web/public/unity/`, then set:

```
NEXT_PUBLIC_UNITY_BUILD_URL=https://<host>/unity
```

The app then uses `UnityTourEngine` instead of the web engine (`apps/web/src/engine/index.ts`).

## Real homes (phase 2)

Scanned homes (Apple RoomPlan or Polycam, exported as glTF) load at runtime with glTFast; the
house description still provides rooms, doors and colliders. See `docs/ARCHITECTURE.md`, section 4.
