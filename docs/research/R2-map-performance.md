# R2. Map performance check

Done 2026-12-12. Throwaway demo: `docs/research/r2-demo/` (dev server only, not in the build).

## Recommendation

**Render the base layer as an SVG `<image href="map/base.svg">` inside the one map `<svg>`, with the patch layer as React-rendered SVG next to it, both inside a `<g>` that d3-zoom transforms.** No PNG fallback is needed.

- The map is small: `base.svg` is 44 KB and about 450 elements, plus 181 patches. Every approach tested was smooth.
- `<image>` keeps the plan's single coordinate system (patches, labels, hit-testing and "fly to" all use map coordinates). It keeps 450 static nodes out of the React tree, and it stays sharp at 8X.
- It was faster than inline SVG in every browser, especially while zooming.
- **Phase 3 rule:** apply the zoom transform to the `<g>` through a ref in the d3-zoom handler. Don't put the transform in React state; re-rendering 181 patches every frame is the one thing that could make this slow. Update the zoom level in the info box from the same handler, or on zoom end.
- **Escape hatch, if a demo machine ever stutters:** move the map into an HTML wrapper moved with a CSS transform, with `will-change: transform` only while a gesture runs (mode `css-layer` in the demo). It was the fastest everywhere. The cost: the map is slightly blurry during a zoom gesture and sharpens when the gesture ends. It is a change inside the map component only.
- **Drop the 2× PNG fallback.** It was no faster in Chrome or Firefox, slower in WebKit, slow to load, and blurry past 4X.

## What was tested

The same page in 5 modes, all using d3-zoom with the real 181 patches, the place labels, a 401 px side panel over the map and a 1920×960 map viewport:

| Mode        | Base layer                                                                 |
| ----------- | -------------------------------------------------------------------------- |
| `inline`    | `base.svg` markup inlined into the map `<svg>`                             |
| `image`     | `<image href=base.svg>` inside the map `<svg>`                             |
| `raster`    | `<image>` of a 2× PNG raster (11522×3840)                                  |
| `css`       | HTML `<img>` plus a patch `<svg>`, moved with a CSS transform              |
| `css-layer` | as `css`, with `will-change: transform` (a GPU layer) during gestures only |

Each run drives d3-zoom once per frame through 5 scenarios: pan at 2X (design view), pan at 4X, pan at 1X, a zoom sweep 1X → 8X → 1X, and a "fly to patch".

The browsers were the installed Chrome, Edge and Firefox, each with a fresh profile, plus Playwright's WebKit as a rough stand-in for Safari. Chrome and Edge refuse remote debugging on this machine (admin policy). So each browser was opened normally at `?auto=…`; the page benchmarks itself and posts the results to a local collector.

**Machine:** Radeon RX 9070, a 2560×1440 screen at 170 Hz, 100% scaling. This is far faster than a typical demo laptop. To make up for that, the runs also used:

- **Uncapped frame rate** (`--disable-gpu-vsync --disable-frame-rate-limit`; Firefox `layout.frame_rate=0`), so fps shows the real per-frame cost instead of the display rate.
- Software rendering (`--disable-gpu`).
- DPR 2 (with a 1280×640 viewport, so it fits the screen).
- 2,000 patches.

## Results

At the display's normal rate (170 Hz; WebKit 60 Hz), every mode in every browser kept the full frame rate. The only exception was Edge `inline`, with 1.7% slow frames when panning and a p95 of 11.7 ms in the zoom sweep.

Uncapped, worst scenario (zoom sweep): fps / p95 frame time in ms. Higher fps is better. 60 fps needs a p95 under 16.7 ms.

| Run                   | inline    | image      | raster     | css        | css-layer  |
| --------------------- | --------- | ---------- | ---------- | ---------- | ---------- |
| Chrome, GPU           | 892 / 2.2 | 1461 / 0.8 | 1756 / 0.7 | 1883 / 0.7 | 2715 / 0.5 |
| Chrome, software      | 428 / 3.6 | 527 / 2.5  | 369 / 6.1  | 599 / 2.3  | 3027 / 0.5 |
| Chrome, DPR 2         | 747 / 2.5 | 1359 / 0.9 | 1565 / 0.8 | 1917 / 0.6 | 2455 / 0.6 |
| Chrome, 2,000 patches | 378 / 3.8 | 452 / 2.8  | –          | 970 / 1.8  | –          |
| Edge, GPU             | 206 / 8.8 | 312 / 16.1 | 1471 / 0.8 | 316 / 16.6 | 1279 / 1.0 |
| Firefox, GPU          | 409 / 4.9 | 672 / 2.2  | 1072 / 1.9 | 663 / 2.2  | 935 / 2.0  |
| Firefox, DPR 2        | 240 / 8.7 | 587 / 4.0  | 611 / 4.1  | 594 / 4.4  | 618 / 3.8  |

- **Load:** all vector modes are ready in under 40 ms. `raster` took 300–1000 ms (here the PNG is drawn in the browser; a real 2× PNG would instead be a multi-MB download).
- **Edge** costs more per frame than Chrome for vector content when uncapped, even though they share an engine. This was reproducible over 2 runs. At its real display rate it was still smooth in every mode except `inline`. Edge is the browser to try first on a weak demo machine.
- **Sharpness:** `image` and `inline` are re-rasterised at every zoom level and stay sharp at 8X. `raster` is soft past 4X.

## Not covered

- Safari on a Mac (no Mac available). WebKit on Windows is only a rough stand-in. Check a Retina Mac in Phase 5 if one is available.
- Real low-end hardware. The headroom is large (the worst uncapped case is about 4× under the 60 fps budget, Edge aside), but the first demo machine should get a quick look with the demo page's fps meter.
- Real mouse input. The benchmark calls `zoom.transform` from code, which runs the same d3-zoom path a drag does.

## Demo page

```
npm run dev
# open http://localhost:5173/HogweedPaths/docs/research/r2-demo/
# ?mode=inline|image|raster|css|css-layer  &patches=181  &view=k,x,y  &vw=&vh=
```

Drag and wheel work as on the real map. The top bar shows live fps, and "Run benchmark" prints the JSON results. Delete the folder once Phase 3 has shipped.
