# R1. Figma export and map structure

Done 2026-12-12. Figma file `gIJqQXiwLHUeCPnY0vCZRn` ("Hodweed Paths"), last modified 2026-12-12T17:26:24Z.

## How to run

```
npm run figma:export                  # fetch, render, regenerate everything (≤ 3 Tier 1 calls)
npm run figma:export -- --offline     # regenerate from .figma-cache/ only, no API calls
npm run figma:export -- --reuse-file  # skip GET file, render only what is missing
npm run figma:export -- --force       # render again even if the file is unchanged
```

Needs `FIGMA_TOKEN` and `FIGMA_FILE_KEY` in `.env.local`. Node 22.18+ (runs the TypeScript directly). Afterwards, read the change summary it prints, look at `git diff --stat`, and commit.

Node ids come from **`scripts/figma-frames.json`** (the only hand-edited file). If a frame is replaced in Figma, the export stops, lists the missing ids and every top-level node on Page 1, and writes nothing. New top-level nodes that are not listed are reported so they can be added to `pages` or `ignoredTopLevel`.

## Rate limits

Source: developers.figma.com/docs/rest-api/rate-limits (in effect since 2025-11-17). GET file, GET file nodes and GET image (render) are **Tier 1**. The limit depends on the plan the **file** lives in and the token owner's seat:

| Seat          | Starter                                         | Professional | Organization |
| ------------- | ----------------------------------------------- | ------------ | ------------ |
| Dev / Full    | 10/min                                          | 15/min       | 20/min       |
| View / Collab | up to 20/month (the page also mentions 6/month) | same         | same         |

The seat type of the token owner was not checked. The export is built for the worst case: 1 call for the file, 1 SVG render call, 1 screenshot call per run, all batched. Renders are cached in `.figma-cache/renders/<version>-<lastModified>/`, so a rerun against an unchanged file costs one call. A 429 prints `Retry-After` and whether the seat is "low" (View/Collab) or "high" (Dev/Full).

Figma's `version` id does **not** change on ordinary edits (it only advances with saved versions); `lastModified` does. The cache and the change summary key on `lastModified`.

## Frame list (settled)

The file has two pages. **Page 1** is the live design. **"arch"** holds the older home variants (`212:4468`, `166:1316`), slides 1–10, the A4 poster and the loose Atlas text blocks ("[2] Morphology." etc.); none of it is exported.

| Slug                           | Node                                  | Size                   | Route                  |
| ------------------------------ | ------------------------------------- | ---------------------- | ---------------------- |
| home                           | `214:14255`                           | 1920×20616 (was 11413) | `/`                    |
| atlas                          | `124:31067`                           | 1920×1866              | `/atlas`               |
| mothers-tales                  | `132:33650`                           | 1920×2946              | `/atlas/mothers-tales` |
| map                            | `59:5778`                             | 1920×1503              | `/map`                 |
| map-add-patch                  | `120:21220`                           | 1920×1504              | `/map`, add-patch mode |
| artifacts                      | `132:34713`                           | 1920×1910              | `/artifacts`           |
| cleaning, answers, zone-status | `132:34965`, `132:35153`, `132:35286` | 1920×914               | "page in development"  |
| the whole map                  | `96:6965`                             | 5761×1920              | map artwork            |
| legend                         | `111:13443`                           | 927×955                | icon source            |

Changes from the plan:

- The "map, panel scrolled" frame (`121:24389`) no longer exists. The side panel in `map` is one tall column (date, General, Participants, Artifacts, Memories, Messages) that scrolls inside the 960 px viewport.
- The legend copy is now `214:18474` (ignored). `node-id=214-15182` from the original link does not exist.
- Home has grown: three circle motifs, intro text, nav tiles, "hogweed signs" / "humans signs" sections, a symbol column with captions, an artifacts strip and a 4×4 grid of 320 px map cells with labels. Some of it looks unfinished (one grid cell is out of line, the artifacts rectangles overlap). Loose copies of artifacts tiles sit next to it on the canvas (listed in `ignoredTopLevel`).

## Map structure

"The whole map" is 3 columns × 2 rows of 1920×960 tiles. Each tile is a **sector**, named in its baked-in info box:

|       | col 1                   | col 2                     | col 3                    |
| ----- | ----------------------- | ------------------------- | ------------------------ |
| row 1 | M34 – A (`left up`)     | M34 – B (`centre up`)     | M34 – C (`right up`)     |
| row 2 | M34 – D (`left centre`) | M34 – E (`centre centre`) | M34 – F (`right centre`) |

All six belong to "Ruropolis C21, Zone M34". (The page headers say "Ruropolis **S18**", which is wrong: C21 is correct, and the designer will fix the headers in Figma.) The frame also holds three "down" tiles below y = 1920 (clipped, never seen) and a second "right up" tile hidden under the first; the export skips all four.

Each tile: a grey background, a 40 px grid (`grid v` / `grid h`, stroke `#dae0e5`), zone outlines ("plan"), forest and water hatching ("nature" / "water"), symbols, arrows, and an info box (`legend A`, 320×160: zone, sector, "Zoom 2X", compass). The info boxes are removed from `base.svg`: Phase 3 rebuilds them as UI.

### Which symbols are patches

Legend (`111:13443`) meanings, matched to what the map uses:

