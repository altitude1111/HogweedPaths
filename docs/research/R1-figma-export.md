# R1. Figma export and map structure

Done 2026-12-12; export rebuilt 2026-12-14 (Phase 6). Figma file `gIJqQXiwLHUeCPnY0vCZRn` ("Hodweed Paths"), last modified 2026-12-13T23:25:52Z. Plugin export added 2026-12-20 (VP).

## How to run

```
npm run figma:import -- <zip>         # the usual way since VP: the plugin's zip, then the export --offline (no API call)
npm run figma:import -- <zip> --raw   # same, rebuilding every node from the plugin's properties (fallback check)
npm run figma:import -- <zip> --no-export              # unpack and compare only
npm run figma:import -- <zip> --compare <file.json>    # compare with this file instead of the newest REST one
npm run figma:export                  # fetch the file, generate everything (1 Tier 1 call, +1 for screenshots)
npm run figma:export -- --no-screens  # same, without asking for page screenshots (exactly 1 call)
npm run figma:export -- --offline     # regenerate from .figma-cache/ only, no API calls
npm run figma:export -- --reuse-file  # use the cached file; only try the screenshots again
npm run figma:export -- --only pages  # everything but the map (with --offline too; the import passes it on)
```

`figma:export` without `--offline` needs `FIGMA_TOKEN` and `FIGMA_FILE_KEY` in `.env.local`; the import needs neither. Node 22.18+ (runs the TypeScript directly). Afterwards, read the change summary it prints, look at `git diff --stat`, and commit.

Node ids come from **`scripts/figma-frames.json`** (the only hand-edited file). If a frame is replaced in Figma, the export stops, lists the missing ids and every top-level node on the page, and writes nothing. Exceptions, each printed as a warning on every run: an illustration whose node is gone keeps its committed file; screenshots that can't be rendered keep the committed ones; a home frame whose sign legend can't be read keeps `home-signs.json` and every `sign-*` drawing as committed; and a colour token can be a fixed value with the reason it has no node (`{ "value", "gone" }`).

`--only pages` (since PLAN-v2 V1, 2026-12-20) skips the map: `public/map/*`, `patches.geometry.json` and the map's two node files stay as committed, and the map's ids aren't checked. Needed until V5, because the hogweed map frame is gone. `frames` in the config lists frames that aren't pages (symbol sets, the sector A component set): they get node JSON and a screenshot. New top-level nodes that are not listed are reported so they can be added to `pages` or `ignoredTopLevel`.

## Plugin export (since VP, 2026-12-20)

Figma's REST limits stopped the export for a day or more after one or two calls (PLAN-v2.md, section 2). So the file now comes from a **development plugin** run in the Figma desktop app, which has no rate limit. It needs no publishing and no payment, and it only reads the file. How to install and run it: README, "Updating from Figma".

