# How PotatoWorld works

[Project home](../README.md) · [简体中文](architecture.zh-CN.md)

## Page boundaries

The study and the campus own separate WebGL contexts. Following the school link navigates the browser to a second document. There is no server-side game state.

| Page | Start here | Responsibility |
| --- | --- | --- |
| Portfolio | [index.html](../index.html) · [home.js](../src/home.js) | Show work from [portfolio.js](../src/portfolio.js) without loading the room models. |
| Study | [room.html](../room.html) · [main.js](../src/main.js) | Load the book catalog, decompress models, initialize the camera and load decoration after the first draw. |
| Campus | [school/index.html](../public/school/index.html) · [main.js](../public/school/main.js) | Load the campus zones and player, manage flight, simulate impacts and render the HUD. |

[Vite](../vite.config.js) builds the portfolio and study. It copies the campus as static modules. Before a build or dev session, [sync-three.mjs](../tools/sync-three.mjs) compresses the pinned Three.js modules for the campus and copies the Basis decoder. Change the npm version and lock file together. Rebuild before testing either map.

## Follow a round trip

1. [reader.js](../src/books/reader.js) registers a picking volume inside the shelf model. This keeps the gaps between miniature windows clickable. The menu and model call the same entry handler.
2. [maps.js](../src/maps.js) saves the view, camera transform, walking state and lighting under `room33-return-v1` in session storage. It checks the campus entry page before replacing the study document. Failed checks leave the visitor in the room.
3. [link.js](../public/school/link.js) reads the outfit, color and unlock state on the same origin. Only `room33-eclipse-v1` set to `divine` enables destructive controls. This is a local gameplay choice.
4. Returning through `room.html?return=school` consumes the snapshot once. [walk.js](../src/walk.js) restores position and perspective. The player clicks to capture the mouse again. A missing snapshot opens the default view.

## Rendering and simulation

**Study.** [renderBudget.js](../src/renderBudget.js) batches compatible meshes and changes detail by distance. The draw loop can sleep when idle. [roomLighting.js](../src/roomLighting.js) handles time of day, lamps and ambient occlusion. [mirror.js](../src/mirror.js) sets the reflected camera to layers 0 and 1, keeping the first-person hands on layer 2 out of the reflection.

**Campus.** [assets.js](../public/school/assets.js) loads the zone files listed in `campus.json`. [structure.js](../public/school/structure.js) builds structural elements, [bearing.js](../public/school/bearing.js) sets gameplay strengths, and [break.js](../public/school/break.js) schedules damage and secondary impacts. [mass.js](../public/school/mass.js) manages cannon-es bodies. The update loop uses 1/120-second steps and caps the accumulated time at eight steps per frame. These are gameplay approximations, not structural engineering calculations.

**Photography.** [play.js](../public/school/play.js) freezes simulation and moves a separate camera. PNG export uses the rendered canvas. The shared album stores JPEG copies with a maximum long edge of 800 pixels and a limit of 18 photos. If storage is full, export a PNG instead.

## Storage and tests

[The album](../src/album.js) uses `room33-selfies-v1`. Campus bests use `spud-personal-best-v1`. Outfits use `room33-look-v1` and `room33-potato-color`. [Music](../src/music.js) uses the `night-study-music` IndexedDB database. Use the same browser profile, host and port when checking persistence.

Run from the project root with Node 24 and desktop Chrome installed.

```sh
npm ci
npm run build
npm test
node tools/test-release.mjs baseline maps school-bench
```

- `npm run dev` starts development on 5173. `npm run preview` serves the built site on 4173. The optional Windows launcher uses 4208.
- `npm run test:r1` runs the longer suite. Playwright uses isolated browser contexts. The test runner normally serves `dist` on 4221. The book test uses 4197.
- The maps test deliberately blocks `campus.json` at the end. Check for the recovery message and exit code 0. Other network failures need investigation. Test artifacts stay in `qa/`.
- [Asset review](../ASSET-REVIEW.md) documents the external inputs needed only for optional asset processing. Regular builds use the included runtime models.
