![PotatoWorld — a sunset study and a potato on the school track](docs/cover.jpg)

# PotatoWorld · 土豆世界

**English** · [简体中文](README.zh-CN.md) · [Architecture](docs/architecture.md) · [Asset review](ASSET-REVIEW.md)

Pull a manga volume off the shelf. The tiny school next to the books is a portal. Click it and the potato you dressed in the mirror can fly over a full-size campus.

PotatoWorld is a personal 3D portfolio with two playable spaces, built with **Blender, Three.js r188, WebGL2 and cannon-es**. The interface is in Chinese. This guide includes the labels you'll need.

## Run locally

Use Node.js 24, npm and a desktop browser with WebGL2. Chrome with hardware acceleration is the tested setup. From the repository root, run

```sh
npm ci
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4173/) and click **进入书房** (Enter study). Keep the terminal open. Opening the HTML file directly skips the server that delivers the 3D assets.

## From the shelf to the sky

| The window study | After dark |
| --- | --- |
| [![The desk in warm sunset light](docs/screenshots/study.jpg)](docs/screenshots/study.jpg) | [![The same study at night](docs/screenshots/night.jpg)](docs/screenshots/night.jpg) |

Press **Tab** to change the time of day or turn on rain. Choose **自由探索** to fly around the furniture, or use the shortcuts below.

| Find the school | Dress for the trip |
| --- | --- |
| [![The school model on the right shelf](docs/screenshots/shelf.jpg)](docs/screenshots/shelf.jpg) | [![The mirror and potato wardrobe](docs/screenshots/wardrobe.jpg)](docs/screenshots/wardrobe.jpg) |

1. **床头书架 · Bookshelf** — Click a spine to pull out a book, then click it again for details. There are 45 books across three shelves.
2. **镜子 · Mirror** — Click a color swatch below the mirror to open the wardrobe. Save an outfit before you leave.
3. **云朵学园 · Campus** — Click the miniature school above the books on the right, or choose the campus from the Tab menu. Click the scene to capture the mouse.

| The virtual laptop | The school track |
| --- | --- |
| [![Book notes on the in-room computer](docs/screenshots/desktop.jpg)](docs/screenshots/desktop.jpg) | [![Potato on the track](docs/screenshots/field.jpg)](docs/screenshots/field.jpg) |

Try a round trip. Take off with **Space**, press **P** to freeze the scene, then **B** to save a photo. Press **P** again, open **Esc → 返回个人房间**, and look in the laptop's album. If you left in exploration mode, click **继续探索** to regain mouse control.

## 薯力全开 · Campus sandbox

| Flying above the campus | Breaking through a building |
| --- | --- |
| [![A cape above the school roofs](docs/screenshots/flight.jpg)](docs/screenshots/flight.jpg) | [![Flying debris after a rocket strike](docs/screenshots/impact.jpg)](docs/screenshots/impact.jpg) |

Visitors can fly and take photos immediately. Destruction powers require a choice in the study.

<details>
<summary>Spoiler · How to unlock the destruction sandbox</summary>

Open **Tab → 甜品** (dessert) and take three bites. In **蚀之刻**, choose **献祭家族，换取力量** and confirm with **确认献祭**. This decision is saved in this browser and cannot be undone in the game. If you decline, click the empty plate to revisit the choice. The powers only apply on campus.

</details>

| Where | Controls |
| --- | --- |
| Both maps | **WASD** move · **Q / E** rise and descend in flight · **V** switch perspective · **Esc** pause or back |
| Study | **Tab** menu · **F** or click to interact while exploring · **R** land · **H** hide interface |
| Campus | **Space** toggle flight · **R** reset campus · mouse wheel to zoom |
| After unlocking | **Shift** boost · **C** dive · **G** roll in flight · **T** change size · **X** reveal structural supports |
| Combat | **1** fists · left click to punch · hold and release right click for a heavy punch · **F** kick · **2** rocket launcher, then left click |
| Photo mode | **P** enter or exit · **WASD / Q / E** move · **J** toggle character · **H** toggle controls · **Enter** export PNG · **B** save to album |

## What stays on your device

Outfits, notes, photos, unlocks, personal bests and imported music belong to the current browser profile and origin. Changing from port 4173 to 5173 opens a separate save. Leaving campus restores the buildings. A photo or a personal best can survive the trip.

## Development and reuse

Use `npm run dev` for development. Run `npm test` after building for a smoke test, or `npm run test:r1` for the full regression suite. See [the technical guide](docs/architecture.md) for the map transition, rendering, physics and test setup.

**Distribution status** — Some embedded artwork, models, video and audio still need permission checks. The screenshots show those assets in use. See the [asset review](ASSET-REVIEW.md) and [third-party notices](public/licenses/NOTICE.txt) before redistributing. No project-wide license has been selected.

## GitHub Pages

[PotatoWorld · 在线体验 / Live demo](https://lihaozhan182617-lab.github.io/PotatoWorld-Public/)

The [workflow](.github/workflows/pages.yml) builds and checks pull requests targeting main. A push to main or a manual run on main deploys only `dist/` after checks pass. The source and assets remain visible in a public repository.

Run `npm ci`, `npm run build` and `npm run check:pages` locally. With desktop Chrome installed, run `npm run test:pages` to test navigation under `/PotatoWorld-Public/`. The final recovery test deliberately interrupts a campus request. Expect Failed to fetch followed by missing map recovery PASS.

Open the deployment URL in Actions, enter the study, press Tab to visit campus, reload and press Esc to return via the menu. To roll back, revert the faulty commit and push the fix to main.

