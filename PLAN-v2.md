# Hogweed Paths v2: redesign plan

Status: planned 2026-12-20. **VP done** (2026-12-20): the plugin and `npm run figma:import` export the file without the API; fast-forwarded into `v2-foundation`, so V1's PR into `v2` carried it. **V1 done** (2026-12-20, branch `v2-foundation`, merged into `v2` as PR #13; the green-line fix after your review as PR #14): shared UI, accordion, routes, the 1280 width, and part 2 from the plugin export of 2026-12-20 22:00 (section 2 re-checked, config re-pointed, screenshots of every frame, the menu's real look, the first Figma pass). The display font stays Roboto Serif (section 3, "Display font"). **V4 done** (2026-12-20, branch `v2-map-ui`, merged as PR #15). **V2 done** (2026-12-21, branch `v2-landing`, merged as PR #16): the drifting gallery, the new intro text, both signs frames, the artifact cells on the landing and the artifacts page. **V3 built** (2026-12-21, branch `v2-atlas`, PR #17, rebased onto V2 and V4; the photos are still open, see V3). **Scaling** (2026-12-21, branch `v2-scaling`, on top of V3): every page keeps its proportions above 1920 (section 3, "Scaling"). **Review fixes** (2026-12-21, branch `v2-review-fixes`): the accordion scroll, the artifact symbols, sign captions and abbreviations (V2, "Fixed after your review"). **Next:** V5. The REST cross-check (VP step 4) is still open, for when the API allows (about 2026-12-22); it blocks nothing.
Branch: `v2` (from `main` at `f58d494`). Figma: `Hodweed Paths`, file key `gIJqQXiwLHUeCPnY0vCZRn`, Page 1.

The first version of the site (Phases 0–8) is described in `PLAN.md`. That file stays as the record of v1. Its section 13 (Figma quirks) and section 14 (hogweed view rules) still apply unless this plan says otherwise. Each session reads this file first and, before it ends, ticks what it finished and updates the status line.

---

## 1. Scope

The designer reworked every page in Figma. v2 brings the site up to the new frames and fixes one bug. Grouped from your notes of 2026-12-20:

| Area           | Work                                                                                                                                                                        | Session                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Everywhere     | ~~New font in place of the Roboto Serif stand-in.~~ Dropped 2026-12-20: Roboto Serif stays (section 3, "Display font").                                                     | —                                |
| Tooling        | Export the Figma file through a plugin run in the Figma app, so syncing no longer waits on API rate limits (added 2026-12-20, after V1 hit them).                           | VP                               |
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

Read on 2026-12-20 through the Figma MCP (page metadata: names, ids and sizes only, no fonts or colours). The REST token had expired then (replaced the same day), so `.figma-cache/file.json` is still the 2026-12-13 file. ~~V1 re-checks everything here once the REST export runs.~~ **Re-checked by V1 part 2** against the plugin export (file last modified 2026-12-20T22:00:42Z); see "Checked against the file" at the end of this section. The frame table and the page-by-page notes held, except where that list says otherwise.

**V1, 2026-12-20:** the REST `GET file` answered 429 (`Retry-After` 95,487 s, Starter plan), and the Figma MCP's Starter limit (20 read calls a month) ran out after one more read. So section 2 is not re-checked yet. What that one read (the zone status frame `376:40300`) showed:

- **The display font is still Constrictor** (Frere-Jones Type, by Frederick Shallcrass): "Constrictor Var TRIAL", X-Wide Light, for titles, the band and "page in development"; the footer title uses "Constrictor TRIAL" X-Wide Light. There is no other new family. The local trial file says: "Licensed solely for evaluation purposes, only with valid trial license from Frere-Jones Type." Body text is still Inter Display.
  - **Bought 2026-12-20:** `fonts/Constrictor-XWideLight.woff2` (36 KB) and `.woff`, "Constrictor X-Wide Light" version 1.001, one static style (not the variable font Figma uses; the design only needs X-Wide Light). The files point to frerejones.com/licensing for the EULA. `fonts/` is gitignored, so nothing is committed. **Not used:** the site stays on Roboto Serif (section 3, "Display font").
- **Header component:** title box y 0–155 (129.49 px); strip labels at y 172, now **16 px bold, uppercase, 8 % tracking**; values at y 211 in 18 px medium; columns at x 40, 641, 1281; the counter now has its label "Time since the last visit:" above it like the others. Texts: "New added memory (SD21)" (was "The memory from Solar Day 21:"); the zone says **C21** now (PLAN.md section 13, first row, is fixed).
- **Main menu band:** a stadium in a 2 px green grid cell, 1918 × 400 at y 361, "main menu" 60 px.
- **Footer** (185 px): "hogweed paths" 129 px spread across the width, then 12 px medium uppercase text at x 40, 216 and right-aligned to 1880, 30 px above the bottom.
- **In development:** "page in development" 60 px at y 945, centred between the band (ends y 761) and the footer (starts y 1201).

**Why the limits hurt now and less in v1.** v1 hit them too: on 2026-12-14 the render endpoint answered 429 with `Retry-After` ≈ 81 h, and Phase 8 was built from the cache while waiting (`PLAN.md`, status line; `docs/research/R1-figma-export.md`). The export was then rebuilt around them: one `GET file` per run, every SVG drawn locally, everything else `--offline`. That was enough because v1 rarely needed a fresh copy. v2 does: the cache is from 2026-12-13 and every page changed. On paper the token's seat (Full, Starter plan) allows 10 Tier 1 calls a minute; in practice Figma answered with a 26 h wait after one or two calls on 2026-12-20, which the documentation doesn't explain. Plan on roughly one `GET file` a day at best, hence session VP.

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
- **Menu overlay** (`376:40329`, frame `376:40391`): ~~a 730 px panel~~ (redrawn by 2026-12-20 22:00) the band itself turns into "close", and six full-width stadiums (121.67 px each) drop down below it: back home, hogweed atlas, artifacts, cleaning, answers, zone status, all in one green 2 px frame (1918 × 1130 at y 361) over the page. It has no "map of paths" because it is drawn over the map page.
- **Footer:** 1840×185. A large "hogweed paths" title, then a line with "©hogweed paths", "series of speculative projects about feral species" and "design of social innovation. cyprus".
- **In-development pages:** header, menu band, then "page in development" as plain text (e.g. `382:45365`), then the footer.

### Page by page

- **Landing:** 4 circles of 613 px in a row 2452 px wide that starts at x −346, so it runs off both edges (`365:29980`). A small sign (`373:8346`) sits in the text block (`365:29974`). The signs accordion is `365:29969` / `365:30089`. Artifacts: 2 rows × 4 cells of 480 (`376:18054`); cell 4 is drawn in its hover state, with the label hidden and the symbol shown.
- **Atlas:** header, then a band of hogweed drawings (`376:11285`, y 366–1064, 2387 wide from x −233, so it runs off both edges), the menu band at y **1064** (not 361), then three accordion titles of 408 px: "mothers tales" (open, y 1464), "Leaves, Stems, and Flowers" (y 8836, drawn open too, with "page in development" below it) and "book of cycles" (y 9716; was "Book of Circles"). The titles keep their size when open: the content follows below them, with no grid lines around it (_V3_). Mother's Tales holds, top to bottom:
  - the EPPO-style text in numbered parts [1]–[10]: large green text (44 / 44 px) and small white text (20 / 24 px) in three columns, in turn, with a taxonomy box and a small sign beside the end of [1];
  - a row of 3 cells on the green grid (y 3149, 548 tall), rounded like the tiles, each with a symbol in its middle. The cells are named `pexels-ranjeet-chauhan-485922-16324460` but filled with the background colour: the photos are gone;
  - a row of 4 circles of 460 px (y 5043), a white line of umbels (y 6620) and a row of 4 leaves (y 8273), between the text blocks.

  The text is split across text boxes by hand, mid-sentence, to fill the columns; each box repeats a word or two of the one before, hidden under a background-coloured rectangle.

- **Artifacts page:** 24 cells in 6 rows of 4, labelled "a.no n" in Figma.
- **Map:** the page is header, menu band, action bar (y 761), map (y 851, 960 tall), signs strip, footer.
  - The strip is 1 row of 4 in the humans view (`366:30216`, the same 4 signs as v1) and 2 rows of 4 in the hogweed view (`366:30217`: 8 signs, at least 5 of them new; V1 sorts out which).
  - The side panel is `366:30863` ("legend", 401 wide).
  - The whole map has 3 rows of tiles, each tile now a component. There are two `right up` components at the same place (`377:45026`, `336:80706`).

### Checked against the file (V1 part 2, plugin export 2026-12-20 22:00)

What the MCP read couldn't show, and what changed since:

- **Page and frames.** The page is now named "work" (was "Page 1"). Every frame in the table above is there with the size given; `275:58450` is gone. The page has 32 top-level nodes; the 8 small text layers and `Group 378` stay ignored.
- **Header** (`364:26368`): as V1 part 1 built it, run for run (weights 500 and 600, the green value, the underlined links). Its title uses "Constrictor TRIAL", 129 px, 0.4 em, like the footer title; all other display text uses "Constrictor Var TRIAL" (section 7).
- **Fonts** (step 2): still only Constrictor (both files) and Inter Display. Body text is Inter Display 400, 20 / 24.2 px; the intro is 44 / 44 px, now in the accent green (`#47b274`), not the darker `#3d9964`. The signs area: titles "humans signs" / "hogweed signs" 80 px (were 60); group headings Inter Display 700, 24 px, uppercase, 8 % tracking (were 32 px); captions Inter Display 600, 16 px, uppercase, 8 % (were 400, 18 px). That is the "separate heading and content fonts": the same family in two styles.
- **Map strips.** Humans (1 row): unchanged, but the day-of-cycle sign now reads "18" (was "8"). Hogweed (2 rows): Cycle Timeline, **Growth Status** (`365:30159`, new), Droughts, Carbon Dioxide / **Strong Connection** (`365:30170`, new), Strong Photosynthesis (moved here, now `365:30151`), **Strong Roots** (`365:30176`, new), **Strong Stems & Leaves** (`365:30179`, new; the same star-leaf drawing as the Antimoneia sign). Names from the hogweed legend, whose twins of these drawings carry the captions.
- **Patches.** The whole map draws patches in white and `#ffffcc` only. The add-patch palette (`366:31571`) offers white, `#ffffcc` (was beige `#fef4e5`) and the Antimoneia sign in pink (`#fbe5ff`); mint and lavender are gone. A selected patch has no mark of its own in "map sidebar", and the add-patch mode gives the "add a patch" cell no fill. In the hogweed view the "add a patch" text is at 50 % opacity: that is the disabled look (V4).
- **Artifacts.** Cells 1–8 of the symbols frame (`376:20998`) hold their symbol in a group next to a hidden label and a 20 px marker. On the artifacts page, cell n's (hidden) symbol is symbol ((n − 1) mod 8) + 1, as open question 6 assumed. The layer names of cells 9–24 restart at 1 and don't follow the labels; the labels are right.
- **Atlas photos:** the plugin found no image fills on the page (0 images), as VP's first run did.

---

## 3. Decisions

| Topic                     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Source               |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Branches                  | Long-lived integration branch **`v2`** from `main`. Each session works on its own branch, in its own worktree when sessions run side by side, and opens a PR **into `v2`**. When V6 is done, `v2` merges into `main` once, which deploys. Until then the live site stays as it is, **the add-a-patch bug included**.                                                                                                                                                                                                                                                                                                                                                                                                        | You, 2026-12-20      |
| Narrowest width           | **1280 px** must look right: a 1920 screen at 150 % Windows scaling. Also check 1366, 1536 and 1920. Below 1280 the layout may scale or scroll.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | You                  |
| Scaling                   | **One rule for every page:** the design unit `--u` is the page width ÷ 1920, with no upper limit (it stopped at 1920 until 2026-12-21). From 1280 up, every page keeps the frames' proportions: geometry, drawings and large type scale; body text keeps its fixed px sizes. Below 1280 the page scrolls sideways.                                                                                                                                                                                                                                                                                                                                                                                                          | You, 2026-12-21      |
| Hogweed view              | Patches have no hover and no click. Switching to the hogweed view closes the side panel and leaves add-patch mode. Switching back doesn't reopen them. "Add a patch" is visibly disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | You                  |
| Landing gallery           | The circles **drift slowly and continuously from left to right**. Circles at the page edges are clipped until they have moved out completely, and new ones enter on the left. The extra symbols join the loop.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | You                  |
| Generated vs hand-written | As in v1: generated files are never edited by hand; text lives in `src/content/`; on a merge conflict in a generated file, rerun the export instead of merging by hand.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | v1                   |
| Figma calls               | **From VP on, the Figma data comes from the plugin** (section 5, VP): you run it in the Figma app, the export reads its output offline. The REST API is only a fallback and a one-time cross-check. V1 part 2 commits screenshots of every frame, so V2–V4 compare against those and run the export `--offline` from a copied cache.                                                                                                                                                                                                                                                                                                                                                                                        | Plan; VP, 2026-12-20 |
| Figma limits (V1)         | The MCP allows 20 read calls a month on Starter and is used up for December. Don't plan on it. A downloaded `.fig` copy is no way round the limits either: it is an undocumented binary format, and turning it into the API's JSON (component instances, vector blobs, field names) would be a fragile project of its own.                                                                                                                                                                                                                                                                                                                                                                                                  | V1, 2026-12-20       |
| Menu overlay              | A disclosure under the band (`src/components/MainMenu.tsx`), as the frame draws it: the band's button reads "close" (named "Close the main menu") and the six links drop down over the page. Esc closes it and gives focus back to the band; a click outside, tabbing out of it and a followed link close it too. It lists every page but the current one (`src/content/menu.ts`). Part 1's modal `<dialog>` went with the provisional look: a dropdown that leaves the page visible below isn't a modal.                                                                                                                                                                                                                   | V1                   |
| Export until V5           | `npm run figma:import -- <zip> --only pages`: the map frame of the hogweed view is gone, so the map stays as committed until V5 re-points it. Colour tokens whose node is gone with nothing in its place were fixed values with a reason, printed on every run; V4 and V2 dropped or replaced all four (`accent-dark`, `selected`, `patch-mint`, `patch-lavender`). The home sign legends are read from the new frames again since V2.                                                                                                                                                                                                                                                                                      | V1                   |
| Display font              | **Roboto Serif stays** (the v1 stand-in, `--font-display*` in `src/styles/theme.css`); decided 2026-12-20. The Constrictor web licence (Frere-Jones Web Font EULA 3.1) forbids giving the file to third parties (4.5), so it can't be in the public repo. It also allows only self-hosting on the domain named in the order, which you must own (3.1, 3.4). GitHub Pages is third-party hosting on GitHub's domain, so adding the file at deploy time from a secret doesn't help. The bought files stay in the gitignored `fonts/`, used by nothing. Revisit only with written consent from Frere-Jones (licensing@frerejones.com) or a self-hosted domain of your own. Never feed the font files to an AI tool (EULA 4.4). |
| Patch types               | Three, as the add-patch palette (`366:31571`) draws them: `white`, `yellow` (`#ffffcc`, was "beige") and `antimonea`, drawn as the Antimoneia sign in pink (`#fbe5ff`) instead of a ring. Tokens `patch-white`, `patch-yellow`, `patch-antimonea` read the palette; `patch-mint` and `patch-lavender` are gone. An exported file with the old types still imports (beige → yellow, mint and lavender → white). Browser data is replaced anyway: the seed's text changed ("Cicle" → "Cycle"), so the seed version did.                                                                                                                                                                                                       | V4                   |
| Selected and pressed      | The frames mark neither a selected patch nor the pressed "add a patch" cell. The site keeps its fill for the open patch (`--color-selected`, a site value in `theme.css`, no longer a Figma token); the pressed cell has no fill, the palette beside it shows the mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                     | V4                   |
| Atlas sections            | Ids `mothers-tales`, `leaves-stems-and-flowers`, `book-of-cycles`, opened by the URL hash (`/#/atlas#book-of-cycles`). Mother's Tales is open when there is no hash. The v1 section pages, the six chapters and `/atlas/book-of-circles` redirect there (`atlasRedirects` in `src/content/pages.ts`).                                                                                                                                                                                                                                                                                                                                                                                                                       | V1                   |

---

## 4. Open questions (none block the start)

Each has a default that the session uses unless you say otherwise.

1. **Font licence.** ✅ Answered 2026-12-20: the EULA allows neither the public repo nor GitHub Pages, so the site stays on Roboto Serif (section 3, "Display font").

2. **Atlas on load.** Default: Mother's Tales open, as drawn; one section open at a time, as on the landing.
3. **Old atlas URLs** (`/atlas/mothers-tales` and its six sub-pages, `/atlas/leaves-stems-and-flowers`, `/atlas/book-of-circles`). Default: redirect to `/atlas` with that section open.
4. **Menu overlay.** Default: it lists every page except the current one, as the map-page frame does. The landing keeps its 6 tiles and has no "main menu" band (its frame has none). _Built so in V1._
5. **Gallery speed.** Default: one circle width (613 design px) every 12 s. Stops for users who prefer reduced motion. Tuned at your review.
6. **Artifact symbols.** ✅ The Figma cells say the same as the default (V1 part 2): cell n shows symbol ((n − 1) mod 8) + 1.
7. **New map sectors.** Default: named by position, A B C / D E F / G H I. Rows 2 and 3 are new or moved, so V5 checks this against the info boxes.
8. **"To humans view" on the humans view** (your Figma note). The humans map frames' right bar cell is _named_ "to humans view" but reads "to hogweed view". The "open menu" frame reads "to humans view" over a map whose strip has the hogweed view's 2 rows. Which frame did you mean? It's listed for the designer in section 7 either way; the site follows the view logic. _V1 part 2:_ in the 2026-12-20 22:00 file every frame's text follows the view: the three humans frames read "to hogweed view", "map hogweed" and "open menu" (whose map is the hogweed variant of sector A) read "to humans view". Only the layer name is off.

---

## 5. Sessions

### Step 0. You, before V1

- ✅ **New Figma personal access token** in `.env.local` as `FIGMA_TOKEN` (2026-12-20; checked: `GET /v1/me` and `GET file?depth=1` answer 200; the file was last modified 2026-12-20T20:46:52Z, after the section 2 read). `.env.local` is gitignored, so **each new worktree needs a copy** of it (and of `.figma-cache/`). Only the local export reads the token; no GitHub workflow needs it.
- ✅ The font: Constrictor web licence bought, files in `fonts/` (2026-12-20).
- ✅ Answer open question 1 (EULA and public repo): stay on Roboto Serif (2026-12-20).
- Optional: send the designer section 7.

### V1. Foundation (alone, first)

Branch `v2-foundation`. Everything else builds on it, so nothing runs alongside it. **Touches** `scripts/`, `design/`, `src/styles/`, `src/components/`, `src/content/pages.ts`, `src/routes.tsx`, `public/fonts/`.

1. ✅ **Figma re-sync.** Blocked on 2026-12-20 by the rate limits (section 2); done in part 2, from the plugin export (VP).
   - Read the file (plugin export; REST `GET file` only as the fallback). Check section 2 against it and correct this plan.
   - Update `scripts/figma-frames.json`: the new page ids, `homeLegends` (`364:16492` hogweed, `364:12562` humans), the 8 artifact symbols, the 8 extra gallery symbols, the 4 new hogweed strip signs, and tokens re-pointed where their nodes are gone (report changed values, don't hide them).
   - Add an export switch (e.g. `--only pages` / `--only map`) so V1 refreshes pages, tokens and illustrations and leaves `public/map/*` and `patches.geometry.json` alone. The map moves in V5.
   - Save screenshots of every frame in section 2 to `design/figma/screens/` (from the plugin export), so later sessions needn't open Figma.
2. ✅ **Font.** Constrictor found, licence read, files bought (section 2); the display font stays Roboto Serif (section 3, "Display font"), so nothing switches. Part 2 (done: no new family, nothing to switch; section 2, "Checked against the file"):
   - Find which font each other text role uses (body, the signs area's heading and content). If body changed, switch it only if its licence allows a public repo and GitHub Pages; otherwise ask you.
3. ✅ **Width.** Make 1280 px work: the `--u` scaling in `src/styles/theme.css`, and anything that assumed 1366 as the minimum.
4. ✅ **Shared UI** from the new frames (from the zone status frame; the overlay's look is provisional until part 2):
   - The header: diff it against the component.
   - The **main menu band** on every page except the landing.
   - The **menu overlay**: opens from the band; closes on Esc, on a click outside or after a link is followed; focus moves into it and back. Its list is open question 4.
   - The **new footer** on every page, landing included. The hidden "Demo data" controls stay in it.
   - The **in-development template**: plain "page in development" text.
5. ✅ **Shared accordion.** Pull a generic accordion (one open at a time, the open title closes it) out of `src/pages/home/Signs.tsx`. V2 and V3 both use it. The landing must look and behave as before.
6. ✅ **Routes and page list.**
   - "Book of Circles" becomes "Book of Cycles".
   - The atlas sub-pages turn into redirects to `/atlas#section` (open question 3).
   - The menu list lives in `src/content/`.
   - The Atlas page body itself stays for V3.
7. ✅ **First Figma pass:** add every new inconsistency found to section 7. Zone status in part 1, every other frame in part 2.

**Done in part 1 (2026-12-20):**

- Header from the new component (`src/components/PageHeader.*`, text in `src/content/header.ts`); "main menu" band and menu overlay (`src/components/MainMenu.*`, list in `src/content/menu.ts`); new footer with the large title (`src/components/Footer.*`); "page in development" as plain text (`src/pages/InDevelopment.*`). `Page` now takes the page id and adds the band on every page but the landing.
- `src/components/Accordion.*`: one item open at a time; an item either has a fixed open height with absolutely placed content (the landing's legends) or grows to flowing content (the atlas). `Signs.tsx` uses it; the landing behaves as before (checked: humans open on load at 8,162 design px, switching, closing).
- The page list has no atlas sub-pages any more; `atlasSections` and `atlasRedirects` replace them (section 3). The atlas page already runs on the accordion with "page in development" in each section, so the redirects land somewhere real. `src/pages/MothersTales.*` is deleted (it would no longer compile); `src/content/mothersTales.ts` stays for V3.
- `--footer-height` is now `--map-peek` (it only ever sized the band under the map).
- 1280: the body's minimum width was already 1280 and `--u` scales from it; nothing in the code assumed 1366. The header strip's counter column now takes its label's width, so the columns never overlap.
- **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1280 × 720: the overlay opens from the band, takes focus, lists the 6 other pages, closes on Esc, a click outside and a followed link, and gives focus back to the band; the four old atlas URLs open the right section; the landing has no band and has the footer. Zone status at 1920 matches the MCP render of `376:40300` (title, strip columns, band at y 361, "page in development" at y 980, footer). Lint, format, 106 tests and the build pass.

**Done in part 2 (2026-12-20,** from `hogweed-figma-2026-12-20-2300.zip`, file last modified 22:00:42Z):

- `scripts/figma-frames.json`: the 12 page frames (the menu frame included), `frames` for what isn't a page (the artifact symbols, the 8 gallery frames, the sector A component set), `homeLegends` on the new home frames, the illustrations (8 artifact symbols `artifact-symbol-1…8`, 8 gallery symbols `gallery-01…08`, the 4 new hogweed strip signs, Strong Photosynthesis re-pointed), every token re-pointed. Changed token values: patch beige `#fef4e5` → `#ffffcc`; info label 600 18 px → 700 16 px uppercase 8 %; counter weight 400 → 500; section title 60 → 80 px; symbol caption 400 18 px → 600 16 px uppercase 8 %; page title now from the header component ("Constrictor TRIAL" 129 px). New roles: `nav-label`, `lead`, `note`, `sign-heading`. Four colours have no node left and are fixed values (section 3, "Export until V5").
- The export: `--only pages` (also through the import), extra `frames`, PNG screenshots, instances of the sector A component stubbed in the map page frames, hidden layers' insides left out of the node JSON (the new artifacts page would be 3 MB with them, 0.2 MB without), the legend fallback. `scripts/figma/tokens.test.ts` covers fixed-value tokens. A second run reproduces every generated file byte for byte.
- `design/figma/screens/`: a screenshot of every page and frame in the config (22 MB), so V2–V6 needn't open Figma.
- The header, band, footer and in-development numbers above are confirmed by the file. The menu has its real look (section 2, "Shared parts"; section 3, "Menu overlay").
- **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1280 × 720: the band opens the menu and reads "Close"; 6 links (every page but the current one); Esc closes it and gives focus back to the band; a second click on the band, a click outside, tabbing past the last link and a followed link close it; on `/map?view=hogweed` it lies over the map. At 1920 it matches `376:40329` (band 396 px tall at y 364, links to y 1486; the design, scaled to the 1904 px page, has 396 and 358–1478: the header's fixed-size text makes it 6 px taller). Lint, format, 145 tests and the build pass.

**Fixed after your review (2026-12-20):** the band and the content below it each drew a green line, so most pages showed a 4 px double line under the band (the `.grid + .grid` rule that merges two grids' lines doesn't reach across the band's wrapper into `<main>`). The band now has a −2 px bottom margin, so the first grid, or the map's action bar, sits on the band's line, as the frames draw it at y 761. The in-development text gets those 2 px back. The artifacts page also lost v1's 19 px gap between the band and its grid: the new frame starts the grid on the band's line. **Checked** in Firefox at 1920 and 1280: atlas, artifacts, both map views and cleaning each show one 2 px line at the band's bottom. Lint, format and the 145 tests pass.

**Merged** into `v2` as PR #13 (2026-12-20); the fix above follows in its own PR.

- **Done when:** every page shows the new header, menu band, overlay and footer, display text in Roboto Serif; the in-development pages match their frames at 1920 and 1280; lint, format, tests and build pass; PR merged into `v2`.

### VP. Figma export plugin (after V1 part 1, before V1 part 2)

Branch `v2-figma-plugin` from `v2-foundation`, stacked as v1 stacked Phases 6–8: this plan and V1 part 1 so far live only there. Its PR goes into `v2-foundation`; V1 part 2 continues there after it, and V1's PR into `v2` carries both. **Touches** a new `figma-plugin/` folder, `scripts/figma-export.ts`, `scripts/figma/`, `package.json` (one script), `README.md` ("Updating from Figma"), `docs/research/R1-figma-export.md`.

**Why:** Figma's API limits stop the export for a day or more after one or two calls (section 2). A plugin runs inside the Figma desktop app, on your computer, with no rate limit on any plan. A development plugin needs no publishing and no payment: it is loaded from a file in the repo.

1. ✅ **Check first** what the plugin API gives, in a small test run on one frame:
   - `node.exportAsync({ format: 'JSON_REST_V1' })` should return the node in the REST API's JSON shape, which the export already reads. Check that it exists and what it leaves out compared with `GET file` (likely the vector paths, `fillGeometry` / `strokeGeometry`, which the SVG writer needs).
   - What's missing is added from the plugin API's own node properties (`fillGeometry`, `strokeGeometry` and others), converted to the REST shape. If `JSON_REST_V1` doesn't exist or is unusable, the plugin builds the REST shape itself, limited to the fields the export reads.
   - _2026-12-20:_ the plugin API typings confirm `JSON_REST_V1` exists: it returns the REST `GET file nodes` response, so without `geometry=paths`. The trial on the real file was blocked: the MCP's `use_figma` counts against the same spent monthly limit. So the plugin saves both forms for every node, and your first run is the test (its report shows what `JSON_REST_V1` gave).
   - _First real run, 2026-12-20 22:52:_ `JSON_REST_V1` worked on every node and lacked only the four geometry keys, which the import adds. On every node unchanged since 2026-12-13, the plugin's file draws the same SVGs as the REST file. Details: R1, "Plugin export".
2. ✅ **The plugin** (`figma-plugin/`: `manifest.json`, `code.js`, `ui.html`; no network access). As built, with three changes from the plan:
   - For each top-level node of Page 1 it saves the `JSON_REST_V1` response and the plugin's own properties (`raw/`). The REST-shaped file is assembled by the import, in tested TypeScript, rather than in the plugin.
   - Screenshots cover every top-level frame on the page, because a plugin can't read `scripts/figma-frames.json`. They are JPG, like the committed ones. A frame without an opaque background is saved as PNG instead: in the first run, the white symbol frames came out blank as JPG.
   - The original image fills by hash, the atlas photos V3 needs. Everything goes into one zip; "Selected layers only" makes a test zip.
3. ✅ **The import:** `npm run figma:import -- <zip>` unpacks it into `.figma-cache/` and runs the export `--offline` on it. The export, the generated files and the change summary work as before. A repeat import of an unchanged design keeps its date, so it changes no generated file.
4. ⬜ **The cross-check, once:** when the REST limit allows one `GET file`, export the same, unchanged state with the plugin too. The generated files from both must match, or every difference is explained and fixed. Until then, compare the node structure with the 2026-12-13 cache where the design hasn't changed.
   - _Scheduled:_ the REST limit lasts until about 2026-12-22 00:25. Procedure: R1, "Plugin export", last paragraph.
   - _Done instead, 2026-12-20:_ the 2026-12-13 REST file was turned into a simulated plugin zip. The import reproduced every generated file byte for byte except the version and date lines; with `--raw`, every SVG, the patches, signs and tokens.
5. ✅ **Docs:** README ("Updating from Figma": the plugin first, REST as the fallback) and R1 ("Plugin export").

**You, during VP:** in the Figma **desktop app**, Plugins → Development → Import plugin from manifest…, choose `figma-plugin/manifest.json` (once). Then run it on the file and give the session the downloaded file. The plugin only reads the file; it changes nothing.

**Done (2026-12-20):** the plugin; `scripts/figma-import.ts`; `scripts/figma/plugin.ts` (conversion, comparison); `zip.ts`; `cache.ts` (cache paths shared with the export). Tests: `plugin.test.ts`, `plugin-code.test.ts` (runs `code.js` against a mock `figma`), `zip.test.ts`. 143 tests, lint, format and types pass. **First real run** checked the same evening; it led to PNG screenshots for transparent frames. **Left:** a new plugin run (for the PNG screenshots), the cross-check, and the PR into `v2-foundation`. _V1 part 2:_ the new run came (`hogweed-figma-2026-12-20-2300.zip`, all 23 screenshots, the 10 transparent frames as PNG). `v2-figma-plugin` was fast-forwarded into `v2-foundation` locally instead of a PR, since neither branch was pushed; V1's PR into `v2` carries VP. The cross-check is still open (step 4).

- **Done when:** one click in Figma and `npm run figma:import` reproduce the export with no API call; the cross-check has passed, or is scheduled with the reason it couldn't run yet; tests cover the conversion; PR merged into `v2-foundation`.

### V2. Landing and artifacts

Branch `v2-landing`, after V1. **Runs alongside V3 and V4.** **Touches** `src/pages/Home*`, `src/pages/home/`, `src/pages/Artifacts*`, `src/content/home.ts`, `src/content/artifacts.ts`, a new `src/components/ArtifactCell*`, `scripts/figma/legend.ts`.

1. ✅ **Gallery.** The 4 circles drift left to right as one continuous strip, clipped at the page edges. The 8 extra symbol frames join the loop. Animate with a CSS transform, not React state per frame. Respect `prefers-reduced-motion`.
2. ✅ **Text block:** the new circle above "from mother's stories"; any text changes.
3. ✅ **Signs:** both frames (humans open `364:12562`, hogweed open `364:16492`) on the V1 accordion. Separate heading and content fonts in the signs area. Rerun the legend reader against the new signs frames, fixing `legend.ts` if the structure moved; `home-signs.json` is regenerated.
   - _From V1:_ the structure moved. `readLegend` stops with "expected two sign tile titles, found 0": the signs area now sits in frames (`365:29969` / `365:30089`), and `items()` only opens groups. Until it's fixed the export keeps `home-signs.json` and the `sign-*` drawings as committed (a warning). The new sizes are in section 2 and in `tokens.css` (`sign-heading`, `symbol-caption`, `section-title`).
   - _From V1:_ the intro (`lead`) is accent green now; `--color-accent-dark` (`#3d9964`) is only kept for it and the side panel hover. Drop it from the home.
   - The gallery symbols are `gallery-01…08`, the artifact symbols `artifact-symbol-1…8` (illustrations). `home-motif-*` and `home-artifact-06` are v1 drawings whose nodes are gone: remove them from `figma-frames.json` once the home stops using them.
4. ✅ **Artifacts strip:** 2 rows × 4, "A.NO n", not clickable (they are links today). On hover or keyboard focus the label hides and the cell's symbol shows (from `376:20998`).
5. ✅ **Artifacts page** (`376:29328`): 24 cells, the same `ArtifactCell`, symbols reused per open question 6.

**Done (2026-12-21):**

- **Gallery** (`src/pages/home/Gallery.*`): 12 symbols, the 4 circles drawn under the header (new illustrations `gallery-home-1…4`) and `gallery-01…08`, drawn twice in a row and moved by one strip's width with a CSS animation: one circle every 12 s, starting as drawn (first circle at x −346). It pauses under the pointer and doesn't move under `prefers-reduced-motion`. `home-motif-*` and `home-artifact-06` are gone from the config and the repo.
- **Text block:** the new text (`[1]`–`[4]`, the two boxes joined), the lead in accent green with its new indent (x 414), the 40 px patch sign above the note.
- **Signs:** `legend.ts` now also opens frames wider than a sign (each signs tile is a frame now) but keeps a 320 px sign frame whole, even with labels inside (Growth Status); tested. `homeLegends` lists humans first, the page order. Headings and captions use the new tokens; the accordion titles are 80 px (`titleSize="section"`). Two caption typos are corrected in `src/content/home.ts` (section 7).
- **Artifacts:** `src/components/ArtifactCell.*`, a list item, not a link: "A.NO n", its number, and on hover or keyboard focus symbol ((n − 1) mod 8) + 1. The landing has 2 rows of 8 and no "Artifacts" title (the frames have none); the page has 6 rows of 24. `TileGrid` can render a list.
- **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1280 × 720: both landing frames and the artifacts page side by side with the screenshots; the gallery moves 101 px in 2 s at 1904 px and stands still with reduced motion on; cell 12 shows symbol 4 on focus; no cell holds a link. Lint, format, 147 tests and the build pass.
- **Caption fixes after your review (2026-12-21):** the dot after "Detour Recommended" reads "Observation Point"; "Humus-Rich Soil"; Recycling Point is RC, not RP (Recovering Patch), in the legend and in the map's place labels (section 7). Tests now fail on a caption repeated within a signs group, on an abbreviation with two meanings, and on a place label whose abbreviation isn't a Human Facilities sign's.
- **Fixed after your review (2026-12-21):** (1) Artifact symbols 3 and 7 export at 256 px, not 320, and the cell put every symbol at (80, 80), so those two sat 32 px up and to the left. Now every symbol is centred in its cell, as in `376:20998`. (2) Opening the second signs group while the first was open left the page at the end of the new group: the first group collapsed above it. `Accordion` now keeps the clicked title where it was, then scrolls the newly opened title to the top of the window (smoothly, or at once under reduced motion); closing a group doesn't scroll. The atlas sections behave the same. **Checked** in Firefox at 1920 × 1080 and 1280 × 720: the clicked title ends at y 0 on the landing and the atlas; a closed title stays where it was; all 8 symbols are centred on the landing and the artifacts page.
- **On merging after V4:** `accent-dark` was unused once both were in (V2 dropped it from the home, V4 from the side panel), so the token and `--color-accent-dark` are gone.

- **Done when:** both landing frames and the artifacts page match at 1920 and 1280; the gallery runs smoothly and stops under reduced motion; PR merged into `v2`.

### V3. Atlas

Branch `v2-atlas`, after V1. **Runs alongside V2 and V4.** **Touches** `src/pages/Atlas*`, a new `src/content/atlas.ts`, `src/assets/` (photos), and removes `src/content/mothersTales.ts` (V1 already removed `src/pages/MothersTales*`).

1. ✅ **The page:** the three sections on the V1 accordion. Mother's Tales open on load (open question 2). The other two show "page in development" when open. _V1 built this much already (`src/pages/Atlas.tsx`, with "page in development" in all three); V3 fills Mother's Tales._
2. ✅ **Mother's Tales content** (the photos still open):
   - The text [1]–[10] goes into `src/content/atlas.ts`, joined back into whole paragraphs and laid out in CSS columns (as on the landing), not as Figma's hand-split boxes.
   - The taxonomy box and the signs.
   - ⬜ The 3 photos: get the originals from the designer. The file no longer has them: on 2026-12-20 the three `pexels-…` rectangles are solid fills (VP's first run). Check the Pexels licence on the photo's page and record it. Commit optimised copies. _V3:_ the frame now draws the three cells as rounded outlines with a symbol each and no photo, and the site does the same. Whether photos still belong there is a question for the designer (section 7).
3. ✅ **Clean-up:** the old Mother's Tales content goes (the page and its six sub-pages went in V1; their URLs keep working through V1's redirects).

**Done (2026-12-21,** branch `v2-atlas`, from the plugin export of 2026-12-20 22:00):

- `src/content/atlas.ts`: the text [1]–[10] joined into whole paragraphs, the taxonomy box, the drawings. Beyond the joins: "[1]" and "[4]" get their space; "sosnoswkyi", "kg h a−1", "m2" and "ha−1" are fixed; [9]'s garbled stand-size sentence is the EPPO sentence, once (section 7). `src/content/mothersTales.ts` and the v1 drawing `mothers-tales-loop` are gone.
- `src/pages/Atlas.*`, `src/pages/atlas/MothersTales.*`: the band of drawings above the menu band (`Page` has a `beforeMenu` slot for it); the accordion with 408 px titles; Mother's Tales as large text and balanced CSS columns in turn (3 columns of 603 px, or 2 where the frame uses two), the photo row on the grid, the circles, umbels and leaves. [1]'s last 7 lines run beside the taxonomy box, as drawn. The first-line indents follow the frame's (x 582, 1320, 649). The columns are balanced, so they break in other places than Figma's hand-filled boxes.
- `Accordion` has a `below` layout (the atlas): each title is a tile of its own that keeps its size when open, the content follows outside the grid lines, two closed titles share one line. The landing keeps `stretch`.
- `scripts/figma-frames.json`: 8 illustrations `atlas-*` (band, taxonomy sign, 3 photo symbols, circles, umbels, leaves); `mothers-tales-loop` removed. Its entry sat next to the lines V2 rewrites, so whichever of V2 and V3 merges second resolves a small conflict there and reruns the export.
- Above 1920 the atlas first kept its proportions through its own scale unit, while the rest of the site stopped growing. That exception is gone: the whole site now scales the same way (section 3, "Scaling"; PR `v2-scaling`).
- "Page in development" takes its spacing from `--in-development-space-above` / `-below` (199 px in an atlas section, as drawn).
- Tests: `src/content/atlas.test.ts` (every drawing exists; [1]–[10] once each, in order; none of Figma's repeated words at the joins; no stray spaces).
- **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1280 × 720: positions match the frame scaled to the page (Mother's Tales title at 1457, [1] at 1901, its first 8 lines full width and 7 beside the box at x 635); every part heading stays in the column of its first line; single 2 px lines between the drawing, the menu band and the titles; "page in development" 198 px from the titles; `#leaves-stems-and-flowers`, `#book-of-cycles` and the old URLs (`/atlas/book-of-circles`, `/atlas/mothers-tales/e1`, `/atlas/leaves-stems-and-flowers`) open the right section; clicking opens one section at a time and closes the open one; the landing's signs work as before. Lint, format, types, 149 tests and the build pass.

- **Done when:** the atlas matches its frame at 1920 and 1280 with each section open; old URLs land on the right section; PR merged into `v2`.

### V4. Map page UI

Branch `v2-map-ui`, after V1. **Runs alongside V2 and V3.** **Touches** `src/map/`, `src/pages/MapPage*`, `src/content/map.ts`.

1. ✅ **The bug.** With a patch open, "add a patch" closes the panel and opens nothing. Likely cause, in `src/pages/MapPage.tsx`: `toggleAddMode` clears the selection through the URL and sets add mode in one click. The render before the URL change lands still sees `addMode && selected` and turns add mode off again. Fix it and add a test.
2. ✅ **Hogweed view** (section 3):
   - Patches have no hover and no click; "add a patch" is disabled (`aria-disabled`, with the look from `214:29647`).
   - Switching to the hogweed view drops `patch=` and leaves add mode.
   - A URL with both `view=hogweed` and `patch=` ignores the patch.
   - The header's "See the memory" link opens the humans view.
3. ✅ **New look:** the action bar, the zoom buttons (two 80 px cells beside the info box), the side panel (`366:30863`), and the strip (1 row in the humans view, 2 rows in the hogweed view, with the new signs from V1's export).
   - _From V1:_ the hogweed strip, in order: `strip-cycle-timeline`, `strip-growth-status`, `strip-droughts`, `strip-carbon-dioxide` / `strip-strong-connection`, `strip-strong-photosynthesis`, `strip-strong-roots`, `strip-strong-stems-and-leaves` (names: section 2). `src/content/map.ts` still lists v1's 4.
   - _From V1:_ the add-patch palette is white, `#ffffcc` (the `patch-beige` token, already the new value) and the Antimoneia sign; `patch-mint` and `patch-lavender` are fixed values with no node. Decide the kinds (and old browser data with mint or lavender patches). The `selected` colour has no node either: the frames mark neither a selected patch nor the pressed "add a patch" cell. The disabled "add a patch" is its text at 50 % opacity.
4. ✅ **Page order:** header, menu band (V1), bar, map, strip, footer. The map still fills the screen height as before.

**Done (2026-12-20):**

- **The bug:** the cause was as guessed. "Add a patch" mode is now a small state machine (`src/map/addMode.ts`, tested in `addMode.test.ts`): only a change of the selection seen in the URL ends it, so the render in which the old patch is still in the URL no longer does.
- **Hogweed view:** patches are drawn inert (no role, tab stop, hover or click; the map pans through them); "add a patch" has `aria-disabled` and its text at 50 %; switching views drops `patch=` and leaves add mode, both ways; `view=hogweed&patch=…` ignores the patch; "See the memory" (`/map?patch=P5`) opens the humans view with P5, and ends add mode.
- **Look:** the action bar has its green outer edges; the info box is 320 × 80 with a 40 px compass and reads "Ruropolis C21, / Sector M34, Zone A / Zoom 2X" (`infoBoxText.place`), then two 80 px zoom cells with 40 px + and −; the side panel's links are white (green on hover), the first participant reads "(patch creator)", dates say "Cycle"; the palette has two swatches and the 80 px Antimonea sign with its label (section 3, "Patch types"); the hogweed strip has its 8 signs in 2 rows.
- **Checked** in Firefox (scripted, BiDi) at 1920 × 1080 and 1280 × 720: with P5 open, "add a patch" closes the panel and opens the palette; a second click closes it; the view switch closes panel and palette and switching back reopens neither; in the hogweed view "add a patch" and patch clicks do nothing and no patch is focusable; the header link opens P5 from add mode and from the hogweed view; an Antimonea patch placed from the palette draws the pink sign on the map and in the panel; Esc closes the panel. All four map frames match except the map art (V5). Lint, format, 149 tests and the build pass.

- **Done when:** the bug is gone; the hogweed view follows section 3; the 4 map frames match at 1920 and 1280 (except the map art, which V5 brings); PR merged into `v2`.

### V5. Map data: the 3 × 3 map

Branch `v2-map-data`, **after V4 is merged** (both touch the map code). **Touches** `scripts/`, `public/map/`, `src/data/patches.geometry.json`, `src/map/` (sizes, zoom, sectors).

1. **Export** the file again (plugin, VP) and check the map ids in section 2. Until this session, the export runs with `--only pages` (V1); V5 runs it without, which needs `hogweedMap` re-pointed first (step 4). The sector A component set already has its node JSON and screenshot (`map-sector-a`), and the map page frames stub its instances.
2. **Export:**
   - Tiles are now component instances: the SVG writer must draw a tile from its main component.
   - The map is 5760×2880 with 9 sectors (open question 7); skip the duplicate `right up`.
   - Labels as before.
3. **Patch ids:** keep them by node id, then by position (the Phase 6 matcher). Print the counts. P5 must still open with its hand-written content.
   - _Abbreviations (2026-12-21):_ nothing to do. The site renames the "Rp" place labels to "Rc" itself (`placeLabel` in `src/content/map.ts`), so they keep working after the re-export while Figma still says "Rp". `src/content/map.test.ts` fails if a label's abbreviation isn't one of the Human Facilities signs'; fix such a case in Figma or in that list.
4. **Hogweed layer:**
   - A tile whose component has a hogweed variant (today only sector A, `338:90778`) is drawn from that variant.
   - Every other sector is generated by the existing rules (`PLAN.md` section 14) and the soil generator, now for 8 sectors.
   - Point `hogweedMap` in `figma-frames.json` at the component sets instead of the deleted `294:63390`.
   - _From V4:_ patch types are `white`, `yellow`, `antimonea` (section 3). The export maps a patch's colour to its type through the `patch-*` tokens. The new map draws Antimonea patches as pink signs, not ellipses, so the patch scanner (`scripts/figma/patches.ts`) must learn to find them.
5. **App:** the map size, zoom steps (1X still fills the viewport), pan limits, the sector under the centre, the info box letter. The store version changes, so old browser data is replaced.
6. **Your review:** screenshots of every new or changed sector in both views, as in Phase 7. Merge after your OK.

- **Done when:** both views show the whole 3 × 3 map; you approve the new sectors' soil; a re-export reproduces the same files byte for byte; PR merged into `v2`.

### V6. Checks and release

Branch `v2-qa`, last, after V2–V5 are merged.

1. **Final Figma pass:** export the file again (plugin, VP), compare every frame with the site, fix what the site has wrong, and add the rest to section 7.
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
Step 0     Step 1 (one at a time)                    Step 2 (side by side)                   Step 3
──────     ──────────────────────                    ─────────────────────                   ──────
 You  ──►  V1 part 1 ──► VP plugin ──► V1 part 2 ─┬─► V2 landing + artifacts ───────────┐
 token     (done)        (you run it   (alone)    ├─► V3 atlas ─────────────────────────┼──► V6 checks
                         in Figma)                └─► V4 map UI ──► V5 map data + review ┘    + release
```

- **Critical path:** V1 part 1 → VP → V1 part 2 → V4 → V5 (including your soil review) → V6. V2 and V3 are shorter and finish while the map is in progress.
- **Side by side:**
  - One worktree per session, e.g. `C:\Work\Hogweed-v2-landing`, `-atlas`, `-map`.
  - Copy `.figma-cache/` into each worktree and run the export `--offline`.
  - The three lanes touch different folders (listed per session).
  - Shared files: `package.json`, `src/routes.tsx`, `src/content/pages.ts`, and generated files under `design/figma/` and `src/data/`. Keep changes to them small. Whoever merges into `v2` second rebases and reruns the export instead of merging generated files by hand.
- **One session at a time instead:** V1 part 1 → VP → V1 part 2 → V4 → V2 → V3 → V5 → V6. This order fixes the bug early and leaves the soil review (V5) until the rest is done.

---

## 7. For the designer: Figma inconsistencies

Found 2026-12-20 (V1 and V6 add to this list). The older ones are in `PLAN.md` section 13; V6 checks which still apply.

| Where         | What                                                                                                                                                                                                                                                                                      | Site                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Map frames    | Your note: "to humans view" shown on the humans view (open question 8). In `214:20988`, `59:5778` and `120:21220` the right bar cell is _named_ "to humans view" but reads "to hogweed view".                                                                                             | Follows the view.                 |
| Cleaning page | The frame `376:35845` is named "artifacts".                                                                                                                                                                                                                                               | Treated as cleaning.              |
| Menu overlay  | ~~Three "back home" texts, two of them at the same position (`380:3920`, `380:3921`).~~ Fixed by the redrawn overlay (one "back home", `376:41255`).                                                                                                                                      | One.                              |
| The whole map | Two `right up` components at the same place (`377:45026`, `336:80706`).                                                                                                                                                                                                                   | One drawn (V5).                   |
| Atlas         | Mother's Tales text is split across text boxes mid-sentence ("…in the Caucasus where" / "where it grows…"); each box repeats a word or two of the one before under a background-coloured rectangle (`373:8341`, `373:8391`, `376:11495`, `376:11497`).                                    | Joined; CSS columns.              |
| Atlas         | [9]: the sentence on stand sizes is garbled across `373:8401` / `373:8625` ("Heracleum spp. can may range in extent…linear to", then "stands or fringes can be found. Heracleum spp. can create stands that may stands that may range…"). (V3)                                            | The EPPO sentence, once.          |
| Atlas         | Typos: "H. sosnoswkyi" (`373:8401`), "270 kg h a−1" (`373:8380`); "ha−1" and "10 m2" without superscripts. (V3)                                                                                                                                                                           | Fixed.                            |
| Atlas         | Part headings in the small text are SemiBold 600, but "[9] Impact on plants." is Bold 700. "[1]Heracleum" and "[4]Biology" have no space (letter spacing stands in for one). First lines are indented with runs of spaces, to x 582, 1320 and 649. (V3)                                   | 600; a space; as drawn.           |
| Atlas         | The three photo cells (`372:8282`–`8284`) are named after a Pexels photo but filled with the background colour. Are photos still meant to be there? If so, the originals are needed (with their Pexels pages, for the licence). (V3)                                                      | Cells with symbols only.          |
| Atlas         | Both "mothers tales" and "Leaves, Stems, and Flowers" are drawn open; the accordion opens one section at a time (open question 2). (V3)                                                                                                                                                   | One at a time.                    |
| Atlas         | "book of cycles" (was "Book of Circles").                                                                                                                                                                                                                                                 | Renamed.                          |
| Footer        | The footer title uses "Constrictor TRIAL" X-Wide Light (`376:40315`), and so does the header component's title (`364:26365`); every other display text uses "Constrictor Var TRIAL". (V1)                                                                                                 | One display font.                 |
| Menu band     | The band (`376:40305`) draws its green grid line as a separate rectangle (`376:40308`) on top of the stadium, not as part of a grid. (V1)                                                                                                                                                 | Drawn as the grid.                |
| Artifacts     | The page's header instance (`376:29351`) sits at y 0, not y 5 like on every other page, so its strip is 5 px higher; its title is overridden to "Constrictor Var TRIAL" 129.49 px with 1 em tracking (others: 129 px, 0.4 em). The atlas title's tracking is 50.31 px (others 51.6). (V1) | Same header everywhere.           |
| Artifacts     | On the artifacts page the cells of rows 3–6 are named "1"…"16" in an order unrelated to their labels ("a.no 23" is named "9"). Only the layer names; the labels are right. (V1)                                                                                                           | Follows the labels.               |
| Home          | The intro text is split by hand across two boxes and the first box's last line is repeated at the start of the second ("…bridge builder’s hand."); a background-coloured rectangle (`365:30055`) covers the repeat. (V1)                                                                  | Joined (V2).                      |
| Home signs    | Caption "groth status" (`364:20412`'s caption, hogweed signs). (V1)                                                                                                                                                                                                                       | "Growth Status".                  |
| Home signs    | Caption "Contaminated Sol" (hogweed signs, Space). (V2)                                                                                                                                                                                                                                   | "Contaminated Soil".              |
| Home signs    | Humans signs, Human Facilities: two signs captioned "Detour Recommended", a cross and a dot; the dot's caption is a copy of the cross's. (V2; fixed after your review, 2026-12-21)                                                                                                        | The dot: "Observation Point".     |
| Home signs    | "Forests (BM)" and "Water logs (WL)" keep v1's abbreviations BM (biomass) and the cistern's place. (V2)                                                                                                                                                                                   | As drawn.                         |
| Home signs    | Humans signs: "Recovering Patch (RP)" and "Recycling Point (RP)" share an abbreviation; so do the map's place labels "Rp-b1", "Rp-b2" (recycling points). (2026-12-21)                                                                                                                    | RC, in the legend and on the map. |
| The whole map | Two different places are both labelled "spc-b1". Some labels use an en dash ("spc–a3", "Rf–A1") where the others use a hyphen, and the block letter is sometimes a capital ("Rf-A3"), sometimes not ("Rf-b3"). (2026-12-21)                                                               | As drawn.                         |
| Home signs    | "Humus Rich Soil" has no hyphen, unlike "Nutrient-Rich Soil" (hogweed signs). (2026-12-21)                                                                                                                                                                                                | "Humus-Rich Soil".                |
| Map           | "map sidebar" (`59:5778`) shows patch P5's panel, but the map doesn't mark P5 (its sector instance has no overrides). (V1)                                                                                                                                                                | Keeps a selected look (V4).       |
| Map           | The tile info box reads "Ruropolis C21, Sector M34, Zone A"; the header reads "Ruropolis C21, Zone M34". Is M34 a sector or a zone? (V1)                                                                                                                                                  | As drawn, each.                   |
| Map           | The add-patch palette labels the sign "Antimonea" (`366:31575`); the sign legends call it "Antimoneia". (V4)                                                                                                                                                                              | "Antimonea" in the palette.       |

---

## 8. Risks

| Risk                                                                                         | Mitigation                                                                                                                       |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Figma rate limits (several multi-day 429s in v1, a 26 h one and the MCP's monthly cap in V1) | The plugin export (VP) needs no API. The REST path stays as a fallback: one `GET file` per run, the export works from the cache. |
| The plugin's JSON differs from the API's in ways the export notices                          | VP checks first on one frame, converts what's missing, and cross-checks against one REST export of the same state.               |
| The design keeps changing while v2 is built                                                  | V6 does a final Figma pass; ids live in `figma-frames.json`; text in `src/content/`.                                             |
| The 3 × 3 map needs more invented soil, and the export must draw component instances         | V5 runs after the UI work and ends with your review, as Phase 7 did.                                                             |
| Long-lived `v2` drifts from `main`                                                           | Nothing else merges into `main` while v2 is open. If a hotfix is needed after all, merge `main` into `v2` straight after.        |
| Three sessions side by side conflict                                                         | Separate folders per lane, small edits to shared files, generated files regenerated, not merged.                                 |
