# Hogweed Paths v2: redesign plan

Status: planned 2026-12-20. Nothing built yet. **Next: session V1** (step 0 done).
Branch: `v2` (from `main` at `f58d494`). Figma: `Hodweed Paths`, file key `gIJqQXiwLHUeCPnY0vCZRn`, Page 1.

The first version of the site (Phases 0–8) is described in `PLAN.md`. That file stays as the record of v1. Its section 13 (Figma quirks) and section 14 (hogweed view rules) still apply unless this plan says otherwise. Each session reads this file first and, before it ends, ticks what it finished and updates the status line.

---

## 1. Scope

The designer reworked every page in Figma. v2 brings the site up to the new frames and fixes one bug. Grouped from your notes of 2026-12-20:

| Area           | Work                                                                                                                                                                        | Session                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Everywhere     | New font in place of the Roboto Serif stand-in; check its licence before it goes into the public repo.                                                                      | V1                               |
| Everywhere     | "Main menu" button on every page, opening a menu overlay.                                                                                                                   | V1                               |
| Everywhere     | New footer on every page.                                                                                                                                                   | V1                               |
| Everywhere     | "Page in development" is plain text, no longer drawn as a button.                                                                                                           | V1                               |
| Landing        | Symbols at the top drift as an endless gallery. The extra symbols are separate small frames.                                                                                | V2                               |
| Landing        | Two frames: humans signs open, hogweed signs open.                                                                                                                          | V2                               |
| Landing        | 4 circles instead of 3.                                                                                                                                                     | V2                               |
| Landing        | A circle above "from mother's stories".                                                                                                                                     | V2                               |
| Landing        | Separate heading and content fonts in the signs area.                                                                                                                       | V2                               |
| Landing        | Artifacts: 2 rows instead of 4, labelled "A.NO" not "AN". Cells aren't clickable; on hover a cell shows its symbol. The symbols are in a separate small frame, "artifacts". | V2                               |
| Artifacts page | "A.NO", 24 cells instead of 16, hover as on the landing. Cells without a symbol of their own reuse the others.                                                              | V2                               |
| Atlas          | No separate pages: the three sections become an accordion like the landing signs. Mother's Tales has new content. The other two sections show "in development" when opened. | V3                               |
| Map            | Bug: with a patch open, "add a patch" closes the side panel and opens nothing.                                                                                              | V4                               |
| Map            | Hogweed view: "add a patch" disabled, patch details unavailable.                                                                                                            | V4                               |
| Map            | New zoom buttons; new side panel look; two rows of signs under the map in the hogweed view.                                                                                 | V4                               |
| Map            | The map itself has changed (now 3 × 3 sectors, see section 2).                                                                                                              | V5                               |
| Checks         | Overlapping elements across resolutions, Windows scaling and browsers.                                                                                                      | V6                               |
| Checks         | Look through Figma again for new inconsistencies.                                                                                                                           | V1 (first pass), V6 (final pass) |

Out of scope, as in v1: mobile layouts, accounts, uploads, search.

---

## 2. What changed in Figma

Read on 2026-12-20 through the Figma MCP (page metadata: names, ids and sizes only, no fonts or colours). The REST token had expired then (replaced the same day), so `.figma-cache/file.json` is still the 2026-12-13 file. **V1 re-checks everything here once the REST export runs.**

### Frames on Page 1