**What the plugin saves** (`figma-plugin/code.js`; `ui.html` packs one zip, deflated, with `export.json` listing what's inside):

| Entry              | What                                                                                                                                                                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rest/<id>.json`   | Each top-level node of the page from `exportAsync({ format: 'JSON_REST_V1' })`. This is the REST `GET file nodes` response for that node, **without** `geometry=paths`.                                                                                                                              |
| `raw/<id>.json`    | The same node tree as plugin properties: `relativeTransform`, `absoluteTransform`, `width`/`height`, `fillGeometry`/`strokeGeometry`, and every field the export reads (paints, strokes, corners, text segments, `componentId`…).                                                                    |
| `screens/<id>.jpg` | A 1× screenshot of each top-level frame, group, section or component on the page. JPG when the frame has an opaque background (the committed screenshots are JPG, and a 1920 × 10000 PNG is large); otherwise `.png`, since JPG turns transparency white and the white symbol frames came out blank. |
| `images/<hash>.*`  | The original bytes of every image fill (the atlas photos, for V3). The hash is the plugin's `imageHash`, which is the REST `imageRef`.                                                                                                                                                               |

It exports one page (Page 1 by default), not the whole file: the "arch" page isn't used. One illustration in the config, `mothers-tales-loop` (`165:2`), lives on "arch". It keeps its committed SVG, with the usual warning, until V3 removes it.

**The import** (`scripts/figma-import.ts`, conversion in `scripts/figma/plugin.ts`) builds `.figma-cache/file.json` in the REST shape and runs the export `--offline`:

- Each node comes from `JSON_REST_V1`, plus the four keys `geometry=paths` would add, taken from the plugin's properties. If `JSON_REST_V1` failed for a node (or with `--raw`), the node is rebuilt from the plugin's properties instead. The report says which nodes came from where and which keys were added.
- **`relativeTransform`:** REST's is relative to the direct parent, groups included. The plugin's skips groups and boolean operations. Under those it is recomputed from the two absolute transforms; elsewhere the plugin's own value is used.
- **Paths:** REST writes numbers like C's `%g` (6 significant digits, `1.81544e-12`) with no space after a command letter. Plugin paths are rewritten the same way.
- **Text** has no fill geometry (REST gives none) but keeps its stroke outlines, which REST also gives. **Groups** have no geometry.
- **Version and date:** a plugin can't read the file's `version` or `lastModified`, so `version` is `"plugin"` and `lastModified` is the export time. If the document is unchanged since the last import (same hash), the earlier `lastModified` is kept, so a repeat import changes no generated file.
- Screenshots go where the export looks for them (`.figma-cache/renders/<revision>/`), so `design/figma/screens/` is updated for the frames in `pages`. Images go to `.figma-cache/images/`.
- Before a REST file in the cache is replaced, it is kept as `.figma-cache/file-rest-<lastModified>.json`. Each import compares its result with the newest of these, field by field, for the fields the export reads. Differences can be design changes made since.

**The fallback (rebuilt nodes)** carries only the fields the export reads, so the committed node JSON is shorter. Two things it can't match: `fontPostScriptName` (not in the plugin API), and a mixed-style text's base `style`. REST uses the text's default style, which in 22 of 57 such texts on the 2026-12-13 file is used by no character at all; the fallback takes the most used one. The "auto" line height isn't in the plugin API either. It is a constant per font family (Inter Display 1.21, Constrictor 1.2), taken from the newest REST file. For a family that file doesn't know, it is measured on the largest single-line text box, which Figma rounds to whole pixels, or else 1.2.

**Checked 2026-12-20, without Figma** (the MCP's monthly limit was used up, so `JSON_REST_V1` couldn't be tried on the real file):

- The typings that ship with the plugin API confirm `JSON_REST_V1` returns the REST `GET file nodes` response. The plugin API's `relativeTransform` skips groups (typings, `relativeTransform`).
- `scripts/figma/plugin-code.test.ts` runs `code.js` itself against a mock `figma` global, and `zip.test.ts` runs the zip writer from `ui.html`.
- **Full-scale simulation:** a script turned the 2026-12-13 REST file into a plugin zip: geometry removed from the `JSON_REST_V1` parts; raw trees with plugin-style transforms, float32 path numbers and text segments. `npm run figma:import` on it reproduced **every generated file byte for byte** except the version and date lines. With `--raw` it did the same for the SVGs, patches, signs and tokens; only the node JSON and `text-styles.json` changed, for the reasons above.

**First real run (2026-12-20 22:52**, file as of that evening; the page is now named "work"). 27 s in Figma, a 32 MB zip, 19,746 nodes, no property read failed.

- `JSON_REST_V1` worked for all 32 top-level nodes. As expected, it lacked exactly `fillGeometry`, `strokeGeometry`, `relativeTransform` and `size`; the import added them to all 19,734 of its nodes, and every node had a plugin twin.
- Compared with the 2026-12-13 REST file on the 3,636 nodes whose size and place haven't changed: `strokeGeometry` is byte-identical on all of them, so the path rewrite matches REST exactly. `relativeTransform` differs by at most 2⁻¹⁰ (float32 rounding) on 964. `fillGeometry` differs on 275, where REST gives `[]` and the plugin an outline. REST has no consistent rule here: on the 2026-12-13 file, 4,623 nodes have fills but no fill geometry, and 1,496 the reverse.
- **Neither difference reaches the drawings:** every one of the 1,864 unchanged leaf nodes (1,439 vectors, 156 rectangles, 269 ellipses) draws to the same SVG, after SVGO, from both files.
- No image fills: the three `pexels-…` rectangles in the atlas are solid fills now, so the photos have to come from the designer (V3).
- The export then stopped on the ids `figma-frames.json` still lists from the old frames, and wrote nothing. Updating the config is V1 part 2.

**The cross-check** (PLAN-v2.md, VP step 4) needs one REST `GET file` of the same state. Run the plugin, then right away `npm run figma:export -- --no-screens` (one API call) and commit or stash the generated files. Then run `npm run figma:import -- <zip>`. The comparison must show no differences beyond rounding, and `git diff` only the version and date lines.

## No render endpoint (since Phase 6)

On 2026-12-14 Figma's render endpoint (`GET /v1/images`) answered 429 with `Retry-After` ≈ 81 hours. So the export no longer renders any SVG. It fetches the file once with `geometry=paths` (about 29 MB) and draws every SVG itself (`scripts/figma/draw.ts`):

- Each node has `relativeTransform` (relative to its direct parent, groups included), `size`, `fillGeometry` and `strokeGeometry`. Rectangles, frames and full ellipses become `<rect>` / `<ellipse>` (corner radius clamped to half the side); everything else becomes paths from the geometry. Strokes are drawn as filled outlines from `strokeGeometry`.
- `INSIDE` / `OUTSIDE` strokes come back from the API as **centred strokes of double width**: the writer clips them to the shape (inside) or to the box minus the shape (outside). For primitives it insets or outsets by half the weight instead.
- Frames: fills, then children (clipped if `clipsContent`), then strokes on top. Node opacity becomes `<g opacity>`, paint opacity `fill-opacity`.
- A rotated root (the strip signs are rotated −90°) keeps its rotation; the drawing is moved so its box starts at 0, 0.
- Anything the writer can't draw faithfully **fails loudly** with the node id: gradients and image paints, blend modes, effects, masks, unknown node types, and text where text isn't allowed (`text: 'error'` for the map layers; place labels stay in React). Illustrations may hold text: it becomes `<text>` with the page fonts' CSS variables.
- SVGO (`scripts/figma/svg.ts`) then optimises the result.

Checked against the old rendered `base.svg` at overview and at 1:1 in sector B: same line weights, hatching and arrows. The only differences are design changes made since (new symbols in sector B; market dots replaced by 8 × 8 squares).

Screenshots of the pages still use the render endpoint, in one batched call. They are optional: on a 429 the export prints `Retry-After` and keeps the committed screenshots.

## Rate limits

Source: developers.figma.com/docs/rest-api/rate-limits (in effect since 2025-11-17). GET file, GET file nodes and GET image (render) are **Tier 1**. The limit depends on the plan the **file** lives in and the token owner's seat:

| Seat          | Starter                                         | Professional | Organization |
| ------------- | ----------------------------------------------- | ------------ | ------------ |
| Dev / Full    | 10/min                                          | 15/min       | 20/min       |
| View / Collab | up to 20/month (the page also mentions 6/month) | same         | same         |

A run costs 1 call for the file plus 1 optional screenshot call. A 429 prints `Retry-After` and whether the seat is "low" (View/Collab) or "high" (Dev/Full). The call summary at the end lists every call.

Figma's `version` id does **not** change on ordinary edits (it only advances with saved versions); `lastModified` does. The cache and the change summary key on `lastModified`.

## Frame list

The file has two pages. **Page 1** is the live design. **"arch"** holds the older home variants (`212:4468`, `166:1316`), slides 1–10, the A4 poster and the loose Atlas text blocks; none of it is exported.

| Slug                           | Node                                  | Size       | Route                           |
| ------------------------------ | ------------------------------------- | ---------- | ------------------------------- |
| home-humans-signs              | `214:28275`                           | 1920×13512 | `/` (humans signs)              |
| home-hogweed-signs             | `214:28969`                           | 1920×11051 | `/` (hogweed signs)             |
| atlas                          | `124:31067`                           | 1920×1866  | `/atlas`                        |
| mothers-tales                  | `132:33650`                           | 1920×2969  | `/atlas/mothers-tales`          |
| map-humans                     | `214:20988`                           | 1920×1988  | `/map`                          |
| map                            | `59:5778`                             | 1920×1988  | `/map?patch=P5`                 |
| map-add-patch                  | `120:21220`                           | 1920×1988  | `/map`, add-patch mode          |
| map-hogweed                    | `214:29647`                           | 1920×1977  | `/map?view=hogweed`             |
| artifacts                      | `132:34713`                           | 1920×1910  | `/artifacts`                    |
| cleaning, answers, zone-status | `132:34965`, `132:35153`, `132:35286` | 1920×914   | "page in development"           |
| the whole map                  | `96:6965`                             | 5761×1920  | humans base layer, place labels |
| the whole map hogweed          | `294:63390`                           | 5761×1920  | hogweed base layer (sector A)   |

The legend frame and the icon set are gone from Figma and from the export. The old home frame `214:14255` is gone too: 34 home illustrations (motifs, symbol column, grid cells) keep their committed files. The 8 conditions-strip signs are exported as illustrations (`strip-*.svg`). Loose texts next to the map frames are listed in `ignoredTopLevel`.

## Home sign legends (since Phase 8)

The two home frames each show one signs panel open. `scripts/figma/legend.ts` reads it by type, size and position, since nothing is named consistently: the two sign tile titles are the only 50–100 px texts alone in their row; the open one is followed by 32 px section headings; every 18 px text in its panel is a caption, and every other visible node belongs to the nearest caption under it in the same column (a sign may be several loose nodes; a group that holds text is opened up, one without text stays one drawing). A drawing without a caption or a caption without a drawing stops the export. Each sign is drawn through a stand-in frame (`signRoot()`) so that its painted bounds start at (0, 0).

## Map structure

"The whole map" is 3 columns × 2 rows of 1920×960 tiles. Each tile is a **sector**:

|       | col 1                   | col 2                     | col 3                    |
| ----- | ----------------------- | ------------------------- | ------------------------ |
| row 1 | M34 – A (`left up`)     | M34 – B (`centre up`)     | M34 – C (`right up`)     |
| row 2 | M34 – D (`left centre`) | M34 – E (`centre centre`) | M34 – F (`right centre`) |

Sectors are named **by position**: several tiles' info boxes now say "Patch M34 – A" (copied boxes), so the text can't be trusted. All six belong to "Ruropolis C21, Zone M34". The frame also holds three "down" tiles below y = 1920 (outside the frame) and a second "right up" tile hidden under the first; the export skips all four.

Each tile: a grey background, a 40 px grid (`grid v` / `grid h`, stroke `#dae0e5`), zone outlines, forest and water hatching, symbols, arrows, place labels and an info box (320×160). Info boxes, patches and place labels are left out of `base.svg`: the app draws them. An info box can sit inside a "grid h" group: the export removes the largest box-sized ancestor of the info text, not the group.

### Which symbols are patches

**Layer names cannot be trusted** ("hogweed S" is used for patches _and_ other symbols). The export classifies by shape (`scripts/figma/patches.ts`): a circular frame (corner radius = half the width) with a stroke and exactly one filled, centred ellipse = active patch; a lone filled 12–20 px circle = cleaned patch. Sizes: 40 px = `1x`, 80 px = `4x`, 160 px = `8x`. The kind (white / beige / mint / lavender) is read from the dot colour.

The "super patch" sign (a filled circular frame with a dot) matches the active-patch rule and is drawn as a normal ring by the app.

Result (2026-12-13 file): **176 patches**, 139 active and 37 cleaned.

### Patch ids

Ids are labels like `P5`, stored with the Figma node id in `patches.geometry.json`. Priority:

1. a layer named `P7` in Figma;
2. a `p5` place label on the whole map, pinned to the patch under its box;
3. the previous export's id for the same **node id**;
4. the previous export's id for a patch at the **same position** (centre within ±4 px), same size and status: this keeps ids when the designer rebuilds a tile;
5. the lowest free number, in reading order (sector A–F, top to bottom, left to right).

Ids of removed patches are not reused. The export prints how many ids came from each rule. When the tiles were rebuilt for Phase 6, 146 ids were kept by node id, 25 by position and 5 were new. **P5 = node `294:72610`**, the 80 px patch at (560, 720) in sector A (was `96:9645`).

### Place labels

Place labels (`oak trees alley`, `SPC-A1…A3`, `RF-A1…A5`, `p5`…) now live on the whole map itself, in sectors A and B: 22 of them. A label is a frame filled with the tile background holding exactly one text. They are exported as `labels` in `patches.geometry.json` with their text, centre, text size and **box** (the frame), and drawn by `MapLabels` in the humans view only. The map page frames use different label texts in places (`CLF-A2` where the whole map says `RF-A3`); the whole map wins.

## Hogweed map

`public/map/hogweed.svg` is the base layer of the hogweed view (`scripts/figma/hogweed.ts`).

- **Designer tiles:** a 1920 × 960 frame inside "the whole map hogweed" (`294:63390`) that holds at least 50 small soil dots is a finished sector. Today only sector A (`294:78312`, inside the `focus` frame). It is drawn verbatim, without its patches, info box and labels. It still has the designer's deletions (P7 at (1060, 260) is not in it) and 8 "dry soil" frames.
- **Generated tiles (B–F):** the humans tile, transformed symbol by symbol. `classify()` recognises each symbol by shape, then `RULES` keep it (background, grid, outlines, patches, recovering / dried patches, antimoneia), remove it (biodiversity signs, cleaned patches, observation spots, paths, labels, info box, agricultural area content), turn it into another (infertile → dried patch, facility → 40 px obstruction squares, biomass / water → obstruction area, agricultural area → nutrient-rich soil) or recurse into groups.
- A symbol no rule knows **stops the export** with its type, name, id, position and size, and points at `scripts/figma/hogweed.ts`.
- **Soil (Phase 7, `scripts/figma/soil.ts`):** generated over the whole map at once on the 40-unit lattice, from what each sector holds: symbols (patches and obstruction squares: bare, with a blank ring around them), obstruction areas (bare) and farmland (nutrient-rich on every cell). The designer's sectors are read back (`readDesignedTile()`: dots by colour, dry cells, areas, symbols) and kept as they are; their fair and nutrient-rich clusters that touch a border are continued into the generated neighbour. The rules and the tuning numbers (`TUNING`) are in the file's header; every random choice is a hash of a whole-map cell or block, so a re-export gives the same `hogweed.svg` byte for byte and a change on the humans map only moves soil near it. Generated dots are drawn as one path per colour per sector (a circle each would double the file).
- A dot colour the soil doesn't know in a designer tile also stops the export.

The export prints, per sector, whether it was drawn or generated, a census of the symbol rules, and a soil summary (dots per type, blank share, dotted share next to symbols and elsewhere, cluster sizes). For a designer tile it lists the patches on the humans map that are missing from it, and it runs the generator on that sector's humans tile as a tuning check (printed only, never drawn).

## Outputs (all generated, never edit by hand)

| File                                           | What                                                                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `public/map/base.svg`                          | Humans view base layer, without patches, info boxes and labels. 97 KB, 854 elements, 5761×1920 viewBox.                                                |
| `public/map/hogweed.svg`                       | Hogweed view base layer, with soil in every sector. 183 KB, 1087 elements.                                                                             |
| `src/data/patches.geometry.json`               | Map size, sectors, patches (id, figmaId, centre, diameter, size, status, kind, zone, sector), place labels with boxes.                                 |
| `src/assets/svg/illustrations/*.svg`           | 87 illustrations: 12 strip signs, 8 artifact symbols, 8 gallery symbols, 54 home signs (`sign-*`) and 5 v1 drawings whose nodes are gone (kept).       |
| `src/data/home-signs.json`                     | The two home sign legends: title, panel height, section headings, each sign's caption and place (Phase 8).                                             |
| `src/styles/tokens.css`                        | `--figma-color-*` and `--figma-text-<role>-*` read from specific nodes (see `tokens` in the config).                                                   |
| `design/figma/nodes/*.json`                    | Pruned node JSON per frame (7.6 MB). Instances of map components and copies of whole-map tiles keep only what differs; hidden layers keep no children. |
| `design/figma/screens/*`                       | A 1× screenshot of every page and frame in the config (22 MB): JPG, or PNG for frames without a background. From the plugin export of 2026-12-20.      |
| `design/figma/text-styles.json`, `colors.json` | Every text style and colour in use, with counts and sample node ids.                                                                                   |
| `design/figma/manifest.json`                   | File revision, frame hashes, asset hashes, patch count: the baseline for the next change summary.                                                      |

Raw Figma data lives in `.figma-cache/` (gitignored, about 30 MB): `file.json` (from the API or the plugin import), `file-rest-*.json` (earlier REST files, kept as references), `renders/` (screenshots), `images/` (image fills from the plugin) and `plugin-test/` (test runs).

## Design tokens and fonts

- **Body font: Inter Display** (Inter's display optical size), not plain Inter. Weights 400, 500, 600, 700.
- **Headings: "Constrictor Var TRIAL"**, weight 300, uppercase. Page titles are 129.5 px; their letter spacing differs per title so the word fills the 1835 px width. In CSS that is justification, not a fixed letter spacing.
- Colours: background `#c2c7cc` (was `#bdc2c7` until 2026-12-13), lines `#ffffff`, accent `#47b274`, accent-dark `#3d9964`, map grid `#dae0e5`, selected `#caced2`, patch types `#ffffff` / `#fef4e5` / `#e5fffb` / `#eae5ff`.
- Token sources were re-pointed in Phase 6 because their old nodes were deleted with the old home and legend frames. Value changes that came with it: `symbol-caption` 24 → 18 px, `map-info` 14 → 12 px.
- Line heights are exported as the ratio Figma rendered, even where Figma says "auto", so a substitute font does not shift the layout.

## Open points

1. The token owner's seat type is unknown. If the export ever hits a 429 with limit type "low", the token belongs to a View/Collab seat and the monthly cap applies: use `--no-screens`, `--reuse-file` or `--offline`.
2. ~~"Ruropolis S18" vs "C21"~~: C21 is correct (answered 2026-12-12).
3. The patch "kind" colours are only defined by the palette swatches.
4. `npm audit` reports 3 moderate advisories in `css-what` (via SVGO, a dev dependency used only on our own SVGs). Accepted.
