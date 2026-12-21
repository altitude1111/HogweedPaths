# Hogweed Paths: prototype website plan

**v1 is finished and merged; the v2 redesign is planned in `PLAN-v2.md` (2026-12-20). This file stays as the record of v1; its sections 13 and 14 still apply.**

Status: draft v1, 2026-12-12; updated 2026-12-14 for the map redesign (humans view and hogweed view). Phase 0, Phase 1, R1, Phase 2, R2, Phase 3, Phase 4 and Phase 6 done (Phase 4 merged 2026-12-13, PR #7; Phase 6 done 2026-12-14 on branch `phase-6-map-views`, not merged yet). Phase 7 built 2026-12-14 on branch `phase-7-hogweed-soil`, stacked on Phase 6, **waiting for your review of the soil screenshots**. Phase 8 (the redesigned home page) built 2026-12-16 on branch `home-redesign`, stacked on Phase 7, from the cached 2026-12-13 file: **rerun `npm run figma:export` once the Figma rate limit clears** (about 2026-12-17 09:15) to pick up the designer's latest signs. **Next: your review of Phases 7 and 8, then Phase 5 (polish, go public).** The hogweed view is specified in section 14. Things in the Figma file that need fixing or working around: section 13.
Figma source: `Hodweed Paths` (file key `gIJqQXiwLHUeCPnY0vCZRn`), Page 1

> **The Figma design is not final.** Frames, map content and text may still change. The plan assumes this: the export runs again with one command, generated files are never edited by hand, and hand-written content is kept apart from anything generated (see section 3, "Design still changing").

---

## 1. Goal and scope

Build a public, desktop-only prototype of the **Hogweed Paths** website from the Figma designs. It is for demonstrations to a small group, not for production use.

**In scope**
- All page designs from Figma as navigable pages, with shared header and footer.
- An interactive **Map of Paths**: pan, zoom, click a patch (circle) to open its details panel.
- Map editing: place new patches, edit patch details, add memories and messages.
- The home page with both sign legends ("hogweed signs" and "humans signs"), from the two home frames (Phase 8).
- Two views of the map, switched from the bar above it: the **humans view** and the **hogweed view** (section 14). The hogweed view covers the whole map, although Figma draws only sector A of it.
- Free hosting at a default URL, deployed automatically from GitHub.

**Out of scope (for now)**
- Mobile and tablet layouts. Desktop only, designed at 1920 px wide; it must still look correct at 1366–1920 px.
- User accounts, real-time collaboration, moderation.
- File uploads (artifact images and recordings). "Add an artifact" stays visual only.
- Working "Search". The redesign (2026-12-13) replaced the "Search" button with the view switch, so there is no search button any more (see stretch goals).
- Any button that has no clear destination stays visual only.

---

## 2. What is in the Figma file

✅ **Settled by R1** (full detail in `docs/research/R1-figma-export.md`). The file has two pages: **Page 1** is the live design; **"arch"** holds the older home variants, slides 1–10, the poster and the loose Atlas text, none of which is used. The node ids live in `scripts/figma-frames.json`. The original link (`node-id=214-15182`) points to a node that doesn't exist.

### Pages (1920 px wide)

| Figma frame | Node id | Size | Becomes | Notes |
|---|---|---|---|---|
| home | `214:14255` | 1920×20616 | `/` Home | Top: 3 large circle motifs, intro text, 6 nav tiles. Then "hogweed signs" / "humans signs", a column of map symbols with captions, an artifacts strip, and a 4×4 grid of map cells at the bottom (looks unfinished). |
| atlas | `124:31067` | 1920×1866 | `/atlas` | 3 large tiles: Mother's Tales, Leaves Stems and Flowers, Book of Circles |
| mother's tales | `132:33650` | 1920×2946 | `/atlas/mothers-tales` | Intro text (H. sosnowskyi), loop illustration, 6 tiles: Geographical Distribution, Morphology, Biology and Ecology, Pathways for Movement, Impacts, Control |
| map | `59:5778` | 1920×1503 | `/map` (patch selected) | Side panel, one tall scrolling column: patch details, participants, artifacts, memories, messages. (The separate "panel scrolled" frame `121:24389` is gone.) |
| add a patch | `120:21220` | 1920×1504 | `/map` in "add patch" mode | Side panel becomes a palette: 3 sizes (1X <10M, 4X <100M, 8X <500M) and 4 colours = 4 patch types |
| artifacts | `132:34713` | 1920×1910 | `/artifacts` | 4×4 grid of tiles "AN 1", "AN 563", … |
| cleaning | `132:34965` | 1920×914 | `/cleaning` | "Page in development" |
| answers | `132:35153` | 1920×914 | `/answers` | "Page in development" |
| zone status | `132:35286` | 1920×914 | `/zone-status` | "Page in development" |

### Other frames

| Figma frame | Node id | Size | Use |
|---|---|---|---|
| the whole map | `96:6965` | 5761×1920 | The map artwork. 6 tiles of 1920×960 (3 columns × 2 rows) = sectors M34 – A…F of "Ruropolis C21, Zone M34". 181 patches (141 active, 40 cleaned). |
| legend | `111:13443` (copy at `214:18474`, ignored) | 927×955 | Symbol legend; also the source for icon SVGs |

### Frames not used (moved to the "arch" page by the designer)

| Figma frame | Node id | Size | Assumption |
|---|---|---|---|
| home | `166:1316` | 1920×3392 | Older home variant (hogweed umbel illustration). Ignored. |
| home | `212:4468` | 1920×4660 | Older home variant (circle grid). Ignored. |
| 1 … 10 | `8:2`, `10:2`, `22:49`, … | 1920×1080 each | Content looks like presentation slides ("Hogweed Paths", "Project Overview"). Ignored unless you say otherwise. |
| A4 - 92 | `165:920` | 4887×6915 | Poster. Ignored. |
| Loose text blocks | e.g. "[2] Morphology.", "[3] Biology and Ecology." | — | Possible content for the Atlas sub-pages. Used as placeholder text if useful. |

### Map redesign (Figma changed 2026-12-13; read 2026-12-14)

Read through the REST API (file version `2432588397152510067`, last modified 2026-12-13T23:18:27Z). The designer was still restructuring the map frames while this was written (sector A changed structure twice in one day), so **Phase 6 starts by fetching the file again** and checking these ids. **Phase 6 re-exported everything on 2026-12-14** from the 2026-12-13T23:25:52Z file; the ids below were all still valid.

| Figma frame | Node id | Size | Becomes | Notes |
|---|---|---|---|---|
| map | `214:20988` | 1920×1988 | `/map`, humans view, nothing selected | Map full width, no panel. |
| map | `59:5778` | 1920×1988 | `/map?patch=P5`, humans view | As before, plus the new bar and strip. |
| add a patch | `120:21220` | 1920×1988 | `/map`, add patch mode | As before, plus the new bar and strip. |
| map | `214:29647` | 1920×1977 | `/map?view=hogweed` | Hogweed view. Its viewport (`focus` `214:29667`) shows sector A only. No "©hogweed paths" in its footer. |
| the whole map | `96:6965` | 5761×1920 | Humans base layer | Sector A is now a **component** `left up` (`294:73105`) at (0, 0). The map page frames show **instances** of it (`294:73106` in `214:20988`, `294:73674` in `59:5778`, `294:74242` in `120:21220`), so the page viewports equal the whole map there. The other tiles are unchanged. |
| the whole map hogweed | `294:63390` | 5761×1920 | Hogweed base layer source | Top level: the 9 humans tiles, copied. Inside, `focus` (`294:75776`) holds another full copy of all tiles, where only `left up` (`294:78312`, 633 children) is drawn in the hogweed style. That tile is **the reference for the hogweed view** (section 14). |
| home | `214:28275` | 1920×13512 | `/`, humans signs open (Phase 8) | Replaces the old home `214:14255`. "Humans signs" open: legend of human signs (Hogweed Patch, Ecology, Human Facilities groups). |
| home | `214:28969` | 1920×11051 (12569 on 2026-12-16) | `/`, hogweed signs open (Phase 8) | Same page with "hogweed signs" open: **the hogweed signs legend** (section 14). |
| Frame 2087333061 | `275:58450` | 2230×2618 | Nothing yet | 16 "net" patterns of patches, one labelled `p5`. **For the artifacts, not the map** (confirmed 2026-12-14). |

**What changed on the map page**
- **Bar above the map:** "Add a patch" stays (left half). The right half was "Search"; it is now the **view switch**, reading "to hogweed view" (`214:24114`) in the humans view and "to humans view" (`229:50614`) in the hogweed view. Same type and cell as "add a patch".
- **Conditions strip, new, under the map:** 4 square cells, 480×480 each, from the map's bottom edge (y 1458) to the footer, across the full width (also under the side panel). Each holds one 320×320 sign, centred (x 80, 560, 1040, 1520; y 1538). The frame grew from 1503 to 1988 px tall, so the page now scrolls below the map.
  - Humans view (`214:20988`): Day of Cycle, a large "8" (`294:62449`); Wind Direction (`294:62443`); Strong Sun (`294:62441`); Pollen Release (`294:62428`).
  - Hogweed view (`214:29647`): Cycle Timeline (`294:62594`); Strong Photosynthesis (`294:62576`); Droughts (`294:62582`); Carbon Dioxide (`294:63298`).
  - The signs carry no captions in the design.
- **Humans sector A** was redrawn slightly. Observation spots ("X") are now groups named `p`, there are new small solid dots, and the place labels (`SPC-A2`, `CLF-A1`, `OAK TREES ALLEY`) now live in the whole map itself, as text on background-coloured frames.
- **Gone from the file:** the old home `214:14255` (and every illustration node the Phase 2 home page was exported from), the legend frame `111:13443` and its copy `214:18474` (source of the 13 icons), and the map design viewports `76:2` (in `59:5778`) and `120:21221` (in `120:21220`), now replaced by the component instances. The `p5` label that pinned patch P5 no longer exists on the map (only in the artifacts frame), and P5's node `96:9645` is gone: the patch is now an 80×80 `hogweed M` at the same place, centre (560, 720), inside the sector A component. Several token sources are gone too (Phase 6 lists them).

### Shared UI seen on every page
- **Header:** huge spaced italic-serif page title; an info strip with "Selected zone: Ruropolis C21, Zone M34" (link to the map; older screenshots say S18, which is wrong), "The memory from Solar Day 21" (link "See the memory"), "Zone growth", and a green counter "887:56 — since the last recorded visit".
- **Nav tiles:** rounded "stadium" shapes with italic serif labels, green 1 px grid lines.
- **Footer:** "©Hogweed Paths · Series of speculative projects about feral species · Design of Social Innovation, Cyprus".
- **Palette (from R1):** background `#BDC2C7`, white line art, accent `#47B274`, accent-dark `#3D9964`, map grid `#DAE0E5`, selected patch `#CACED2`. Generated into `src/styles/tokens.css`.
- **Fonts (from R1):** body **Inter Display** (Inter's display optical size, not plain Inter); headings "Constrictor Var TRIAL" weight 300, uppercase. Page titles are justified to the full width (letter spacing differs per title).

---

## 3. Decisions already made

| Topic | Decision | Why |
|---|---|---|
| **Hosting** | **GitHub Pages** from a **public** repo, deployed by a GitHub Actions workflow on every push to `main`. Default URL `https://<user>.github.io/<repo>/`. | Free, no extra accounts, the code already lives on GitHub. The site is static, so nothing else is needed. Public repo confirmed. |
| **Fonts** | Body: **Inter** (free, open licence), self-hosted as WOFF2. Headings: the design uses **Constrictor TRIAL XWide Light**. **Start with a similar free font** and switch to Constrictor once the licence is settled. All heading styles use one CSS variable, `--font-display`, so the switch means changing one `@font-face` rule and that variable. **Phase 1 picked Roboto Serif Italic** (width 150, weight 150, plus an extra −8° slant); the switch is one block of `--font-display*` variables in `src/styles/theme.css`. The trial file stays out of the repo until then (`.gitignore`). R1 confirmed: the body font in Figma is **Inter Display** (Inter's display optical size; the variable Inter font covers it through its `opsz` axis), and headings are "Constrictor Var TRIAL" weight 300. Sizes and spacing per role are in `src/styles/tokens.css`. | Avoids the licence question for now and makes the later switch trivial. |
| **Clickable patches** | Ring with a dot (hogweed patch) and solid dot (cleaned patch, needs a follow-up). All other symbols are static artwork. | Confirmed. |
| **Patch type** | Each patch has a **type**, shown as its colour: white, beige, mint or lavender. Existing patches are all white. "Add a patch" lets you pick a size and a type. | Confirmed. |
| **Header info strip** | Static text, the same on every page. Links go to the map and to a seeded patch. | Confirmed. |
| **Saving data** | **Per browser (localStorage)**. Patches, memories and messages are seeded from JSON in the repo. Visitors' edits are saved in their own browser. A hidden "Reset demo data" action restores the seed. | You said "whatever's easier". This needs no backend and costs nothing. |
| Upgrade path | All reads and writes go through one small storage module. If shared editing is needed later, swap it for a hosted database (e.g. Supabase free tier) without touching the UI. | Keeps the later option cheap. |
| **Stack** | **Vite + React + TypeScript**. | The map and its side panel are the hardest part and need component state. React is the most common, best-documented option for this. Vite gives a fast dev server and a static build. |
| Routing | React Router with **`HashRouter`** (URLs like `/#/map`). | GitHub Pages has no server-side fallback for single-page apps. Hash URLs always work. |
| State | **Zustand** with its `persist` middleware (localStorage). | Small, a few lines to set up, built-in persistence. |
| Styling | Plain CSS with CSS Modules, plus a `tokens.css` of colours, fonts and spacing taken from Figma. | No framework to learn. The design is custom and not component-library shaped. |
| **Map rendering** | One `<svg>` in a 5761×1920 coordinate system. **Base layer** (grid, zones, forests, rivers, centres, labels) = static SVG exported from Figma. **Patch layer** = React-rendered SVG elements generated from `patches.json`, so they can be clicked, added and edited. | You expected this. The map is small enough that we don't need tiles: render everything and transform it. |
| Pan / zoom | **d3-zoom** on the SVG: drag to pan, wheel and +/- buttons to zoom, limits that stop the map leaving the viewport. Named zoom steps (e.g. 1X = furthest out, 2X = design view, 4X = close-up) shown in the info box at the bottom left. | Proven library. It handles wheel, drag, extents and animated "fly to patch". |
| Getting the design assets | A **Figma REST API export script** using a personal access token. The script runs rarely and its output (SVG, JSON, tokens) is **committed to the repo**. | The Figma MCP Starter-plan limit was hit while reviewing this file. Committing the exports means later sessions don't need Figma at all. |
| Devices | Desktop only. Layout built for 1920, scaled or fluid down to about 1366. | Your answer. |
| Visibility | `<meta name="robots" content="noindex">` and no analytics. | Public, but only for a small audience. |
| Tests | Unit tests (Vitest) for the store and the patch-data logic only. Plus a manual demo checklist (section 8). | It's a prototype, so keep testing light. |
| **Design still changing** | (1) `npm run figma:export` re-exports everything in one command and prints a diff summary (frames added, removed or changed; patch count). (2) Exported files (`base.svg`, `patches.geometry.json`, `tokens.css`, icons) are generated, never edited by hand. (3) Hand-written patch content lives in a separate `patches.content.json` keyed by patch id and is merged at build time, so a re-export doesn't wipe it. (4) Frames are looked up by **node id** in `scripts/figma-frames.json` (one list to update if frames get replaced). (5) Text that will change goes in `src/content/*.ts`, not inside components. | A re-export should take minutes, not a rewrite. |

---

## 4. Open questions for you

Answered so far: fonts, public repo, clickable patches, patch types, header strip (see section 3).

1. ~~Frame list~~: settled by R1 (the designer moved the unused frames to an "arch" page).
4. ~~"Ruropolis S18" vs "C21"~~: **C21 is correct** (answered 2026-12-12). The designer will fix the page headers in Figma; until then, write "Ruropolis C21, Zone M34" in the header text even though the screenshots show S18.
5. **Coloured patches (not blocking):** the add-patch palette defines 4 patch colours, but no coloured patch is drawn on the map yet. **Phase 4 default:** ring and dot in the patch colour (`--patch-color`). The colours are very pale, so beige, mint and lavender patches look almost white on the map, as the palette swatches do. Changing the look is CSS only (`.ring` / `.dot` in `src/map/MapView.module.css`).
2. **Constrictor licence (not blocking):** the site starts with a similar free heading font. Whenever the licence is settled (a web licence, or a trial licence that allows public web use), switching takes one small change. Until then the trial file is gitignored.
3. **Home page symbol column**: are the large symbols on the 11k home page a static illustration, or should they animate on scroll? Default: static.
6. ~~Hogweed view~~: answered 2026-12-14; the rules are in section 14. Grey soil dots are **Weak Soil** (the Figma label will be fixed); water collection is **an obstruction**; agricultural areas become **nutrient-rich soil**; **dry soil** is scattered at random; frame `275:58450` is for the artifacts, not the map.
7. ~~Redesigned home page~~: built in Phase 8 (2026-12-16).
8. **Home page, the two frames disagree (not blocking):** (a) the circles under the header: the hogweed signs frame has 3 inside the margins (ring in a ring, patch, biodiversity recovery), the humans signs frame 4 that run off both edges. **Default:** the 3 of the hogweed signs frame. (b) The large intro text: dark green `#3D9964` in the humans signs frame, accent green `#47B274` in the hogweed signs frame. **Default:** dark green, as before (the `accent-dark` token reads it from the humans frame). (c) Which legend is open when the page loads. **Default:** humans signs.
9. **Home artifacts grid (not blocking):** only cell 6 shows a pattern (a net, with a small "6" under it); the other 15 show "A.NO n". Is cell 6 a hover state (every cell would reveal its pattern on hover), or is it the only artifact so far? **Default:** as drawn.

---

## 5. Research spikes (separate sessions)

Each spike produces a short write-up in `docs/research/` and, where relevant, committed files.

### R1. Figma export and map structure (do first, needs the token)
- Check the current Figma REST API rate limits for your plan and seat, and plan a small number of calls.
- Get the page tree (`GET /v1/files/:key?depth=2`) and settle the frame list in section 2.
- Get the node JSON for the map, the legend and all page frames (`GET /v1/files/:key/nodes?ids=…`). Store it under `design/figma/`.
- Classify map layers: which nodes are patches (by name, e.g. `hogweed S`, `hogweed M`, ellipse groups), which are labels, and which are the repeated "Ruropolis C21, Zone M34 / Zoom 2X" info boxes baked into each tile. Those boxes should become UI, not artwork.
- Export the map as SVG with `svg_include_node_id=true`. Strip the patch nodes and info boxes in a post-process step → `public/map/base.svg`. Turn the stripped patches into `src/data/patches.geometry.json` (id, x, y, size class, kind, label).
- Give patches **stable ids** that survive a re-export (prefer the Figma node id or the layer name over list position). Otherwise `patches.content.json` loses its links whenever the map is edited. If Figma layers can't provide this, propose a naming rule for you to apply in Figma (e.g. name patch layers `P5`).
- Export the legend symbols and decorative illustrations (umbels, loops, zig-zags, stadium tiles) as SVG icons.
- Pull colours, font names and text styles into `src/styles/tokens.css`.
- **Done when:** `npm run figma:export` runs again without errors and prints a change summary, and its outputs are committed and reviewed against the screenshots.
- ✅ **Done 2026-12-12.** Write-up: `docs/research/R1-figma-export.md`. Notes:
  - Tier 1 limits depend on the token owner's seat: 10/min (Dev/Full, Starter) or up to 20/month (View/Collab). The export uses at most 3 calls per run and caches renders per file revision; `--offline` regenerates with no calls.
  - Patches are classified by shape, not layer name ("hogweed S" is also used for non-patch symbols). Ids are `P<n>`, kept per Figma node id across re-exports; **P5 = node `96:9645`** (pinned from the "p5" label in the design). A designer can fix an id by naming the layer `P12`.
  - Extra output not in the original list: place labels from the map page design (`labels` in `patches.geometry.json`), page screenshots in `design/figma/screens/`, and inventories of all text styles and colours.
  - Scripts run with Node's built-in TypeScript support (`node scripts/figma-export.ts`), type-checked through `tsconfig.node.json`. New dev dependencies: `@xmldom/xmldom`, `svgo`.

### R2. Map performance check (short)
- Test `base.svg` rendered as an `<image>` (fast, not interactive) against inline SVG, with d3-zoom, about 200 patches and the 1920 layout.
- Check that panning and zooming stay smooth in Chrome, Firefox and Safari. If not, the fallback is a pre-rendered PNG at 2× for the base layer.
- **Done when:** a recommendation exists, plus a throwaway demo page.
- Done at the start of the Phase 3 session, not as a separate session (see section 11).
- ✅ **Done 2026-12-12.** Write-up: `docs/research/R2-map-performance.md`; demo: `docs/research/r2-demo/` (dev server only). Notes:
  - **Use `<image href="map/base.svg">` inside the one map `<svg>`**, with the patch layer next to it in a `<g>` that d3-zoom transforms. The map is small (44 KB, about 450 elements), and every approach was smooth. `<image>` beat inline SVG in every browser, keeps one coordinate system, and stays sharp at 8X.
  - **No PNG fallback.** It was no faster, loaded slowly and was blurry past 4X.
  - **Phase 3 rule:** set the zoom transform on the `<g>` through a ref in the d3-zoom handler, never through React state, so the patches don't re-render every frame.
  - If a demo machine stutters: an HTML wrapper with a CSS transform and `will-change` during gestures (demo mode `css-layer`) was the fastest everywhere; it is a change inside the map component only.
  - Edge costs more per frame than Chrome for vector content, but was still smooth at the display rate. Safari on a Mac is untested (WebKit on Windows was fine). Chrome and Edge block remote debugging on this machine (admin policy), so the benchmark page runs itself and posts its results to a local collector.
  - Dependencies added for Phase 3: `d3-zoom`, `d3-selection`, `d3-transition`, `d3-interpolate`.

Fonts no longer need research: you named them. R1 only confirms which text uses which font.

---

## 6. Build phases

Each phase is one working session or a few. Each ends with a deploy you can open. **Cut lines** mark what to drop if time is short.

### Phase 0. Repo, local dev and pipeline
- GitHub repo: **https://github.com/altitude1111/HogweedPaths**. It stays **private** until the first version is ready, then it is made public and GitHub Pages is switched on. Future site URL: `https://altitude1111.github.io/HogweedPaths/`.
- Local repo root: `C:\Work\Hogweed`. It already contains `PLAN.md`, `fonts/`, `.gitignore`, `.env.example` and `.env.local` (the token, gitignored). Run `git init`, add the remote, and use `main` as the default branch.
- Machine prerequisites: Node.js LTS (required) and GitHub CLI `gh` (optional). See section 12.
- Scaffold Vite + React + TS, ESLint, Prettier, Vitest. Keep the existing `.gitignore` entries. Before the first commit, run `git status` to confirm that `.env.local` and the trial font are not staged.
- Local testing, the main way to test until the repo goes public:
  - `npm run dev` runs the dev server at `http://localhost:5173/HogweedPaths/` with live reload.
  - `npm run build` then `npm run preview` serves the exact production build locally, as GitHub Pages will.
- Set Vite `base` to `/HogweedPaths/` so local preview and Pages use the same paths.
- Add the GitHub Actions workflow now (build → `actions/upload-pages-artifact` → `actions/deploy-pages`), but trigger it only manually (`workflow_dispatch`) until the repo is public. Pages on a free account doesn't work for private repos. A separate CI job (lint + test + build on every push) runs from day one.
- **Never commit the token.** Token scope: read-only file content.
- **Done when:** `npm run dev` shows a "Hello" page locally, and CI passes on GitHub. The Pages deploy is switched on in Phase 5.
- ✅ **Done 2026-12-12.** Notes:
  - Linting uses **oxlint** (the current Vite template default) instead of ESLint. Same role, no config to maintain. Prettier and Vitest as planned.
  - Scripts: `dev`, `build`, `preview`, `lint`, `format`, `format:check`, `test`, `test:watch`. CI (`.github/workflows/ci.yml`) runs lint, format check, tests and build on every push and pull request.
  - `.github/workflows/deploy.yml` is manual-only (`workflow_dispatch`). Phase 5 adds the push trigger.
  - The whole `fonts/` folder is gitignored (raw source fonts, 15 MB). Phase 1 commits WOFF2 files to `public/fonts/` instead.
  - `src/site.test.ts` is a placeholder test so the test job has something to run.
  - The GitHub repo uses **SHA-256** object IDs (GitHub created it that way). Cloning and worktrees work normally. A fresh `git init` must use `--object-format=sha256`, or the push fails with "the receiving end does not support this repository's hash algorithm".
  - `.gitattributes` keeps LF line endings on Windows, so Prettier's check passes locally and in CI.

### Phase 1. Design tokens and layout shell
- Fonts: Inter as self-hosted WOFF2 (from `C:\Work\Hogweed\fonts` or the `@fontsource` package). For headings, compare 3–4 free fonts (Google Fonts, open licences) against the Figma title screenshots and against Constrictor rendered locally from the trial file. Check the very wide letterforms, light weight, caps and digits ("AN 563", "887:56"). Pick the closest. Use it only through `--font-display`, with letter spacing and size set per style, so Constrictor can drop in later.
- `src/styles/theme.css` (written by hand): semantic names such as `--color-bg` and `--color-accent`, with values read from the screenshots for now. Once R1 has merged, these point at the generated `tokens.css`. Keeping the two files apart is what lets Phase 1 run alongside R1.
- Components: `PageHeader` (spaced title + info strip), `Footer`, `NavTile` (stadium shape, hover state), `TileGrid`, `InDevelopment` page template.
- Routes for every page, all reachable from the home tiles.
- **Done when:** every route renders header and footer and navigation works.
- ✅ **Done 2026-12-12** (branch `phase-1-shell`, worked in a separate worktree because R1 ran in the main checkout at the same time). Notes:
  - **Heading font:** compared Roboto Serif, Playfair, Fraunces, Cormorant Garamond and Bodoni Moda against the Figma title and Constrictor rendered locally. Roboto Serif Italic at width 150 (the widest), weight 150, with an extra `skewX(-8deg)` is the closest match for width, weight and slant. Fonts come from `@fontsource-variable/*` (bundled by Vite, self-hosted, open licences), not `public/fonts/`.
  - **Constrictor trial file:** it draws a "TRIAL" mark through `:` and `’`, so "887:56" and "MOTHER’S" would be marked. It can't be used as a stand-in even locally; it needs the licensed file.
  - **Theme** (`src/styles/theme.css`) values were measured from the Figma "atlas" frame: background `#BDC2C7`, accent `#47B274`, Inter 17/22 with −1% tracking, 2 px green grid lines over the stadium outlines, elliptical stadium ends. Large type and page geometry scale with `--u` (1 design px at 1920 wide); body text has fixed sizes. Checked against the Figma frame by overlaying screenshots at 1920; within a few pixels.
  - **Components:** `Page` (header + main + footer, sets the document title), `PageHeader` (`SpreadTitle` + info strip; the title links home), `Footer` (the copyright links home), `NavTile` (link, or visual only without `to`), `TileGrid`, `PageTiles`. Page list, header strip and footer text live in `src/content/`.
  - **Routes** (`src/routes.tsx`, typed so a page without a route fails the build): all 10 pages, plus `/atlas/leaves-stems-and-flowers` and `/atlas/book-of-circles` as "in development" pages. Unknown URLs redirect home. Atlas is finished (it was the reference frame). Home is a shell with 6 tiles in 2 columns. Mother's Tales, Map and Artifacts are "in development" shells in their own files, so Phases 2 and 3 replace them without touching the routes.
  - **Guesses for Phase 2 to check:** page titles other than "Hogweed Atlas", the home tile set and layout, and the "in development" layout (assumed: header + one tile row + footer, which matches the 914 px frame height).
  - The Figma MCP allowed one screenshot (the atlas frame) before hitting the Starter-plan limit again. No REST calls were used, so R1 keeps its quota.

### Phase 2. Static pages
Build the pages you mark as most stable first. Before this phase, ask which frames are still changing.
- **First, two follow-ups from Phase 1 and R1:**
  1. `src/content/header.ts` says "Ruropolis S18, Zone M34". Change it to **"Ruropolis C21, Zone M34"** (decided 2026-12-12; the Figma headers still show S18 until the designer fixes them).
  2. Point the colours in `src/styles/theme.css` at the generated `src/styles/tokens.css` (`--color-bg: var(--figma-color-bg)`, `--color-accent: var(--figma-color-accent)` and so on) and import `tokens.css` before `theme.css`, as Phase 1 planned. Keep the semantic names, so components don't change. Font sizes stay as they are: Phase 1 scales them with `--u`.
- **Home** (11k frame): circle motifs, intro text in the two-column layout, 6 nav tiles, symbol column, bottom pattern. All artwork as exported SVG.
- **Atlas**, **Mother's Tales** (intro text, loop illustration, 6 tiles; tiles go to "in development" pages or simple text pages using the loose Figma text).
- **Artifacts** grid (16 tiles; clicking does nothing or opens "in development").
- **Cleaning**, **Answers**, **Zone status** use the "page in development" template.
- Cut line: the 6 Atlas sub-tiles and 16 artifact tiles are visual only.
- **Done when:** side-by-side comparison with Figma screenshots at 1920 px looks right.
- ✅ **Done 2026-12-12** (branch `phase-2-static-pages`). All pages were confirmed stable before building. Notes:
  - **Follow-ups done:** header says "Ruropolis C21, Zone M34"; `theme.css` colours point at `tokens.css` (imported first in `main.tsx`).
  - **Home:** circle motifs, intro text (two CSS columns: Figma splits the text into two boxes by hand, so the column break differs by a line), 6 nav tiles 3 × 2, the signs switch, the "Artifacts" grid (each cell links to `/artifacts`) and the closing title. The shared footer stays, although the home frame has none.
  - **Signs switch (decided 2026-12-12):** "Hogweed signs" / "Humans signs" are toggle buttons over one symbol column. Every symbol in Figma is a human sign; hogweed signs aren't designed yet, so that group shows "Signs in development". Humans signs is selected on load. The selected style (green outline and label) is **provisional**, in one block of `NavTile.module.css`, until the designer draws one.
  - **Mother's Tales:** header title is "Hogweed Atlas" (as in the frame; the tab title says "Mother's Tales"). Its 6 tiles lead to "in development" pages under `/atlas/mothers-tales/…`. Pages inside the atlas link their header title back to their parent page.
  - **Artifacts:** 4 × 4 tiles, visual only (decided 2026-12-12).
  - **Illustrations** are inlined from `src/assets/svg/illustrations` by `src/assets/illustrations.ts` (ids get a per-file prefix, because SVGO names them all `a`) and sized in design pixels × `--u`. Page text and the symbol/grid lists live in `src/content/home.ts`, `mothersTales.ts`, `artifacts.ts`. A test checks that every illustration the content names exists, so a re-export that renames one fails CI.
  - **Corrections to Phase 1**, found in the side-by-side check: the body font is now Inter at **optical size 32** (= "Inter Display", `@fontsource-variable/inter/opsz.css`); with it the large text wraps line for line like Figma. Info strip back to Figma's values (18/22, no tracking, labels and values weight 600, counter 40 px). Stadium corners are **circular, r 150** (`--tile-radius`), not elliptical. Outlines are 2 px.
  - Figma quirks found while building these pages are listed in section 13.
  - Checked at 1920 and 1366 px in Chrome. The designer's hand line break in the header memory text applies from 1600 px up only.

### Phase 3. Map, view only
- `/map` layout: header, "Add a patch" / "Search" bar, map viewport on the left, side panel on the right, info box at the bottom left (zone, patch, zoom level, compass).
- Base layer + patch layer in one SVG. d3-zoom pan and zoom with limits, zoom buttons, named zoom steps.
- Patch hover and selected states. Clicking a patch opens the side panel (General, Participants, Artifacts, Memories, Messages) with seed data. The URL holds the selection (`/#/map?patch=P5`). The header link "See the memory" opens a seeded patch.
- Seed data: generated placeholders for all patches, plus 3–5 hand-written patches copied from the design (P5 with Tonia, Zoia, Clavdia, Zina).
- **Done when:** you can pan, zoom, click any patch and read its details.
- ✅ **Done 2026-12-12** (branch `phase-3-map`, worktree `C:\Work\Hogweed-map`). Notes:
  - **Code:**
    - `src/map/`: `MapView` (d3-zoom, base `<image>`, transform written to a `<g>` through a ref), `PatchLayer`, `MapLabels`, `InfoBox`, `SidePanel`, `seed.ts` (geometry + content + placeholders), `zoom.ts` (zoom steps and view maths, unit-tested).
    - `src/store/`: Zustand store with `persist` under `hogweed-paths:v1`. All storage goes through `storage.ts`.
    - Page text is in `src/content/map.ts`.
  - **Zoom steps:** 1X = zoomed out as far as the map still fills the viewport (no empty bands above/below or at the sides, whatever the window and map proportions; with the 3:1 map in the 2:1 viewport that is the full height and about two thirds of the width), 2X = design view (one sector across the viewport), 4X, 8X. They scale with the viewport width. Wheel and drag zoom continuously; + / − go to the next step; the info box names the nearest step and the sector under the centre ("Patch M34 – A", as in the design). The map height is 960 design px (`960 * --u`), so 1366 wide shows the same view, scaled.
  - **Selection** is in the URL (`/#/map?patch=P5`). A selected patch that is off screen or under the panel glides into view. Esc, the panel's × and a click on empty map close the panel. While the panel is open, the map can pan 401 px further right, out from under it.
  - **Store version** is a hash of the seed, so a re-export or a content change automatically replaces old browser data (`reset()` exists for Phase 4's "Reset demo data").
  - **Hand-written content:** only P5, copied from the design. The design has no other patch text. More can be added to `src/data/patches.content.json`. All other patches get generated placeholder details (deterministic per id), with "No memories yet." and similar.
  - **Visual only for now:** "Add a patch" and "Search" (bar), and in the panel "Start following", "Add an artifact", "Add a memory", "Add a message". All are `aria-disabled` with a "Not in this prototype yet" tooltip. Phase 4 wires up the add actions.
  - Patch colour comes from `--patch-color` (set per patch kind), so Phase 4's coloured patches need only a CSS decision (open question 5).
  - `tokens.css` is imported by `MapView` for now; the map styles use `--figma-*` values directly. Phase 2 imports it globally, and the import becomes redundant but harmless.
  - The 1 px dark line at the right map edge comes from the Figma frame size (section 13).
  - Checked by screenshot at 1920 against the Figma "map" frame (P5 selected) and with a patch in sector F. Not checked at 1366 or in Firefox yet (Phase 5).

### Phase 4. Map editing
In this order; stop at any cut line:
1. **Place new patch:** "Add a patch" switches the panel to the palette (size + colour). Clicking on the map places a patch (with a ghost preview under the cursor), creates an id and opens it in the panel. Esc cancels. Saved to localStorage.
2. **Edit patch details:** an "Edit" toggle in the panel turns the General fields into inputs (species, estimated age, cover, contamination degree, status). Save or cancel.
3. **Memories and messages:** "Add a memory" / "Add a message" open small inline forms (author name, text). New items appear at once and persist.
4. *Cut line.* Move or delete a patch (drag in edit mode, delete with confirm).
5. *Cut line.* Export / import map data as a JSON file, so a demo state can be passed on or put back.
- "Reset demo data": hidden link in the footer or `?reset=1`.
- **Done when:** the demo checklist (section 8) passes and edits survive a reload.
- ✅ **Done 2026-12-12** (branch `phase-4-map-editing`), including both cut-line items. Notes:
  - **Code:**
    - `src/map/edit.ts`: editing as pure functions (new patch, move, edit, notes, export/import checks), unit-tested in `edit.test.ts`.
    - The store (`src/store/patches.ts`, tested in `patches.test.ts`) has one action per edit.
    - New components: `AddPatchPalette` (palette), `PatchForms` (edit form, memory and message forms), `components/DemoData` (footer controls), `components/ResetFromUrl`.
    - All new text is in `src/content/map.ts`.
  - **Add a patch:** the button toggles the palette (240 px, as in Figma; it scrolls on short screens). Sizes 1X/4X/8X are drawn 40/80/160 map units; the 4 types are the Figma swatches. A ghost of the chosen patch follows the pointer; a click places it, a drag still pans. The new patch gets the next free id (`P182`…), its sector, today's day of the year as the Solar Day ("346th Solar Day of Cicle 13895"), starter details, and opens in the panel. Esc or the button again leaves the mode.
  - **Edit:** "Edit" next to the General label turns the 5 fields into inputs (Save / Cancel; Esc cancels). In edit mode the patch can be **dragged** on the map. The move is saved at once, not by Save. A drag on the patch doesn't pan the map. "Delete this patch" asks inline first.
  - **Memories and messages:** inline forms. A memory has an optional title (default "The Memory from Solar Day N"), a name and text. A message has a name, an optional "To" (shown as `@mention`) and text. The last name used is filled in next time.
  - **Demo data:** "Demo data: Export · Import · Reset" sits in the footer, in the middle. It is **invisible until the footer is hovered** (or tabbed to), so pages still match Figma. Export saves a JSON file; Import checks the file, asks, then replaces the map; Reset asks, then restores the seed. `?reset=1` resets with no question, in the hash (`/#/map?reset=1`) or before it (`/HogweedPaths/?reset=1`).
  - **Provisional styles, not in the design:** the selected size and type in the palette (green, like the signs switch); the pressed "Add a patch" cell uses the lighter fill from the Figma "add a patch" frame; the forms are plain (white underlined fields, green and white text buttons). See section 13.
  - Still visual only: "Search", "Start following", "Add an artifact".
  - Checked by a scripted run in Firefox at 1920×1080 and 1366×768: the whole demo checklist except Safari, plus reload, import/export, both resets and Esc handling. No console errors. Chrome and Edge refuse automation on this machine. They are checked by hand in Phase 5.

### Phase 5. Polish, demo prep and go public
**Runs last, after Phases 6 and 7** (the map redesign came in after Phase 4; the numbers were kept so earlier notes stay valid).
- Cross-browser check (Chrome, Edge, Firefox) at 1366, 1536 and 1920 widths, **both map views**. Safari only if a Mac is available; it isn't available on Windows.
- **Go public:** make the repo public, switch Pages on (Settings → Pages → Source: GitHub Actions), turn on automatic deploys on push to `main`, check the live URL.
- Visual-only buttons look normal but do nothing; give them `aria-disabled` and a subtle "not in prototype" tooltip.
- README: how to run, deploy, re-export from Figma, reset data.
- **Stretch:** Search filters patches by id or label and flies to the match (the design no longer has a Search button, so it needs a place first). A "following" toggle under Participants.
- **Progress 2026-12-16** (branch `phase-5-publish`, stacked on Phase 7):
  - ✅ README.
  - ✅ Visual-only controls: side panel actions already had `aria-disabled` and the tooltip; visual-only nav tiles (Artifacts, "in development") now show it too.
  - ✅ `deploy.yml` runs on push to `main`. Merge only after the repo is public and Pages is on.
  - ✅ Pre-publication check of the whole history: no tokens or `.env.local`, the Constrictor trial font was never committed. Going public will show the merge-commit author email of PRs #1–#9 and the Figma exports in `design/figma/` (node JSON and page screenshots).
  - ✅ Phase 7 reached `main` through PR #10 (PR #9 had merged it into `phase-6-map-views` after that branch had gone into `main`). This branch includes Phase 8 (PR #12), so merge #12 first.
  - ⬜ Cross-browser check at 1366, 1536 and 1920 widths, both map views. ⬜ Go public.

### Phase 6. Map views: humans and hogweed (session H)
Brings the map page up to the 2026-12-13 redesign (section 2, "Map redesign") and adds the view switch. Everything here is settled by the design. The only invented part, the soil on sectors B–F, waits for Phase 7. Branch from `main`.

**0. Fetch Figma again first.** The designer was still editing (section 2). One `GET file` call, then check the ids in section 2 and section 14 before relying on them. Update this plan if they moved.

**1. Export without the render endpoint.** On 2026-12-14 Figma answered render calls (`GET /v1/images`) with **429, Retry-After 292,035 s (about 81 hours)**, plan `starter`, limit type `high` (a Dev/Full seat, so not the monthly View/Collab cap). `GET file` still worked. So the export must **draw the SVGs itself from the file JSON** and stop depending on renders:
- Fetch the file with `geometry=paths` (as the scratch fetch did; about 30–40 MB). Every vector then carries `fillGeometry` and `strokeGeometry` (strokes already outlined as filled paths), so a small writer can emit `<path>` / `<rect>` / `<ellipse>` with the node's transform, fills, opacity and clipping (tiles clip their content). The map uses only simple shapes: rectangles, ellipses, lines, triangles, arrows and hatching.
- **No text in the SVGs:** the base layers are drawn as `<image>`, which can't load web fonts. Map text stays in the React label layer (`MapLabels`), as now.
- Keep `data-node-id`-style ids, or equivalent, so the post-processing that strips patches and info boxes still works.
- Page screenshots (`design/figma/screens/`) are the only render call left. Make them optional: on a 429, print the Retry-After and carry on without them.
- Check the result against the current `public/map/base.svg` for sectors B–F, which haven't changed: they should look the same. Compare screenshots of the map in the browser at 2X.
- Result: one Tier 1 call per export. Update `docs/research/R1-figma-export.md` and the header comment of `scripts/figma-export.ts`.

**2. Point the export at the new frames** (`scripts/figma-frames.json`):
- Pages: `map` (`59:5778`) and `map-add-patch` (`120:21220`) keep their ids (now 1988 tall). Add `214:20988` (humans view, no panel) and `214:29647` (hogweed view). Replace the old home `214:14255` with `214:28275` and `214:28969`, so their node JSON gets committed for the future home phase.
- Map: the whole map `96:6965`; sector A is the component `294:73105`. Remove `designViewports` / `labelViewports` (`76:2`, `120:21221` are gone; the page viewports are now instances of the component). Place labels now come from the whole map itself: the `Frame …` nodes holding a TEXT on a `#C2C7CC` fill.
- Add `hogweedMap: { id: "294:63390" }` (section 14 says how its tiles are used).
- Add the 8 strip signs (section 2) as exported assets, e.g. `strip-day-of-cycle`, `strip-wind-direction`, `strip-strong-sun`, `strip-pollen-release`, `strip-cycle-timeline`, `strip-strong-photosynthesis`, `strip-droughts`, `strip-carbon-dioxide`.
- `ignoredTopLevel`: add the loose texts above the whole map (`294:72405` … `294:72448`, section 13).
- **Gone nodes must not delete committed files.** The 13 icons (legend `111:13443`, unused by the site) can be dropped from the config. The home illustrations (`214:14632` … `214:20220`) are still used by the Phase 2 home page: the export must **keep a committed file whose node no longer exists** and warn, not delete it. `writeFolder` currently removes it. `mothers-tales-loop` (`165:2`) still exists.
- **Token sources that are gone:** colours `map-grid` (`96:9504`), `accent-dark` (`214:14269`), `selected` (`94:4096`); text styles `section-title`, `info-label`, `info-text`, `body`, `symbol-caption` (old home), `map-label` (legend), `map-info` (`96:7051`). Point each at an equivalent node in the current frames: the new home frames, the whole map grid and labels, the "legend A" info box text, P5's selected fill in `59:5778`. Check that `tokens.css` keeps its values (diff it); a changed value is a design change to report, not to hide.

**3. Patch ids must survive the restructure.** P5's node `96:9645` is gone and the `p5` label is no longer on the map, so today's export would renumber patches and cut them off from `patches.content.json` and the header's "See the memory" link (`P5`). Add a matching step after the existing ones: a patch whose node id is new takes the id of the previous export's patch with the **same centre (±4 map units) and size**. P5 must come out as the 80×80 patch at (560, 720) in sector A. Print how many patches kept their id by node, by position, or got a new one. Unit-test the position match. New and removed patches in sector A are fine (the design changed); the store version hash replaces old browser data.

**4. Hogweed base layer, first version** (`public/map/hogweed.svg`, generated; the rules are in section 14):
- **Sector A** comes verbatim from the designer's tile `294:78312` (patches and info box stripped, as for the humans base).
- **Sectors B–F** are generated from the humans tiles by the section 14 symbol rules: patch signs kept, human-only signs removed, facilities turned into obstruction squares, area hatching (biomass, water collection) turned into one outlined obstruction rectangle each, agricultural areas left empty for Phase 7. **No soil yet** (Phase 7).
- Write the rules as pure functions over the node tree (e.g. `scripts/figma/hogweed.ts`), unit-tested per symbol type. The census of symbol types in B–F is in section 14.
- Patches are stripped here too: the React patch layer draws them in both views.

**5. Map page UI:**
- **Bar:** the right cell becomes the view switch ("to hogweed view" / "to humans view", text in `src/content/map.ts`; remove `mapActions.search`). It's a real button with `aria-pressed`, or a link that toggles the param. "Add a patch" works in both views.
- **View in the URL:** `/#/map?view=hogweed`. It combines with `patch=` and survives a reload; the humans view is the default and has no param. Switching keeps the zoom, pan position, selection, open panel and add-patch mode. It only swaps the base `<image>` `href` (preload `hogweed.svg` so the first switch doesn't flash).
- **Hogweed view layers:** place labels hidden; cleaned patches (solid dots) hidden; active patches, the selection and new patches drawn as in the humans view. The panel and editing work as in the humans view (no separate design).
- **Conditions strip** under the map: 4 cells of 480 design px (`480 * --u`), the outlines and the 1 px white line as in Figma, signs inlined from the exported SVGs. The sign set follows the view. Sign names go in `src/content/map.ts`, used as accessible labels (and a `title` tooltip: provisional, not in the design). The map keeps its height of `960 * --u`; the strip sits between the map and the footer.
- Info box, zoom buttons and side panel are unchanged.

**6. Tests and checks:** export unit tests (SVG writer on a few small fixtures, hogweed symbol rules, id match by position). A store or page test that `view` round-trips through the URL. Screenshot comparison at 1920 against `214:20988`, `59:5778`, `120:21220` and `214:29647` (sector A only, since that is all the frame shows), and a check at 1366. Lint, format, tests and build pass.

- **Done when:** both views match their frames at 1920; the switch keeps the map where it was; B–F show the hogweed symbols without soil; P5 still opens with its hand-written content; `npm run figma:export` runs with one API call (plus optional screenshots).
- *Cut line:* the strip tooltips.
- ✅ **Done 2026-12-14** (branch `phase-6-map-views`), tooltips included. Notes:
  - **Fetch (step 0):** file last modified 2026-12-13T23:25:52Z. Every id in sections 2 and 14 was still there. The old token sources (`96:9504`, `214:14269`, `94:4096`, `96:7051` and the old home and legend text nodes) were gone, as expected.
  - **Export:** one Tier 1 call (`GET file?geometry=paths`, about 29 MB), checked with a live run. `scripts/figma/draw.ts` draws every SVG from the file JSON (details in `docs/research/R1-figma-export.md`). New flag `--no-screens`; `--force` is gone (nothing is rendered any more). Screenshots stay optional and weren't refreshed (the committed ones are from 2026-12-12). The node JSON grew from 3.8 to 6.1 MB (two home frames and the hogweed map, whose `focus` frame repeats every tile).
  - **Labels:** read from the whole map, with their frame as the box (`MapLabels` no longer pads them). There are 22 now, in sectors A and B (`RF-B…` labels are new in B). The map page frames still show older texts in places (`CLF-A2` where the whole map says `RF-A3`); the whole map wins.
  - **Sectors are named by position** (A B C top, D E F bottom), not from the info boxes: several tiles' boxes now say "Patch M34 – A".
  - **Patch ids:** 146 kept by node id, 25 by position, 5 new. P5 is node `294:72610`, the 80 px patch at (560, 720), and still opens with its hand-written content (the only patch that has any). Versus the 2026-12-12 export: P1, P3, P6, P9, P24, P28, P29, P30 (cleaned dots in A), P34 (B) and P119 (E) are gone; P182–P186 are new cleaned dots in A and D; P37 moved 80 px right. 176 patches: 139 active, 37 cleaned.
  - **Hogweed layer:** sector A is the designer's tile `294:78312`, drawn verbatim. It includes 8 "dry soil" frames and lacks P7 (the patch at (1060, 260)), which the designer deleted there. The React layer still draws P7 in the hogweed view. B–F are generated (`scripts/figma/hogweed.ts`; the census is in section 14).
  - **Tokens:** re-pointed to nodes in the current frames. Value changes reported by the diff, all design changes: background `#bdc2c7` → `#c2c7cc`, `symbol-caption` 24 → 18 px, `map-info` 14 → 12 px.
  - **Icons:** `src/assets/svg/icons/` (13 legend symbols, unused by the site) is deleted. The 34 home illustrations whose nodes are gone keep their committed files; the export warns about them in one line.
  - **UI:** `src/map/view.ts` reads and writes `view` and `patch` in the URL (unit-tested). Both base images sit in the map SVG and the inactive one is hidden, so the first switch doesn't flash. The switch button has no `aria-pressed`: its text names the view it leads to, so a pressed state would read wrong. `ConditionsStrip` holds the 4 signs with accessible names and `title` tooltips.
  - **Map height:** the action bar and map still fill the screen less a footer-high band, as since PR #6. At 1920 × 1080 that gives the design's 960 px map, and the top of the strip shows below it.
  - **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1366 × 768. Both views match `214:20988`, `59:5778` and `214:29647`, except where the frames are older than the whole map (the labels above). Switching keeps the zoom, pan, selection, panel and add-patch mode, and a reload keeps the view. The hogweed view has no labels and no cleaned dots. The Figma renders used for the comparison are from 2026-12-13 23:12, before the designer's last edits (dry soil frames, removed grey dots), so the file JSON was the reference there.
  - **Not changed (the plan says unchanged):** the map frames now draw the zoom buttons as two 80 px cells beside the info box; the site keeps its 40 px stacked buttons from Phase 3. The "super patch" sign (filled circle with a dot) is classified as an active patch and drawn as a plain ring. Both are in section 13.

### Phase 7. Hogweed soil and the rest of the hogweed map (session I)
Generates the soil for sectors B–F so the whole hogweed map reads like the designer's sector A. **This is invented, not designed**, so the session ends with a visual review by you before merging. Branch from `main` after Phase 6 is merged. The rules are in section 14 ("Soil").

1. **Soil generator** in the export (`scripts/figma/soil.ts`, pure, unit-tested). It works on the 40-unit lattice per sector:
   - Free cells: not under a symbol, not inside an obstruction area, not under the info box.
   - About a third of the free cells left blank, in irregular runs.
   - Weak / fair / nutrient-rich dots in about the sector A proportions; fair and nutrient-rich come in small rectangular clusters.
   - Agricultural areas filled with nutrient-rich dots.
   - Dry soil cells scattered at random in short runs.
   - Every random choice comes from a **seeded generator keyed by sector and cell**, so the output is stable between exports and changes only where the humans map changes.
2. **Tune against sector A:** run the generator on the humans sector A and compare it with the designer's tile `294:78312`. Check the counts per dot type, the cluster sizes, the blank share and where clusters sit relative to patches and obstructions. Then look at both side by side. This run is for tuning only: the site always uses the designer's sector A.
3. **Seams:** the lattice and clusters run continuously across sector borders, including the borders with the designer's sector A.
4. **Designer sectors win:** if a tile in `294:63390` (or its `focus` copy) is drawn in the hogweed style (it has soil dot ellipses), the export uses it verbatim in place of the generated one, so the designer can take over sector by sector with no code change. Print which sectors were drawn and which generated.
5. **Review:** screenshots of the whole hogweed map at 1X and of each sector B–F at 2X, next to the humans view of the same sector. Show them to you; adjust; merge only after your OK.

- **Done when:** you approve the screenshots; a re-export reproduces the same `hogweed.svg` byte for byte; the tests pass.
- *Cut line:* the seams (a visible change of texture at sector borders is acceptable for a demo).
- 🔶 **Built 2026-12-14, waiting for your review** (branch `phase-7-hogweed-soil`, stacked on Phase 6, which wasn’t merged yet). Seams included. Notes:
  - **Fetch:** `GET file` itself got a 429 this time (Retry-After 214,137 s ≈ 59 h, Dev/Full seat). The session worked from the cached file, the same 2026-12-13T23:25:52Z version Phase 6 exported. Rerun `npm run figma:export` once the limit clears, to pick up any designer changes.
  - **Code:** `scripts/figma/soil.ts` (generator, drawing, statistics; `soil.test.ts`). `hogweed.ts` now records each generated tile's ground (symbols, obstruction areas, farmland), reads a designer tile back (`readDesignedTile()`), and `hogweedMap()` lays the whole map on one lattice and generates the soil once, so it runs on across sector borders. The rules and the `TUNING` numbers are in the header of `soil.ts`.
  - **What sector A showed, beyond section 14:** the blank cells are a ring around patches and obstruction squares (distance 1 in all 8 directions: 1% of those cells have a dot, against 96% elsewhere). Obstruction areas don't blank their neighbours. One of the two water areas is lined with good soil (a nutrient-rich block beside its top, fair down both sides); the generator lines half of the areas the same way. The designer put soil under the bottom-left info-box corner too, so the generator does as well (section 14 said to leave it out).
  - **Tuning check** (printed by every export): the generator run on the humans sector A gives 38% blank, weak 72% / fair 21% / nutrient-rich 7%, against the designer's 38% blank, 75% / 18% / 7%. Nutrient-rich clusters come out a little smaller (6–12 cells against 9–18), because some are cut by the blank rings.
  - **Per sector:** B–F have 27–52% blank (F is crowded with patches). Fair is 8–15%, nutrient-rich 3–18% (B and D carry farmland: one solid block of nutrient-rich dots each, 6×11 and 12×10 cells), and dry soil 4–13 cells each. Farmland gets every cell, as decided, with no blank ring (no symbol sits in or next to it today).
  - **Dry soil:** runs of 2–6 cells, three in four horizontal, never touching another run or a symbol.
  - **Determinism:** two exports in a row give the same `hogweed.svg` byte for byte. `base.svg` and `patches.geometry.json` are unchanged by this phase.
  - **Size:** `hogweed.svg` grew from 81 to 183 KB (1,087 elements). The generated dots are one path per colour per sector, not a circle each.
  - **Designer sectors win:** as in Phase 6. The export prints which sectors are drawn and which generated, with a soil summary for each. A designer dot in a colour the soil doesn't know stops the export.
  - **Checked** in the built site (Firefox, 1920 × 1080): hogweed view at 2X in sector E with a patch open, and at 1X. Review screenshots (humans view above, hogweed view below, each sector at 2X; sector A also shows the generator's own version for comparison) were made outside the repo.

### Phase 8. The redesigned home page (session J)
Brings the home page up to the two home frames (`214:28275` humans signs open, `214:28969` hogweed signs open). Branch from Phase 7 (`home-redesign`).

- ✅ **Built 2026-12-16, waiting for your review.** Notes:
  - **Fetch:** `GET file` got a 429 again (Retry-After 44,007 s ≈ 12 h, Dev/Full seat); the Figma MCP allowed one screenshot of `214:28969` and its node list for the whole page before hitting the Starter-plan limit. So the export ran `--offline` on the cached 2026-12-13 file, and the live metadata was the reference for what changed: the intro text says "Every **cycle**" (was "circle"); the hogweed legend has 5 new signs (Humus Rich Soil, Chemicals Contaminated Soil, Strong Roots, Strong Stems, High Fertility), dots in Dry Soil and Waterlogged Soil, a new Strong Connection sign and soil captions without abbreviations; the humans legend has a new "Detour Recommended" (twice). **None of that needs code:** rerun `npm run figma:export` when the limit clears and check the "Home signs" lines it prints.
  - **Legends are read, not listed:** `scripts/figma/legend.ts` (unit-tested) finds the open signs panel in each home frame, its section headings and every caption with the drawing above it, and the export writes the signs to `src/assets/svg/illustrations/sign-<group>-<caption>.svg` and their places to `src/data/home-signs.json` (generated). A drawing without a caption, or a caption without a drawing, stops the export. The frames are listed under `homeLegends` in `scripts/figma-frames.json`. The cached hogweed frame has no rectangle around its open panel (the live one has); the reader handles both.
  - **Page:** the 3 circles of `214:28969`, the intro (unchanged apart from "cycle"), the 6 nav tiles (grid lines now the accent green, as drawn), the two sign tiles as an accordion (`src/pages/home/Signs.tsx`: one open at a time, the open one's title closes it; the panel keeps the design's positions, scaled with `--u`), "Artifacts" and the 4 × 4 grid ("A.NO 1" … "A.NO 16", cell 6 shows its net). The closing "Hogweed Paths" title is gone, as in the design.
  - **Removed:** the signs switch (`SignsSwitch`) and its provisional selected style in `NavTile`, `TileGrid`'s `lines="dark"`, and the Phase 2 home illustrations (old motifs, 15 symbols, 16 grid patterns), whose nodes were gone from Figma.
  - **Checked** in Firefox (scripted, BiDi) at 1920 and 1366, both legends open, against `214:28969` (live screenshot) and `214:28275` (drawn from the cache): every grid line within 1% of the frame. Open questions 8 and 9 (section 4) list the guesses.

---

## 7. Data model (first version)

```ts
type PatchSize = "1x" | "4x" | "8x";            // <10 m², <100 m², <500 m²
type PatchKind = "white" | "beige" | "mint" | "lavender"; // patch type, shown as colour; seed patches are all "white"

interface Patch {
  id: string;            // "P5", or generated for new patches
  x: number; y: number;  // map coordinates (0..5761, 0..1920)
  size: PatchSize;
  kind: PatchKind;
  status: "active" | "cleaned";  // ring vs solid dot
  label?: string;
  zone: string;          // e.g. "Ruropolis C21, Zone M34"
  createdAt: string;     // display text, e.g. "21th Solar Day of Cicle 13895"
  general: { species: string; estimatedAge: string; cover: string;
             contamination: string; status: string };
  participants: string[];
  artifacts: { id: string; type: "image" | "recording"; label: string }[]; // display only
  memories: { id: string; title: string; author: string; text: string }[];
  messages: { id: string; author: string; mention?: string; text: string }[];
  source: "seed" | "user";
}
```

Seed patches = `patches.geometry.json` (position, size, kind) merged with `patches.content.json` (everything else). Patches with no content entry get generated placeholder text. The store holds `{ version, patches }`. The persisted key is `hogweed-paths:v1`. When the seed changes, bump the version so old local data is replaced.

---

## 8. Demo checklist (acceptance)

- [ ] The site opens locally (`npm run preview`) and, after going public, at the Pages URL. Every home tile leads to a page, and each page leads back.
- [ ] Map: drag to pan, wheel and buttons to zoom, the map can't be lost off-screen, and the info box shows the zoom level.
- [ ] Clicking a patch shows its details. Clicking empty map space closes the panel.
- [x] Add a patch (each size and colour), reload, the patch is still there. *(Phase 4, Firefox)*
- [x] Edit a patch's details, add a memory and a message, reload, all still there. *(Phase 4, Firefox)*
- [x] Reset demo data restores the original map. *(Phase 4, Firefox)*
- [ ] Looks right at 1366 and 1920 widths in Chrome and Safari.
- [x] The view switch turns the map into the hogweed view and back, keeping the position and the open patch; a reload keeps the view. *(Phase 6, Firefox)*
- [ ] The whole hogweed map, every sector, reads like the designer's sector A. *(Phase 7 built; waiting for your review)*

---

## 9. Planned repo layout

```
hogweed-paths/
├─ .github/workflows/deploy.yml
├─ design/figma/            # raw node JSON from the export (committed)
├─ docs/research/           # R1–R2 write-ups
├─ public/fonts/            # WOFF2 (Inter; Constrictor only if the licence allows)
├─ public/map/base.svg      # map base layer, humans view
├─ public/map/hogweed.svg   # map base layer, hogweed view (Phase 6; soil from Phase 7)
├─ scripts/figma-export.ts  # REST export + post-processing
├─ src/
│  ├─ assets/svg/           # icons, illustrations
│  ├─ components/           # PageHeader, Footer, NavTile, …
│  ├─ map/                  # MapView, PatchLayer, SidePanel, AddPatchPalette, zoom
│  ├─ pages/                # Home, Atlas, MothersTales, Map, Artifacts, InDevelopment
│  ├─ data/patches.geometry.json  # generated from Figma, never hand-edited
│  ├─ data/patches.content.json   # hand-written patch details, keyed by id
│  ├─ content/              # page text, kept out of components
│  ├─ store/                # zustand store + storage adapter
│  └─ styles/               # tokens.css (generated), theme.css (hand-written)
└─ README.md
```

---

## 10. Risks

| Risk | Mitigation |
|---|---|
| Figma REST limits on the Starter plan | Few batched calls, outputs committed. Fallback: manual export using a checklist. **Hit on 2026-12-14:** render calls got a 429 with Retry-After ≈ 81 h while `GET file` still worked. Phase 6 draws the SVGs from the file JSON, so an export needs only `GET file`. |
| The hogweed view of sectors B–F is invented, not designed | Rules taken from the designer's sector A and confirmed by you (section 14). The soil is generated by a seeded generator and reviewed by you before merging (Phase 7). Designer-drawn sectors replace generated ones automatically. |
| The designer restructures frames between sessions (sector A changed structure twice on 2026-12-13) | Each map session starts by fetching the file and checking the ids in sections 2 and 14. Patch ids carry over by position when node ids change (Phase 6). |
| Map SVG is messy (unnamed layers, patches hard to tell apart) | R1 classifies layers by shape and size, not only by name. Fallback: you rename or group the patch layers in Figma (e.g. a "patches" group). |
| Pan/zoom is slow with about 2,700 SVG nodes | ✅ Settled by R2: the base layer is about 450 elements, and pan and zoom were smooth in Chrome, Edge and Firefox. Fallback: CSS-transform wrapper with `will-change` during gestures (not a PNG). |
| Free heading font looks noticeably different from Constrictor (Constrictor XWide is very wide) | Tune letter spacing per style. It's acceptable for a prototype, and swapping in Constrictor later is one change. |
| Trial Constrictor is missing characters when it's swapped in (trial files often drop digits or punctuation, e.g. "AN 563", "MOTHER'S") | Check at swap time. The CSS font stack falls back per character, and the full licence fixes it. |
| Design changes after a page is built | Re-export with one command. Text in content files. Build the most stable pages first. Patch content keyed by stable ids. A big redesign of one page means redoing that page only. |
| Map redesigned after users added patches | Bump the store version so old browser data is replaced. Fine for a demo. |
| localStorage edits are per browser, which may confuse a group demo | Run the demo from one machine, or use JSON export/import. Move to the hosted database if this becomes a real need. |

---

## 11. Order of work

### At a glance

```
Step 0       Step 1        Step 2 (parallel)        Step 3 (parallel)             Step 4               Step 5
───────      ───────       ─────────────────        ─────────────────             ───────              ───────
 You    ──►  Phase 0  ──┬─► R1 Figma export ───┬──► Session E: R2 + Phase 3 ──► Phase 4 editing ──┐
 setup       repo +     │                      │     (map, view only)                              ├──► Phase 5
             deploy     └─► Phase 1 shell  ────┴──► Session D: Phase 2 ───────────────────────────┘    polish
                                                     (static pages)
```

**Critical path** (decides when the demo is ready): Phase 0 → R1 → R2 + Phase 3 → Phase 4 → Phase 5. A delay in Phase 1 or Phase 2 doesn't hold up the map, as long as Phase 1 merges before Phase 3 needs the page header.

**Since the map redesign (2026-12-14):** Phase 4 → **Phase 6** (map views) → **Phase 7** (hogweed soil) → Phase 5 (polish, go public). One session each, one after the other: Phase 7 needs Phase 6's export and hogweed layer, and Phase 5 checks the finished map.

### Steps

| Step | Session | Work | Needs before it can start | Runs alongside |
|---|---|---|---|---|
| 0 | **You** | ✅ Figma token: stored in `C:\Work\Hogweed\.env.local`, verified. ✅ GitHub repo created (private for now). ✅ Node.js and `gh` installed. Run `gh auth login` once (section 12). ✅ Frame list settled by R1. | — | — |
| 1 | **A** | **Phase 0**: scaffold, deploy pipeline, "Hello" page live. Short, about an hour. | Repo | Nothing. Every later session builds on this scaffold, so it goes first and alone. |
| 2 | **B** | ✅ **R1**: Figma export script, map layer classification, `base.svg`, `patches.geometry.json`, icons, `tokens.css`, frame list settled. | Phase 0 merged, token in `.env.local` | C |
| 2 | **C** | ✅ **Phase 1**: fonts, `theme.css`, header, footer, nav tiles, routes. | Phase 0 merged | B |
| 3 | **D** | ✅ **Phase 2**: static pages. Ask first which pages are stable. | Phase 1 merged, R1 merged (illustration SVGs, tokens) | E |
| 3 | **E** | ✅ **R2** (first hour), then ✅ **Phase 3**: map view. | Phase 1 merged (header), R1 merged (`base.svg`, patch data) | D |
| 4 | **F** | ✅ **Phase 4**: map editing. | Phase 3 merged | D, if Phase 2 isn't finished yet |
| 5 | **H** | **Phase 6**: map views (export without renders, new frames, view switch, conditions strip, hogweed layer without soil). | Phase 4 merged ✅ | — |
| 6 | **I** | **Phase 7**: hogweed soil for sectors B–F, your review. | Phase 6 merged | — |
| 7 | **G** | **Phase 5**: polish, cross-browser, README, go public. | Everything merged | — |
| any | — | **Re-export from Figma** when the design changes: `npm run figma:export`, review the change summary, commit. | R1 merged | Anything; then rebase the open branches |

### How parallel sessions avoid getting in each other's way

- Each session works on its **own branch** (a separate git worktree if two run on the same machine) and opens a pull request into `main`. Merge in step order.
- The parallel pairs touch different folders:
  - **B (R1):** `scripts/`, `design/`, `src/data/`, `src/assets/`, `src/styles/tokens.css`
  - **C (Phase 1):** `src/components/`, `src/pages/` (empty shells), `src/styles/theme.css`, routing
  - **D (Phase 2):** `src/pages/`, `src/content/`
  - **E (Phase 3):** `src/map/`, `src/store/`, `src/pages/Map*`
- Shared files that both sides of a pair may touch (`package.json`, `App.tsx`, route list): keep changes small. Whoever merges second rebases.
- Each session starts by reading this file. It ends by ticking what it finished and updating the status line at the top.

### If you'd rather run one session at a time

Same order with no parallel work: Phase 0 → R1 → Phase 1 → Phase 3 (with R2) → Phase 4 → Phase 2 → Phase 5. The map comes before the static pages because it is the riskiest part. Building it early also gives the design the most time to settle before the static pages are built.

---

## 12. Machine setup (Windows)

Checked again on 2026-12-12: ✅ Git 2.56.1 (user `altitude1111`), ✅ Node.js 26.15.0, ✅ npm 11.21.3, ✅ GitHub CLI 2.107.0 (not logged in yet: run `gh auth login`).

| Tool | Required? | How |
|---|---|---|
| **Node.js LTS** (includes npm) | **Yes** | https://nodejs.org → "LTS" → Windows Installer (.msi), default options. Check with `node -v` and `npm -v`. |
| GitHub CLI `gh` | Optional (makes pull requests and repo settings scriptable) | https://cli.github.com → Windows installer. Then run `gh auth login` once (GitHub.com, HTTPS, log in with browser). |
| Git login | Yes, on the first push | Git for Windows includes Git Credential Manager. The first `git push` opens a browser login. If `gh auth login` has been run, that covers it too. |
| Browsers | For testing | Chrome or Edge, and Firefox. |

After installing, **restart VS Code** so that its terminals and Claude Code pick up the new tools.

---

## 13. Figma quirks

Things in the Figma file that are wrong, unfinished or surprising, and how the site handles them. The designer can fix the ones marked in the last column; after a fix, rerun `npm run figma:export` and check the "Site" column, because some workarounds then need undoing.

| Where | Quirk | Site | Fix in Figma |
|---|---|---|---|
| All page headers | "Ruropolis **S18**, Zone M34"; C21 is correct. | Says C21 (`src/content/header.ts`). | Change to C21. |
| Home header | "The **M**emory from Solar Day 21:"; every other page has a lowercase "memory". | Lowercase everywhere (one shared header). | Make them match. |
| Home | Hidden layers: a motif group (`214:28299`, `214:28992`), a grid of rectangles (`214:29553`) and two "hogweed paths" titles in other trial fonts (Trois Mille, Visper). The atlas frame has the same two hidden titles. | Ignored. | Delete if no longer needed. |
| Home (2026-12-16) | The two home frames differ outside the legends: the circles under the header and the colour of the large text (open question 8). | The hogweed signs frame's circles; dark green text. | Make the frames match. |
| Home text | The body text is split by hand into two text boxes. The first box ends in a stray "hjhk", covered by a background-coloured rectangle. | One text in two CSS columns, so the column break can fall a line differently. "hjhk" dropped. | Delete "hjhk". |
| Home, Mother's Tales | The first line of the large green text is indented with runs of spaces. | CSS indent. | — |
| Home, sign captions (2026-12-16) | "Chemicals Contaminated **Sol**" (soil); "Waterlogged  Soil (WS)" has a double space; "Detour Recommended" appears twice in the humans legend. | Copied as written (the export reads the captions); the second sign is `sign-humans-detour-recommended-2`. | Check the spelling; say if both detour signs are meant. |
| Home, artifacts grid | Only cell 6 shows a pattern, with a small "6" in place of "a.no 6" (open question 9). | As drawn. | — |
| Mother's Tales | The page title is "Hogweed Atlas", not "Mother's Tales". | Same as the design; the browser tab says "Mother's Tales". | Confirm this is intended. |
| Mother's Tales, Artifacts | A copy of the loop illustration sits far below the frame (y ≈ 5,700), outside the visible area. | Ignored. | Delete. |
| Atlas | The tile label "Mother's Tales" is two text layers ("mother s tales" plus a separate comma used as the apostrophe). | One label with a real apostrophe. | Use one text layer with ’. |
| The whole map | The frame is **5,761** px wide (3 × 1920 = 5,760), so the map shows a 1 px dark line at its right edge when panned fully right. | Visible. Could also be trimmed in the export. | Set the width to 5,760. |
| The whole map | Three "down" tiles below y = 1920 (clipped, never seen) and a second "right up" tile hidden under the first. | Skipped by the export. | Delete. |
| The whole map | Layer names can't be trusted: "hogweed S" is used for active patches and also for the umbel and half-disc symbols. | The export classifies patches by shape. | Name patch layers `P<n>` (also pins their ids) or put them in a "patches" group. |
| The whole map | Each tile has its own baked-in info box ("Zone M34 – A, Zoom 2X", compass). | Removed from `base.svg`; rebuilt as UI. | — |
| Map page | Place labels (`p5`, `oak trees alley`, `spc-a1…`, `CLF–A1…`) exist only in the map page design, sector A, not in the whole map. **Since 2026-12-13:** the labels (except `p5`) are in the whole map's sector A component; `p5` is gone from the map. | Read from the whole map since Phase 6 (22 labels, sectors A and B); P5 kept by position. The map page frames still show some older texts (`CLF-A2` where the whole map says `RF-A3`). | Update the page frames' labels, or leave them: the whole map wins. |
| The whole map (2026-12-13) | Sector A is a component (`294:73105`) placed in the whole map; the map pages show instances of it. Cleaner than before, but its node ids are all new. | Phase 6 matches patches to the previous export by position. | — |
| The whole map hogweed | Only sector A is drawn in the hogweed style, and it sits inside `focus` (`294:75776`), which holds a second full copy of every tile; the top-level tiles are humans copies. | Sector A used verbatim; B–F generated (Phases 6–7). | Draw more sectors whenever wanted: the export picks them up. |
| The whole map hogweed, sector A | One stray 16 px grey dot at (1872, 632), left over from an earlier version that had more of them. | Kept (the tile is used verbatim). | Delete if unintended. |
| Humans sector A | The layers named `water` were drawn with horizontal stripes (the legend's Biomass) until 2026-12-13; the latest file draws them with vertical stripes (Water Collection). | No effect: both become obstructions in the hogweed view. | Fixed. |
| The whole map (2026-12-13) | Several tiles' info boxes say "Patch M34 – A" (copied from sector A). | Sectors are named by position. | Fix the sector letters. |
| The whole map hogweed, sector A | P7 (the patch at (1060, 260)) is deleted in the hogweed tile but still on the humans map. | The patch layer draws it in both views. | Confirm which is intended. |
| Map frames (2026-12-13) | The zoom buttons are drawn as two 80 px cells beside the info box. | The site keeps its 40 px stacked buttons from Phase 3. | — (the site could follow in Phase 5) |
| Map, "super patch" | A filled circle with a dot (home humans signs legend) looks like an active patch to the export. | Drawn as a plain active patch ring. | Say if it needs its own look. |
| Canvas above the whole map | Loose texts `RF`, `CF`, `WC`, `SPC`, `M`, `AA`, `RP`, `CI` (`294:72405` … `294:72448`), top level, just above sector B. | Ignored (`ignoredTopLevel`). | Delete or move into a frame. |
| Hogweed signs legend | Grey and white soil dots are both labelled "Fair Soil (FS)". Grey is **Weak Soil**. | Weak Soil (section 14). | Being fixed by the designer. |
| Sign legends | The hogweed legend says "**Died** Patch (DP)", the humans legend "**Dried** Patch (DP)". | Copied as written (Phase 8). | Check the spelling. |
| Hogweed view frame | No "©hogweed paths" in the footer. | Shared footer, unchanged. | Add it back. |
| File (2026-12-13) | The old home, the legend frame and every node the home illustrations and icons were exported from are gone. | Committed SVGs kept (Phase 6 makes the export keep them). | — |
| Map, add patch | The 4 patch colours exist only as palette swatches; no coloured patch is drawn on the map. | Ring and dot in the colour (open question 5). | Draw one. |
| Map, add patch | No selected state for the sizes and swatches in the palette. | Provisional green outline and label (`src/map/AddPatchPalette.module.css`). | Draw one. |
| Map, add patch | The 4th swatch is 110 px below the 3rd; the others are 100 px apart. | All 100 px apart. | Align them. |
| Map panel | No design for edit mode, the memory and message forms, or deleting a patch. | Plain provisional forms (`src/map/SidePanel.module.css`, "Forms"). | Design them if they will be shown. |
| Legend | A second copy of the legend (`214:18474`). | Ignored. | Delete one. *(Both copies are gone since 2026-12-13.)* |
| File | The original share link (`node-id=214-15182`) points to a node that no longer exists. | — | Share a new link if needed. |

---

## 14. The hogweed view

Specification for Phases 6 and 7. Derived from the designer's hogweed sector A (`294:78312` in "the whole map hogweed" `294:63390`), the hogweed signs legend (home frame `214:28969`) and your answers of 2026-12-14. Re-check it against Figma at the start of each session.

### Concept

The **humans view** maps what people built, named and keep watch over: facilities, labels, observation spots, the paths they track, forests and water as features of their landscape. The **hogweed view** is the same ground as the plant senses it: where it can root, how good the soil is, and where its kin grow. Everything that only means something to people disappears or loses its identity:
- Buildings and fields become anonymous **obstructions**.
- Names, observation spots and tracked paths vanish.
- **Cleaned patches** vanish: to the plant they are simply gone.
- The **hogweed patches** stay exactly where they are, the one layer both worlds share.
- What is new is the **soil**: a lattice of dots showing how weak, fair or nutrient-rich each spot is, plus patches of dry soil.
- Under the map, the conditions strip shows the plant's conditions (photosynthesis, drought, CO₂, its cycle) instead of the human ones (day, wind, sun, pollen).

### Hogweed signs legend (home frame `214:28969`)

| Group | Signs |
|---|---|
| Hogweed Patch | Hogweed Patch (P): ring with a dot. Super Patch (SP): solid disc. Recovering Patch (RP): half-filled ring. Antimoneia (A): leaf in a circle. Died Patch (DP): empty ring. |
| Space | **Obstruction (OB):** outlined square. **Waterlogged Soil (WS):** square with diagonal hatching. **Dry Soil (DS):** square with a faint fill. **Weak Soil:** grey dots `#DAE0E5` (labelled "Fair Soil (FS)" in Figma; to be fixed). **Fair Soil (FS):** white dots. **Nutrient-Rich Soil (NRS):** green dots `#B2FFB2`. |
| Ecology | Droughts, Strong Photosynthesis, Weak Photosynthesis, Pollination, Carbon Dioxide (CO₂), Oxygen (O₂), Cycle Timeline, Chemical Contamination, Biomass Change, Erosion, Strong Connection. Only 4 appear on the map page, in the strip. |

Waterlogged Soil has no source on the map (water collection is an obstruction), so it is not used. It stays in the legend only.

### Symbol rules: humans sign → hogweed view

Measured by matching every element of humans sector A (`294:73105`) with the hogweed sector A (`294:78312`). Sectors B–F follow the same rules (Phase 6), with your decisions for the signs sector A doesn't contain.

| Humans view | Hogweed view | Source |
|---|---|---|
| Hogweed patch (ring with a dot), all sizes: 40, 80, 160 | Same, same place | Sector A |
| Super patch (solid disc in a ring), recovering patch (half disc), dried patch (empty ring), Antimoneia (leaf in a circle, 80×80) | Same, same place | Sector A |
| Infertile patch (ring with a small ring) | Dried patch (empty ring) | Sector A (1 of 2; the other was removed) |
| Biodiversity Recovery (V lines in a circle), Biodiversity Loss (X in a circle) | Removed | Sector A |
| Cleaned patch (16 px solid dot) | Removed | Sector A |
| Observation spot (X, groups named `p`), hogweed path (arrows), place labels and their background boxes, info box | Removed | Sector A |
| Facilities: housing / CLF / residential (triangles), production / SPC (squares), and in B–F also recycling (square with X), market (square with a square), government, communal (inverted triangle), physical barrier | **Obstruction:** one outlined 40×40 square (2 px white stroke, no fill) per 40-unit cell of the facility's footprint, e.g. 4 triangles → 4 squares in a row | Sector A for housing and production; the rest by the same rule |
| Biomass areas (horizontal stripes, e.g. Oak Trees Alley, `nature` frames) | **Obstruction area:** the same rectangle, `#C2C7CC` fill, 2 px white outline, no stripes, no soil inside | Sector A |
| Water collection (vertical stripes, `water` frames and vertical `nature` frames) | Obstruction area, as for biomass | Sector A; confirmed by you |
| Agricultural area (dot grids, `garden` frames) | **Nutrient-rich soil:** green dots on the lattice over the whole area, no outline | Your decision (Phase 7) |
| Grid lines, zone outlines (`plan`) | Same | Sector A |

**Recount by the Phase 6 export** (2026-12-13 23:25 file, per sector B / C / D / E / F): facilities → obstruction squares 18 / 10 / 22 / 24 / 10; biomass or water areas 1 / 2 / 1 / 1 / 1; agricultural areas left empty 1 / 0 / 1 / 0 / 0; infertile → dried 2 / 4 / 3 / 2 / 5; removed: cleaned dots 8 / 11 / 2 / 8 / 5, biodiversity signs 1 / 21 / 11 / 5 / 4, observation spots 4 / 4 / 4 / 5 / 3, paths 4 each, labels 12 / 1 / 0 / 0 / 0. Every symbol matched a rule.

**Census of sectors B–F** (first estimate, before Phase 6), to check the rules cover everything:

| Count | Signs |
|---|---|
| ~100 / 15 / 6 | Hogweed patches 40 / 80 / 160 |
| 56 | Biodiversity Recovery |
| 32 | Cleaned patch dots |
| 19 | Observation spots |
| 20 | Arrows |
| 10 | Recovering patches |
| ~55 | Production and housing frames |
| 14 | Recycling |
| ~14 | Market frames |
| 2 | Government |
| 2 | Gardens (agricultural) |
| 8 | Nature (6 horizontal, 2 vertical) |
| 5 | Info boxes |

Anything the rules don't recognise must make the export **fail loudly**, with the node id and name, never be silently kept or dropped.

### Soil (Phase 7)

From the designer's sector A (`294:78312`):
- **Lattice:** 40 map units, aligned with the map grid. One 8-unit dot at each cell centre: cell (c, r) has its centre at (40c + 20, 40r + 20).
- **Where:** only on free cells. Free means not under any symbol (patch, obstruction, Antimoneia) and not inside an obstruction area. Sector A has 906 free cells of 1,152; **563 have a dot and 38% are blank**. (This first said "not under the info box" too, but the designer's tile has soil under the bottom-left corner, so Phase 7 fills it.)
- **The blanks hug the symbols:** of the free cells next to a symbol (4-neighbour), only 19% have a dot; elsewhere 80% do. There are also a few larger blank runs away from symbols.
- **Mix:** 421 weak (75%), 103 fair (18%), 39 nutrient-rich (7%).
  - **Fair** comes in rectangular blocks 3–7 cells wide and 1–7 tall, plus 1-cell-wide vertical runs.
  - **Nutrient-rich** comes in blocks 3 cells wide and 3–6 tall. In sector A one sits beside the water areas and one in the open.
  - Weak fills the rest.
- **Dry soil:** 40×40 cells with fill white at 20% opacity, a 2 px white outline and a weak-soil dot inside. Sector A has one run of 8 along the bottom of the biomass area. Elsewhere: **at random** (your decision), as a few short runs (2–8 cells) per sector, about 8 cells per sector, on free cells.
- **Agricultural areas:** nutrient-rich dots on every cell of the area.
- **Determinism:** every random choice comes from a seeded generator keyed by sector and cell (e.g. a hash of `sector:c:r`). Re-exports then give the same `hogweed.svg` unless the humans map changes there.

### Patches, panel and editing in the hogweed view

No separate design, so (default, 2026-12-14) the same as in the humans view:
- The React patch layer draws the active patches, the selection and new patches.
- Clicking opens the same side panel; "Add a patch" and editing work.
- Cleaned patches (solid dots) are hidden.
- Place labels are hidden.
- The info box, zoom and pan are unchanged.

The view is in the URL (`?view=hogweed`), not in the store.