| Frame                         | Node id                                                                                                    | Size                          | Becomes                                                                    | v1 id       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------- | ----------- |
| home, humans signs open       | `364:12562`                                                                                                | 1920×10221                    | `/`                                                                        | `214:28275` |
| home, hogweed signs open      | `364:16492`                                                                                                | 1920×10123                    | `/`                                                                        | `214:28969` |
| atlas                         | `124:31067` (same id)                                                                                      | 1920×10354 (was 1866)         | `/atlas`, accordion                                                        | —           |
| map, humans view              | `214:20988`                                                                                                | 1920×2496                     | `/map`                                                                     | same        |
| map sidebar                   | `59:5778`                                                                                                  | 1920×2496                     | `/map?patch=P5`                                                            | same        |
| add a patch                   | `120:21220`                                                                                                | 1920×2496                     | `/map`, add mode                                                           | same        |
| map hogweed                   | `214:29647`                                                                                                | 1920×2976                     | `/map?view=hogweed`                                                        | same        |
| open menu                     | `376:40329`                                                                                                | 1920×2976                     | the menu overlay, drawn over the hogweed map page                          | new         |
| artifacts (page)              | `376:29328`                                                                                                | 1920×3868                     | `/artifacts`                                                               | `132:34713` |
| artifacts (symbols)           | `376:20998`                                                                                                | 1920×964                      | the 8 hover symbols for artifact cells, each with its label hidden         | new         |
| "artifacts" (really cleaning) | `376:35845`                                                                                                | 1920×1386                     | `/cleaning`                                                                | `132:34965` |
| answers                       | `376:40271`                                                                                                | 1920×1386                     | `/answers`                                                                 | `132:35153` |
| zone status                   | `376:40300`                                                                                                | 1920×1386                     | `/zone-status`                                                             | `132:35286` |
| hogweed S / M ×8              | `377:45308`, `377:45313`, `377:45315`, `377:45321`, `367:337739`, `367:337744`, `367:337761`, `367:337872` | 613×613                       | extra gallery symbols for the landing                                      | new         |
| the whole map                 | `96:6965` (same id)                                                                                        | **5760×2880** (was 5761×1920) | map base, humans view                                                      | —           |
| left up (component set)       | `338:90777`                                                                                                | —                             | sector A: `294:73105` = humans (Default), `338:90778` = hogweed (Variant2) | new         |

**Gone:** Mother's Tales `132:33650` (its content moved into the atlas), the hogweed map `294:63390` (sector A's hogweed drawing is now a component variant, see above), and the old home, artifacts and in-development frames.

### Shared parts, as drawn on every page frame

- **Header:** now a Figma component (`364:26368`, "Group 2087333499", 1840×321 at y 0–5). V1 compares it with the site's header.
- **Main menu:** a full-width band under the header, 1918×400 at y 361, reading "main menu" (e.g. `373:8410`). The landing has no band: its 3 × 2 menu tiles (`365:29993`) take that role.
- **Menu overlay** (`376:40329`, frame `376:40391`): a 730 px panel listing back home, hogweed atlas, artifacts, cleaning, answers, zone status. It has no "map of paths" because it is drawn over the map page.
- **Footer:** 1840×185. A large "hogweed paths" title, then a line with "©hogweed paths", "series of speculative projects about feral species" and "design of social innovation. cyprus".
- **In-development pages:** header, menu band, then "page in development" as plain text (e.g. `382:45365`), then the footer.

### Page by page

- **Landing:** 4 circles of 613 px in a row 2452 px wide that starts at x −346, so it runs off both edges (`365:29980`). A small sign (`373:8346`) sits in the text block (`365:29974`). The signs accordion is `365:29969` / `365:30089`. Artifacts: 2 rows × 4 cells of 480 (`376:18054`); cell 4 is drawn in its hover state, with the label hidden and the symbol shown.
- **Atlas:** header, menu band, then three accordion titles: "mothers tales" (open, y 1464), "Leaves, Stems, and Flowers" (y 8836), "book of cycles" (y 9716; was "Book of Circles"). Mother's Tales holds:
  - the EPPO-style text in numbered parts [1]–[10], with a taxonomy box and a small sign;
  - 3 photos (image fills named `pexels-ranjeet-chauhan-485922-16324460`);
  - a row of 4 symbols of 460 px, plus rows of cells.

  The text is split across text boxes by hand, mid-sentence, to fill the columns.

- **Artifacts page:** 24 cells in 6 rows of 4, labelled "a.no n" in Figma.
- **Map:** the page is header, menu band, action bar (y 761), map (y 851, 960 tall), signs strip, footer.
  - The strip is 1 row of 4 in the humans view (`366:30216`, the same 4 signs as v1) and 2 rows of 4 in the hogweed view (`366:30217`: 8 signs, at least 5 of them new; V1 sorts out which).
  - The side panel is `366:30863` ("legend", 401 wide).
  - The whole map has 3 rows of tiles, each tile now a component. There are two `right up` components at the same place (`377:45026`, `336:80706`).