| Legend text                                                                                         | Shape                                       | Clickable              |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------- |
| hogweed patch (P-N)                                                                                 | circle with a centred dot, 40 / 80 / 160 px | **yes**, active patch  |
| cleaned patch needed a follow up                                                                    | solid dot, 16 px                            | **yes**, cleaned patch |
| biodiversity recovery                                                                               | circle with an umbel (3 strokes)            | no                     |
| learning centre                                                                                     | circle with a half-disc                     | no                     |
| spot where the patch was detected                                                                   | small X (`p` groups)                        | no                     |
| paths                                                                                               | arrow                                       | no                     |
| supply market, production centre, recycling, community living facility, non-living community centre | squares, triangles, crosses                 | no                     |
| forest, river                                                                                       | horizontal / vertical hatching              | no                     |

**Layer names cannot be trusted**: "hogweed S" is used for active patches _and_ for the umbel and half-disc symbols. The export classifies by shape (`scripts/figma/patches.ts`): a circular frame (corner radius = half the width) with a stroke and exactly one filled, centred ellipse = active; a lone filled 12–20 px circle directly in a tile = cleaned.

Result: **181 patches**, 141 active (1x: 117, 4x: 17, 8x: 7) and 40 cleaned. Sizes follow the add-patch palette: 40 px = `1x` (<10 m²), 80 px = `4x` (<100 m²), 160 px = `8x` (<500 m²). All are white. The kind (white / beige / mint / lavender) is read from the dot colour, so coloured patches drawn in Figma later will come through.

### Patch ids

Ids are labels like `P5`, stored with the Figma node id in `patches.geometry.json` so they survive re-exports. Priority: a layer named `P7` in Figma; then a `p5` label drawn next to the patch in the map page design; then the id from the previous export; then the lowest free number, in reading order (sector A–F, top to bottom, left to right). Ids of removed patches are not reused. **P5 = node `96:9645`**, the 80 px patch at (560, 720) in sector A, which is the one selected in the design.

If the designer wants to fix an id, renaming the layer to `P12` is enough.

### Design view details (for Phase 3)

- The `map` page shows the map at "Zoom 2X": one sector at 1:1 in a 1920×960 viewport, with the 401 px side panel over its right edge.
- Selected patch: the ring gets a `#caced2` fill.
- The map page design has **place labels** that the whole map lacks: `p5`, `oak trees alley`, `spc-a1…a3`, `CLF–A1…A3` (sector A only). They are exported as `labels` in `patches.geometry.json` (text, centre, size), styled as `--figma-text-map-label-*`.
- The add-patch palette sits inside the add-patch page's map tile (`120:24362`): sizes 40/80/160 px with captions "1x <10m", "4x <100m", "8x <500m", then four 40 px colour swatches (white, beige, mint, lavender).

## Outputs (all generated, never edit by hand)

| File                                           | What                                                                                                                                          |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/map/base.svg`                          | Map without patches and info boxes. 44 KB after SVGO, 5761×1920 viewBox.                                                                      |
| `src/data/patches.geometry.json`               | Map size, sectors, 181 patches (id, figmaId, centre x/y, diameter, size, status, kind, zone, sector), place labels.                           |
| `src/assets/svg/icons/*.svg`                   | 13 legend symbols; white is replaced by `currentColor`.                                                                                       |
| `src/assets/svg/illustrations/*.svg`           | 35 page illustrations: home motifs, symbol column (without captions), home grid cells, Mother's Tales loop.                                   |
| `src/styles/tokens.css`                        | `--figma-color-*` and `--figma-text-<role>-*` read from specific nodes (see `tokens` in the config).                                          |
| `design/figma/nodes/*.json`                    | Pruned node JSON per frame (3.8 MB). Map tiles copied into the map pages keep only what differs from the whole map.                           |
| `design/figma/screens/*.jpg`                   | Screenshots of the pages and legend at 1×, for side-by-side checks (8.4 MB). Figma caps renders at 16384 px, so home comes out at 1526×16384. |
| `design/figma/text-styles.json`, `colors.json` | Every text style and colour in use, with counts and sample node ids.                                                                          |
| `design/figma/manifest.json`                   | File revision, frame hashes, asset hashes, patch count: the baseline for the next change summary.                                             |

Raw API responses live in `.figma-cache/` (gitignored, about 10 MB).

## Design tokens and fonts

- **Body font: Inter Display** (Inter's display optical size), not plain Inter. Weights 400, 500, 600, 700.
- **Headings: "Constrictor Var TRIAL"**, weight 300, uppercase, not italic in the data (the Figma render looks like a wide italic serif). Page titles are 129.5 px; their letter spacing differs per title (51.8 px for "hogweed paths", 186 px for "answers") so the word fills the 1835 px width. In CSS that is justification, not a fixed letter spacing.
- Colours: background `#bdc2c7`, lines `#ffffff`, accent `#47b274`, accent-dark `#3d9964` (some "887:56" counters and nav tile borders), map grid `#dae0e5`, selected `#caced2`, patch types `#ffffff` / `#fef4e5` / `#e5fffb` / `#eae5ff`.
- Line heights are exported as the ratio Figma rendered, even where Figma says "auto", so a substitute font does not shift the layout.

## Open points

1. The token owner's seat type is unknown. If the export ever hits a 429 with limit type "low", the token belongs to a View/Collab seat and the monthly cap applies: rerun with `--reuse-file` or `--offline` where possible.
2. ~~"Ruropolis S18" vs "C21"~~: C21 is correct (answered 2026-12-12); the designer will update the headers in Figma.
3. Home bottom section (4×4 grid, artifacts strip) looks unfinished. Ask before building it in Phase 2.
4. The patch "kind" colours are only defined by the palette swatches. How a coloured patch looks on the map (coloured dot, ring or fill) isn't drawn anywhere yet; Phase 4 needs a decision.
5. `npm audit` reports 3 moderate advisories in `css-what` (via SVGO, a dev dependency used only on our own Figma SVGs). Accepted.
