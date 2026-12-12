# Hogweed Paths: prototype website plan

Status: draft v1, 2026-12-12. Phase 0, Phase 1, R1, Phase 2, R2, Phase 3 and Phase 4 done (2026-12-12). Next: Phase 5. Things in the Figma file that need fixing or working around: section 13.
Figma source: `Hodweed Paths` (file key `gIJqQXiwLHUeCPnY0vCZRn`), Page 1

> **The Figma design is not final.** Frames, map content and text may still change. The plan assumes this: the export runs again with one command, generated files are never edited by hand, and hand-written content is kept apart from anything generated (see section 3, "Design still changing").

---

## 1. Goal and scope

Build a public, desktop-only prototype of the **Hogweed Paths** website from the Figma designs. It is for demonstrations to a small group, not for production use.

**In scope**
- All page designs from Figma as navigable pages, with shared header and footer.
- An interactive **Map of Paths**: pan, zoom, click a patch (circle) to open its details panel.
- Map editing: place new patches, edit patch details, add memories and messages.
- Free hosting at a default URL, deployed automatically from GitHub.

**Out of scope (for now)**
- Mobile and tablet layouts. Desktop only, designed at 1920 px wide; it must still look correct at 1366–1920 px.
- User accounts, real-time collaboration, moderation.
- File uploads (artifact images and recordings). "Add an artifact" stays visual only.
- Working "Search". The button is visual only (see stretch goals).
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
- Cross-browser check (Chrome, Edge, Firefox) at 1366, 1536 and 1920 widths. Safari only if a Mac is available; it isn't available on Windows.
- **Go public:** make the repo public, switch Pages on (Settings → Pages → Source: GitHub Actions), turn on automatic deploys on push to `main`, check the live URL.
- Visual-only buttons look normal but do nothing; give them `aria-disabled` and a subtle "not in prototype" tooltip.
- README: how to run, deploy, re-export from Figma, reset data.
- **Stretch:** Search filters patches by id or label and flies to the match. A "following" toggle under Participants.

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

---

## 9. Planned repo layout

```
hogweed-paths/
├─ .github/workflows/deploy.yml
├─ design/figma/            # raw node JSON from the export (committed)
├─ docs/research/           # R1–R2 write-ups
├─ public/fonts/            # WOFF2 (Inter; Constrictor only if the licence allows)
├─ public/map/base.svg      # map base layer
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
| Figma REST limits on the Starter plan | Few batched calls, outputs committed. Fallback: manual export using a checklist. |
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
| 5 | **G** | **Phase 5**: polish, cross-browser, README. | Everything merged | — |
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
| Home | Frame is 20,616 px tall, but the content ends at about 18,230: roughly 2,400 px of empty canvas. No footer in the frame. | Ends after the closing title, then the shared footer. | Trim the frame; add a footer if wanted. |
| Home | Hidden layers: a motif group (`214:14282`) and two "hogweed paths" titles in other trial fonts (Trois Mille, Visper). The atlas frame has the same two hidden titles. | Ignored. | Delete if no longer needed. |
| Home text | The body text is split by hand into two text boxes. The first box ends in a stray "hjhk", covered by a background-coloured rectangle. | One text in two CSS columns, so the column break can fall a line differently. "hjhk" dropped. | Delete "hjhk". |
| Home, Mother's Tales | The first line of the large green text is indented with runs of spaces. | CSS indent. | — |
| Home, sign captions | "Followup Needed (**BL**)" repeats the abbreviation of "Biodiversity Lost (BL)". "Follow-up Location (**OL**)" may also be a typo. "Followup" and "Follow-up" are spelled differently. | Copied as written. | Check the abbreviations and spelling. |
| Home, signs | Only human signs are drawn; no hogweed signs, and no selected state for the two sign tabs. | "Hogweed signs" shows "Signs in development"; the selected style is provisional (Phase 2 notes). | Draw both when ready. |
| Home, artifacts grid | Layer order differs from the visual order in the first row, so the export names `home-grid-01` the third cell. | `src/content/home.ts` lists the cells in visual order. | Reorder the layers (then update that list). |
| Home, artifacts grid | Labels read "ar.no 1, 2, 3, 4, **6, 7, 7**, 8, …": 5 is missing and 7 appears twice. Labels 13–16 are outlined shapes, not text. | Numbered 1–16. | Fix the labels; keep them as text. |
| Mother's Tales | The page title is "Hogweed Atlas", not "Mother's Tales". | Same as the design; the browser tab says "Mother's Tales". | Confirm this is intended. |
| Mother's Tales, Artifacts | A copy of the loop illustration sits far below the frame (y ≈ 5,700), outside the visible area. | Ignored. | Delete. |
| Atlas | The tile label "Mother's Tales" is two text layers ("mother s tales" plus a separate comma used as the apostrophe). | One label with a real apostrophe. | Use one text layer with ’. |
| The whole map | The frame is **5,761** px wide (3 × 1920 = 5,760), so the map shows a 1 px dark line at its right edge when panned fully right. | Visible. Could also be trimmed in the export. | Set the width to 5,760. |
| The whole map | Three "down" tiles below y = 1920 (clipped, never seen) and a second "right up" tile hidden under the first. | Skipped by the export. | Delete. |
| The whole map | Layer names can't be trusted: "hogweed S" is used for active patches and also for the umbel and half-disc symbols. | The export classifies patches by shape. | Name patch layers `P<n>` (also pins their ids) or put them in a "patches" group. |
| The whole map | Each tile has its own baked-in info box ("Zone M34 – A, Zoom 2X", compass). | Removed from `base.svg`; rebuilt as UI. | — |
| Map page | Place labels (`p5`, `oak trees alley`, `spc-a1…`, `CLF–A1…`) exist only in the map page design, sector A, not in the whole map. | Exported from the map page; only sector A has labels. | Add labels to the whole map if other sectors need them. |
| Map, add patch | The 4 patch colours exist only as palette swatches; no coloured patch is drawn on the map. | Ring and dot in the colour (open question 5). | Draw one. |
| Map, add patch | No selected state for the sizes and swatches in the palette. | Provisional green outline and label (`src/map/AddPatchPalette.module.css`). | Draw one. |
| Map, add patch | The 4th swatch is 110 px below the 3rd; the others are 100 px apart. | All 100 px apart. | Align them. |
| Map panel | No design for edit mode, the memory and message forms, or deleting a patch. | Plain provisional forms (`src/map/SidePanel.module.css`, "Forms"). | Design them if they will be shown. |
| Legend | A second copy of the legend (`214:18474`). | Ignored. | Delete one. |
| File | The original share link (`node-id=214-15182`) points to a node that no longer exists. | — | Share a new link if needed. |