---

## 3. Decisions

| Topic                     | Decision                                                                                                                                                                                                                                                                                                             | Source          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Branches                  | Long-lived integration branch **`v2`** from `main`. Each session works on its own branch, in its own worktree when sessions run side by side, and opens a PR **into `v2`**. When V6 is done, `v2` merges into `main` once, which deploys. Until then the live site stays as it is, **the add-a-patch bug included**. | You, 2026-12-20 |
| Narrowest width           | **1280 px** must look right: a 1920 screen at 150 % Windows scaling. Also check 1366, 1536 and 1920. Below 1280 the layout may scale or scroll.                                                                                                                                                                      | You             |
| Hogweed view              | Patches have no hover and no click. Switching to the hogweed view closes the side panel and leaves add-patch mode. Switching back doesn't reopen them. "Add a patch" is visibly disabled.                                                                                                                            | You             |
| Landing gallery           | The circles **drift slowly and continuously from left to right**. Circles at the page edges are clipped until they have moved out completely, and new ones enter on the left. The extra symbols join the loop.                                                                                                       | You             |
| Generated vs hand-written | As in v1: generated files are never edited by hand; text lives in `src/content/`; on a merge conflict in a generated file, rerun the export instead of merging by hand.                                                                                                                                              | v1              |
| Figma calls               | Only V1, V5 and V6 call the Figma REST API. V1 commits screenshots of every frame, so V2–V4 compare against those and run the export `--offline` from a copied cache. Figma MCP calls are few: the Starter plan limit is low.                                                                                        | Plan            |

---

## 4. Open questions (none block the start)

Each has a default that the session uses unless you say otherwise.

1. **Font licence.** If the new font may not be committed to a public repo, what then? Default: V1 keeps the current stand-in and lists the options (web licence, a hosted font service, the closest free font). You choose.
2. **Atlas on load.** Default: Mother's Tales open, as drawn; one section open at a time, as on the landing.
3. **Old atlas URLs** (`/atlas/mothers-tales` and its six sub-pages, `/atlas/leaves-stems-and-flowers`, `/atlas/book-of-circles`). Default: redirect to `/atlas` with that section open.
4. **Menu overlay.** Default: it lists every page except the current one, as the map-page frame does. The landing keeps its 6 tiles and has no "main menu" band (its frame has none).
5. **Gallery speed.** Default: one circle width (613 design px) every 12 s. Stops for users who prefer reduced motion. Tuned at your review.
6. **Artifact symbols.** Default: cell n shows symbol ((n − 1) mod 8) + 1, unless V2 finds the Figma cells say otherwise.
7. **New map sectors.** Default: named by position, A B C / D E F / G H I. Rows 2 and 3 are new or moved, so V5 checks this against the info boxes.
8. **"To humans view" on the humans view** (your Figma note). The humans map frames' right bar cell is _named_ "to humans view" but reads "to hogweed view". The "open menu" frame reads "to humans view" over a map whose strip has the hogweed view's 2 rows. Which frame did you mean? It's listed for the designer in section 7 either way; the site follows the view logic.

---

## 5. Sessions

### Step 0. You, before V1

- ✅ **New Figma personal access token** in `.env.local` as `FIGMA_TOKEN` (2026-12-20; checked: `GET /v1/me` and `GET file?depth=1` answer 200; the file was last modified 2026-12-20T20:46:52Z, after the section 2 read). `.env.local` is gitignored, so **each new worktree needs a copy** of it (and of `.figma-cache/`). Only the local export reads the token; no GitHub workflow needs it.
- ⬜ If you already know the new font's name and where its files and licence are, put that in the V1 prompt. Otherwise V1 reads the name from Figma.
- Optional: send the designer section 7.

### V1. Foundation (alone, first)

Branch `v2-foundation`. Everything else builds on it, so nothing runs alongside it. **Touches** `scripts/`, `design/`, `src/styles/`, `src/components/`, `src/content/pages.ts`, `src/routes.tsx`, `public/fonts/`.

1. **Figma re-sync.**
   - One `GET file` with `geometry=paths`. Check section 2 against it and correct this plan.
   - Update `scripts/figma-frames.json`: the new page ids, `homeLegends` (`364:16492` hogweed, `364:12562` humans), the 8 artifact symbols, the 8 extra gallery symbols, the 4 new hogweed strip signs, and tokens re-pointed where their nodes are gone (report changed values, don't hide them).
   - Add an export switch (e.g. `--only pages` / `--only map`) so V1 refreshes pages, tokens and illustrations and leaves `public/map/*` and `patches.geometry.json` alone. The map moves in V5.
   - Save screenshots of every frame in section 2 to `design/figma/screens/` (render endpoint, or the MCP if renders are rate-limited), so later sessions needn't call Figma.
2. **Font.**
   - Find which font each text role uses (headings, body, the signs area's heading and content).
   - Read the licence and record what it allows: self-hosting, putting the file in a **public** repo, web embedding.
   - If allowed: WOFF2 into the repo and the `--font-display*` variables switched (and body, if it changed).
   - If not allowed: stop and ask you (open question 1). Write the outcome into section 3.
3. **Width.** Make 1280 px work: the `--u` scaling in `src/styles/theme.css`, and anything that assumed 1366 as the minimum.
4. **Shared UI** from the new frames:
   - The header: diff it against the component.
   - The **main menu band** on every page except the landing.
   - The **menu overlay**: opens from the band; closes on Esc, on a click outside or after a link is followed; focus moves into it and back. Its list is open question 4.
   - The **new footer** on every page, landing included. The hidden "Demo data" controls stay in it.
   - The **in-development template**: plain "page in development" text.
5. **Shared accordion.** Pull a generic accordion (one open at a time, the open title closes it) out of `src/pages/home/Signs.tsx`. V2 and V3 both use it. The landing must look and behave as before.
6. **Routes and page list.**
   - "Book of Circles" becomes "Book of Cycles".
   - The atlas sub-pages turn into redirects to `/atlas#section` (open question 3).
   - The menu list lives in `src/content/`.
   - The Atlas page body itself stays for V3.
7. **First Figma pass:** add every new inconsistency found to section 7.

- **Done when:** every page shows the new header, menu band, overlay and footer in the new font; the in-development pages match their frames at 1920 and 1280; lint, format, tests and build pass; PR merged into `v2`.

### V2. Landing and artifacts

Branch `v2-landing`, after V1. **Runs alongside V3 and V4.** **Touches** `src/pages/Home*`, `src/pages/home/`, `src/pages/Artifacts*`, `src/content/home.ts`, `src/content/artifacts.ts`, a new `src/components/ArtifactCell*`, `scripts/figma/legend.ts`.

1. **Gallery.** The 4 circles drift left to right as one continuous strip, clipped at the page edges. The 8 extra symbol frames join the loop. Animate with a CSS transform, not React state per frame. Respect `prefers-reduced-motion`.
2. **Text block:** the new circle above "from mother's stories"; any text changes.
3. **Signs:** both frames (humans open `364:12562`, hogweed open `364:16492`) on the V1 accordion. Separate heading and content fonts in the signs area. Rerun the legend reader against the new signs frames, fixing `legend.ts` if the structure moved; `home-signs.json` is regenerated.
4. **Artifacts strip:** 2 rows × 4, "A.NO n", not clickable (they are links today). On hover or keyboard focus the label hides and the cell's symbol shows (from `376:20998`).
5. **Artifacts page** (`376:29328`): 24 cells, the same `ArtifactCell`, symbols reused per open question 6.

- **Done when:** both landing frames and the artifacts page match at 1920 and 1280; the gallery runs smoothly and stops under reduced motion; PR merged into `v2`.

### V3. Atlas

Branch `v2-atlas`, after V1. **Runs alongside V2 and V4.** **Touches** `src/pages/Atlas*`, a new `src/content/atlas.ts`, `src/assets/` (photos), and removes `src/pages/MothersTales*` and `src/content/mothersTales.ts`.

1. **The page:** the three sections on the V1 accordion. Mother's Tales open on load (open question 2). The other two show "page in development" when open.
2. **Mother's Tales content:**
   - The text [1]–[10] goes into `src/content/atlas.ts`, joined back into whole paragraphs and laid out in CSS columns (as on the landing), not as Figma's hand-split boxes.
   - The taxonomy box and the signs.
   - The 3 photos: get the originals (`GET /v1/files/:key/images`, or from the designer). Check the Pexels licence on the photo's page and record it. Commit optimised copies.
3. **Clean-up:** the old Mother's Tales page and its six sub-pages go; their URLs keep working through V1's redirects.

- **Done when:** the atlas matches its frame at 1920 and 1280 with each section open; old URLs land on the right section; PR merged into `v2`.

### V4. Map page UI

Branch `v2-map-ui`, after V1. **Runs alongside V2 and V3.** **Touches** `src/map/`, `src/pages/MapPage*`, `src/content/map.ts`.

1. **The bug.** With a patch open, "add a patch" closes the panel and opens nothing. Likely cause, in `src/pages/MapPage.tsx`: `toggleAddMode` clears the selection through the URL and sets add mode in one click. The render before the URL change lands still sees `addMode && selected` and turns add mode off again. Fix it and add a test.
2. **Hogweed view** (section 3):
   - Patches have no hover and no click; "add a patch" is disabled (`aria-disabled`, with the look from `214:29647`).
   - Switching to the hogweed view drops `patch=` and leaves add mode.
   - A URL with both `view=hogweed` and `patch=` ignores the patch.
   - The header's "See the memory" link opens the humans view.
3. **New look:** the action bar, the zoom buttons (two 80 px cells beside the info box), the side panel (`366:30863`), and the strip (1 row in the humans view, 2 rows in the hogweed view, with the new signs from V1's export).
4. **Page order:** header, menu band (V1), bar, map, strip, footer. The map still fills the screen height as before.

- **Done when:** the bug is gone; the hogweed view follows section 3; the 4 map frames match at 1920 and 1280 (except the map art, which V5 brings); PR merged into `v2`.

### V5. Map data: the 3 × 3 map

Branch `v2-map-data`, **after V4 is merged** (both touch the map code). **Touches** `scripts/`, `public/map/`, `src/data/patches.geometry.json`, `src/map/` (sizes, zoom, sectors).

1. **Fetch** the file again and check the map ids in section 2.
2. **Export:**
   - Tiles are now component instances: the SVG writer must draw a tile from its main component.
   - The map is 5760×2880 with 9 sectors (open question 7); skip the duplicate `right up`.
   - Labels as before.
3. **Patch ids:** keep them by node id, then by position (the Phase 6 matcher). Print the counts. P5 must still open with its hand-written content.
4. **Hogweed layer:**
   - A tile whose component has a hogweed variant (today only sector A, `338:90778`) is drawn from that variant.
   - Every other sector is generated by the existing rules (`PLAN.md` section 14) and the soil generator, now for 8 sectors.
   - Point `hogweedMap` in `figma-frames.json` at the component sets instead of the deleted `294:63390`.
5. **App:** the map size, zoom steps (1X still fills the viewport), pan limits, the sector under the centre, the info box letter. The store version changes, so old browser data is replaced.
6. **Your review:** screenshots of every new or changed sector in both views, as in Phase 7. Merge after your OK.

- **Done when:** both views show the whole 3 × 3 map; you approve the new sectors' soil; a re-export reproduces the same files byte for byte; PR merged into `v2`.

### V6. Checks and release

Branch `v2-qa`, last, after V2–V5 are merged.

1. **Final Figma pass:** fetch the file again, compare every frame with the site, fix what the site has wrong, and add the rest to section 7.
2. **Overlap check.** At each combination, look for overlapping or clipped text and controls: page titles, the header info strip, menu overlay, accordion titles, the map info box against the zoom buttons, the side panel against the strip, the footer.

   | Check           | Values                                              |
   | --------------- | --------------------------------------------------- |
   | Widths          | 1280, 1366, 1536, 1920, 2560 (2560 for the top end) |
   | Heights         | 720, 800, 900, 1080                                 |
   | Windows scaling | 100 %, 125 %, 150 %                                 |
   | Browser zoom    | 90 %, 110 %, 125 %                                  |
   | Browsers        | Chrome, Edge, Firefox                               |
   - Firefox is scripted (BiDi), as in v1. Chrome and Edge refuse automation on this machine, so they are checked by hand from a short list the session writes for you.

3. **Release:**
   - The demo checklist (`PLAN.md` section 8) passes on `v2`.
   - README updated.
   - `v2` merged into `main` (one PR).
   - The live site at https://altitude1111.github.io/HogweedPaths/ checked after the deploy.

- **Done when:** the live site is v2 and the checks pass.

---

## 6. Order of work

```
Step 0     Step 1         Step 2 (side by side)                     Step 3
──────     ──────         ─────────────────────                     ──────
 You  ──►  V1 foundation ─┬─► V2 landing + artifacts ───────────┐
 token     (alone)        ├─► V3 atlas ─────────────────────────┼──► V6 checks
                          └─► V4 map UI ──► V5 map data + review ┘    + release
```

- **Critical path:** V1 → V4 → V5 (including your soil review) → V6. V2 and V3 are shorter and finish while the map is in progress.
- **Side by side:**
  - One worktree per session, e.g. `C:\Work\Hogweed-v2-landing`, `-atlas`, `-map`.
  - Copy `.figma-cache/` into each worktree and run the export `--offline`.
  - The three lanes touch different folders (listed per session).
  - Shared files: `package.json`, `src/routes.tsx`, `src/content/pages.ts`, and generated files under `design/figma/` and `src/data/`. Keep changes to them small. Whoever merges into `v2` second rebases and reruns the export instead of merging generated files by hand.
- **One session at a time instead:** V1 → V4 → V2 → V3 → V5 → V6. This order fixes the bug early and leaves the soil review (V5) until the rest is done.

---

## 7. For the designer: Figma inconsistencies

Found 2026-12-20 (V1 and V6 add to this list). The older ones are in `PLAN.md` section 13; V6 checks which still apply.

| Where         | What                                                                                                                                                                                          | Site                 |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Map frames    | Your note: "to humans view" shown on the humans view (open question 8). In `214:20988`, `59:5778` and `120:21220` the right bar cell is _named_ "to humans view" but reads "to hogweed view". | Follows the view.    |
| Cleaning page | The frame `376:35845` is named "artifacts".                                                                                                                                                   | Treated as cleaning. |
| Menu overlay  | Three "back home" texts, two of them at the same position (`380:3920`, `380:3921`).                                                                                                           | One.                 |
| The whole map | Two `right up` components at the same place (`377:45026`, `336:80706`).                                                                                                                       | One drawn (V5).      |
| Atlas         | Mother's Tales text is split across text boxes mid-sentence ("…in the Caucasus where" / "where it grows…").                                                                                   | Joined; CSS columns. |
| Atlas         | "book of cycles" (was "Book of Circles").                                                                                                                                                     | Renamed.             |

---

## 8. Risks

| Risk                                                                                 | Mitigation                                                                                                                |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| The font's licence doesn't allow it in a public repo                                 | Checked first in V1; the stand-in stays until you decide (open question 1).                                               |
| Figma rate limits (several multi-day 429s in v1)                                     | Three sessions call the REST API, one `GET file` each; V1 commits screenshots; the export works from the cache.           |
| The design keeps changing while v2 is built                                          | V6 does a final Figma pass; ids live in `figma-frames.json`; text in `src/content/`.                                      |
| The 3 × 3 map needs more invented soil, and the export must draw component instances | V5 runs after the UI work and ends with your review, as Phase 7 did.                                                      |
| Long-lived `v2` drifts from `main`                                                   | Nothing else merges into `main` while v2 is open. If a hotfix is needed after all, merge `main` into `v2` straight after. |
| Three sessions side by side conflict                                                 | Separate folders per lane, small edits to shared files, generated files regenerated, not merged.                          |
