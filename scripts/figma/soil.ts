// Soil for the hogweed view (PLAN.md, section 14, "Soil"): the dots that show how weak, fair or
// nutrient-rich each spot of ground is, plus patches of dry soil. The designer drew it for
// sector A only; this generates it for every other sector, following what sector A shows:
//
//   lattice   one 8-unit dot per 40-unit cell, at the cell centre, on free cells only (not under
//             a symbol, not inside an obstruction area)
//   blanks    a cell next to a patch or an obstruction square (8 neighbours) is left blank: in
//             sector A only 1% of those have a dot, against 96% of the other free cells. A few
//             short blank runs elsewhere.
//   mix       weak fills the ground; fair comes in rectangular blocks (3–7 × 1–7) and 1-wide
//             vertical runs; nutrient-rich in blocks 3 wide and 3–6 tall. Sector A lines one of
//             its two water areas with them (rich beside its top, fair down both sides).
//   farmland  agricultural areas: nutrient-rich dots on every cell
//   tint      since 2026-12-20 the designer tints whole stretches of ground under the dots, in
//             the legend's colours: dry soil (grey) and waterlogged soil (blue). Sector A lines
//             its forest with dry soil on both open sides (1 cell to the right, 2 below), lines
//             one of its two water areas with waterlogged soil (half of one side, and a 2-deep
//             spur off another), and has one 2×2 dry block in the open. A tinted cell holds a
//             fair dot (sector A: 40 of 42). Until 2026-12-20 dry soil was single 40×40 cells,
//             20% white and outlined; a designer's tile drawn so still reads as dry.
//
// Every random choice comes from a hash of the cell (or block) in whole-map lattice
// coordinates, so the output is the same on every export, changes only where the humans map
// changes, and clusters run on across sector borders. Cells the designer drew are never
// changed; their clusters that touch a border are continued into the generated sector.
//
// The tuning numbers below were set by running the generator on the humans sector A and
// comparing it with the designer's (the export prints both).

import type { FigmaNode, Paint, Rect } from './types.ts'

/** The map lattice: grid cells, soil dots and obstruction squares are 40 map units. */
export const CELL = 40
const DOT = 8

/** What lies on a cell, before soil. */
export type Ground = 'free' | 'symbol' | 'area' | 'fertile'
/** The soil of a free cell: its dot, or none. */
export type Soil = 'weak' | 'fair' | 'rich' | 'blank'
/** The tint of the ground under a cell's dot. */
export type Tint = 'dry' | 'wet'

export const SOIL_COLORS: Record<'weak' | 'fair' | 'rich', string> = {
  weak: '#dae0e5', // Weak Soil (grey; labelled "Fair Soil" in the Figma legend by mistake)
  fair: '#ffffff', // Fair Soil
  rich: '#b2ffd3', // Nutrient-Rich Soil (#b2ffb2 until 2026-12-20)
}

/** Ground tints, as the hogweed legend draws Dry Soil (DS) and Waterlogged Soil (WS). */
export const TINT_COLORS: Record<Tint, string> = {
  dry: '#cccccc',
  wet: '#bfcdd4',
}

/** Tuning, against the designer's sector A (see the header). */
export const TUNING = {
  /** A dot in a cell next to a symbol anyway (sector A: 4 of 334). */
  strayDot: 0.012,
  /** Water and biomass areas lined with good soil (sector A: 1 of 2). */
  lined: 0.5,
  /** Open fair clusters: one chance per block of cells, a few places tried. */
  fair: { block: [12, 8], chance: 0.55, tries: 4, vertical: 0.25 },
  /** Open nutrient-rich clusters. */
  rich: { block: [24, 12], chance: 0.7, tries: 8 },
  /** Short blank runs away from symbols (sector A: 4% of those cells are blank). */
  blank: { block: [8, 8], chance: 0.3, tries: 1 },
  /** Forest lined with dry soil: the chance of each side, and how deep (sector A: 2 of 2). */
  forestSide: { chance: 0.75, depth: [1, 2] },
  /** Water lined with waterlogged soil: per side (sector A: 2 of 4 sides of 1 of 2 areas). */
  waterSide: { chance: 0.3, depth: [1, 2] },
  /** Dry blocks in the open, 2–3 cells a side: about one per sector (sector A: 1). */
  dry: { block: [24, 12], chance: 0.25, tries: 12 },
}

// --- Lattice and randomness --------------------------------------------------------------

export class Lattice<T> {
  readonly cols: number
  readonly rows: number
  readonly cells: T[]
  constructor(cols: number, rows: number, fill: T) {
    this.cols = cols
    this.rows = rows
    this.cells = Array.from({ length: cols * rows }, () => fill)
  }
  has(c: number, r: number): boolean {
    return c >= 0 && r >= 0 && c < this.cols && r < this.rows
  }
  get(c: number, r: number): T | undefined {
    return this.has(c, r) ? this.cells[r * this.cols + c] : undefined
  }
  set(c: number, r: number, v: T): void {
    if (this.has(c, r)) this.cells[r * this.cols + c] = v
  }
}

/** A rectangle of cells. */
export interface CellRect {
  c: number
  r: number
  w: number
  h: number
}

/**
 * The cells a box (in map units) covers, ignoring a sliver of up to 2 units at its edges, so a
 * symbol drawn half a cell off the lattice covers both cells it touches.
 */
export function cellsUnder(b: Rect): CellRect {
  const c = Math.floor((b.x + 2) / CELL)
  const r = Math.floor((b.y + 2) / CELL)
  const c1 = Math.max(c, Math.floor((b.x + b.width - 2) / CELL))
  const r1 = Math.max(r, Math.floor((b.y + b.height - 2) / CELL))
  return { c, r, w: c1 - c + 1, h: r1 - r + 1 }
}

/**
 * A number in [0, 1) that depends only on the key: FNV-1a over the key's text, then a
 * murmur-style finaliser so neighbouring cells get unrelated values.
 */
export function random(...key: (string | number)[]): number {
  const text = key.join(':')
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h >>> 0) / 0x100000000
}

/** An integer from lo to hi inclusive. */
const between = (lo: number, hi: number, ...key: (string | number)[]) =>
  lo + Math.floor(random(...key) * (hi - lo + 1))

// --- Generator -----------------------------------------------------------------------------

export interface SoilInput {
  ground: Lattice<Ground>
  /**
   * Cells the designer drew, with their soil (null: no soil there). They are kept as they are.
   * undefined: generate.
   */
  fixed: Lattice<Soil | null | undefined>
  /** Obstruction areas (biomass, water), in cells. */
  areas: CellRect[]
  /** Which areas are water (the others: forest or biomass), by index. */
  water?: boolean[]
  /** Tints the designer drew (null: none), as `fixed`; undefined: generate. */
  fixedTint?: Lattice<Tint | null | undefined>
}

/** The hogweed view's ground: a dot (or none) and a tint on every cell. */
export interface SoilMap {
  soil: Lattice<Soil | null>
  tint: Lattice<Tint | null>
}

const NEIGHBOURS_8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
]
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

/** Soil for every cell of the map (null where there is none: symbols, areas), and its tint. */
export function generateSoil(input: SoilInput): SoilMap {
  const { ground, fixed, areas } = input
  const { cols, rows } = ground
  const soil = new Lattice<Soil | null>(cols, rows, null)
  const tint = new Lattice<Tint | null>(cols, rows, null)
  const generated = (c: number, r: number) => ground.has(c, r) && fixed.get(c, r) === undefined
  const nearSymbol = (c: number, r: number) =>
    NEIGHBOURS_8.some(([dc, dr]) => ground.get(c + dc, r + dr) === 'symbol')
  /** Sets a generated cell's soil if it currently holds one of `over`. */
  const paint = (c: number, r: number, to: Soil, over: Soil[]) => {
    if (!generated(c, r) || ground.get(c, r) === 'fertile') return
    const now = soil.get(c, r)
    if (now && over.includes(now)) soil.set(c, r, to)
  }
  const paintRect = (x: CellRect, to: Soil, over: Soil[]) => {
    for (let r = x.r; r < x.r + x.h; r++)
      for (let c = x.c; c < x.c + x.w; c++) paint(c, r, to, over)
  }

  // 1. Ground: weak everywhere free, blank next to symbols, nutrient-rich on farmland.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const f = fixed.get(c, r)
      if (f !== undefined) {
        soil.set(c, r, f)
        continue
      }
      const g = ground.get(c, r)
      if (g === 'symbol' || g === 'area') continue
      if (g === 'fertile') soil.set(c, r, 'rich')
      else if (!nearSymbol(c, r)) soil.set(c, r, 'weak')
      else soil.set(c, r, random('stray', c, r) < TUNING.strayDot ? 'weak' : 'blank')
    }
  }

  // 2. Seams: the designer's fair and rich clusters that touch a generated cell run on into it.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const f = fixed.get(c, r)
      if (f !== 'fair' && f !== 'rich') continue
      SIDES.forEach(([dc, dr], side) => {
        if (!generated(c + dc, r + dr)) return
        const length = between(1, 3, 'seam', c, r, side)
        for (let i = 1; i <= length; i++) {
          const [x, y] = [c + dc * i, r + dr * i]
          if (soil.get(x, y) !== 'weak' && soil.get(x, y) !== 'fair') break
          paint(x, y, f, ['weak', 'fair'])
        }
      })
    }
  }

  // 3. Some water and biomass areas are lined with good soil: a nutrient-rich block beside the
  //    top of one side, fair below it, and a fair band down the other side.
  for (const a of areas) {
    if (!generated(a.c, a.r) || random('lined', a.c, a.r) >= TUNING.lined) continue
    const left = random('side', a.c, a.r) < 0.5
    const richRows = Math.min(a.h, between(3, 6, 'rich rows', a.c, a.r))
    const band = between(1, 4, 'band', a.c, a.r)
    const richSide: CellRect = { c: left ? a.c - 3 : a.c + a.w, r: a.r, w: 3, h: richRows }
    const fairBelow: CellRect = {
      c: left ? a.c - 1 : a.c + a.w,
      r: a.r + richRows,
      w: 1,
      h: a.h - richRows,
    }
    const fairSide: CellRect = { c: left ? a.c + a.w : a.c - band, r: a.r, w: band, h: a.h }
    paintRect(richSide, 'rich', ['weak', 'fair'])
    paintRect(fairBelow, 'fair', ['weak'])
    paintRect(fairSide, 'fair', ['weak'])
  }

  // 4. Clusters in the open: one chance per block of cells. The cluster's shape is drawn once;
  //    it then tries a few places in its block and takes the one with the most open ground, as
  //    the designer's sit in the open. A place in a designer's sector doesn't count, so nothing
  //    spills out of a sector that has none.
  const scatter = (
    what: string,
    opts: { block: number[]; chance: number; tries: number },
    shape: (key: (string | number)[]) => { w: number; h: number },
    to: Soil,
    over: Soil[],
  ) => {
    const [bw, bh] = opts.block
    const open = (x: CellRect) => {
      let n = 0
      for (let r = x.r; r < x.r + x.h; r++)
        for (let c = x.c; c < x.c + x.w; c++) {
          const s = soil.get(c, r)
          if (generated(c, r) && ground.get(c, r) !== 'fertile' && s && over.includes(s)) n++
        }
      return n
    }
    for (let by = 0; by * bh < rows; by++) {
      for (let bx = 0; bx * bw < cols; bx++) {
        const key = [what, bx, by]
        if (random(...key) >= opts.chance) continue
        const { w, h } = shape(key)
        let best: CellRect | undefined
        let bestOpen = 0
        for (let t = 0; t < opts.tries; t++) {
          const c = bx * bw + between(0, bw - 1, ...key, 'c', t)
          const r = by * bh + between(0, bh - 1, ...key, 'r', t)
          if (!generated(c, r)) continue
          const rect = { c: c - (w >> 1), r: r - (h >> 1), w, h }
          const n = open(rect)
          if (n > bestOpen) [best, bestOpen] = [rect, n]
        }
        if (best) paintRect(best, to, over)
      }
    }
  }
  scatter(
    'fair',
    TUNING.fair,
    (key) =>
      random(...key, 'vertical') < TUNING.fair.vertical
        ? { w: 1, h: between(3, 6, ...key, 'h') }
        : { w: between(3, 7, ...key, 'w'), h: between(1, 7, ...key, 'h') },
    'fair',
    ['weak'],
  )
  scatter('rich', TUNING.rich, (key) => ({ w: 3, h: between(3, 6, ...key, 'h') }), 'rich', [
    'weak',
    'fair',
  ])

  // 5. A few short blank runs away from symbols.
  scatter('blank', TUNING.blank, (key) => ({ w: between(2, 5, ...key, 'w'), h: 1 }), 'blank', [
    'weak',
    'fair',
    'rich',
  ])

  // 6. Tints. The designer's are kept; generated ones go on open ground in generated cells only,
  //    and a tinted cell's dot turns fair (a blank stays blank).
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const t = input.fixedTint?.get(c, r)
      if (t) tint.set(c, r, t)
    }
  const canTint = (c: number, r: number) =>
    generated(c, r) && ground.get(c, r) === 'free' && input.fixedTint?.get(c, r) === undefined
  const tintRect = (x: CellRect, to: Tint) => {
    for (let r = x.r; r < x.r + x.h; r++)
      for (let c = x.c; c < x.c + x.w; c++) {
        if (!canTint(c, r)) continue
        tint.set(c, r, to)
        const dot = soil.get(c, r)
        if (dot === 'weak' || dot === 'rich') soil.set(c, r, 'fair')
      }
  }
  /** The band along one side of an area, `depth` cells deep, over `from`..`to` of the side. */
  const band = (a: CellRect, side: number, depth: number, from = 0, to = 1): CellRect => {
    const along = side < 2 ? a.h : a.w
    const o = Math.floor(along * from)
    const n = Math.max(1, Math.ceil(along * to) - o)
    if (side === 0) return { c: a.c + a.w, r: a.r + o, w: depth, h: n } // right
    if (side === 1) return { c: a.c - depth, r: a.r + o, w: depth, h: n } // left
    if (side === 2) return { c: a.c + o, r: a.r + a.h, w: n, h: depth } // below
    return { c: a.c + o, r: a.r - depth, w: n, h: depth } // above
  }
  areas.forEach((a, i) => {
    if (!generated(a.c, a.r)) return
    const water = input.water?.[i] ?? false
    const opts = water ? TUNING.waterSide : TUNING.forestSide
    for (let side = 0; side < 4; side++) {
      const key = [water ? 'wet' : 'dry', a.c, a.r, side]
      if (random(...key) >= opts.chance) continue
      const depth = between(opts.depth[0], opts.depth[1], ...key, 'depth')
      // Forest is lined along a whole side; water along half of one, from either end.
      const half = water && random(...key, 'half') < 0.5
      const fromEnd = random(...key, 'end') < 0.5
      tintRect(
        half ? band(a, side, depth, fromEnd ? 0.5 : 0, fromEnd ? 1 : 0.5) : band(a, side, depth),
        water ? 'wet' : 'dry',
      )
    }
  })
  const [dw, dh] = TUNING.dry.block
  for (let by = 0; by * dh < rows; by++) {
    for (let bx = 0; bx * dw < cols; bx++) {
      const key = ['dry block', bx, by]
      if (random(...key) >= TUNING.dry.chance) continue
      const w = between(2, 3, ...key, 'w')
      const h = between(2, 3, ...key, 'h')
      for (let t = 0; t < TUNING.dry.tries; t++) {
        const c = bx * dw + between(0, dw - 1, ...key, 'c', t)
        const r = by * dh + between(0, dh - 1, ...key, 'r', t)
        // Whole, on open ground, and not touching another tint (two would read as one shape).
        let ok = true
        for (let y = r; y < r + h && ok; y++)
          for (let x = c; x < c + w && ok; x++)
            ok =
              canTint(x, y) &&
              soil.get(x, y) !== 'blank' &&
              NEIGHBOURS_8.every(([dc, dr]) => !tint.get(x + dc, y + dr))
        if (!ok) continue
        tintRect({ c, r, w, h }, 'dry')
        break
      }
    }
  }

  return { soil, tint }
}

// --- Drawing ---------------------------------------------------------------------------------

const solid = (hex: string, opacity = 1): Paint => ({
  type: 'SOLID',
  color: {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
    a: 1,
  },
  ...(opacity < 1 ? { opacity } : {}),
})

const at = (x: number, y: number) => [
  [1, 0, x],
  [0, 1, y],
]

/**
 * Rectangles covering the cells where `has` is true: runs along each row, merged with the run
 * of the same columns in the row below. Few rectangles, and those of the designer's shapes.
 */
export function cellRects(region: CellRect, has: (c: number, r: number) => boolean): CellRect[] {
  const done: CellRect[] = []
  let open: CellRect[] = []
  for (let r = region.r; r <= region.r + region.h; r++) {
    const runs: CellRect[] = []
    if (r < region.r + region.h)
      for (let c = region.c; c < region.c + region.w; c++) {
        if (!has(c, r)) continue
        const last = runs.at(-1)
        if (last && last.c + last.w === c) last.w++
        else runs.push({ c, r, w: 1, h: 1 })
      }
    const next: CellRect[] = []
    for (const run of runs) {
      const above = open.find((o) => o.c === run.c && o.w === run.w)
      if (above) {
        above.h++
        next.push(above)
        open = open.filter((o) => o !== above)
      } else next.push(run)
    }
    done.push(...open)
    open = next
  }
  return done.sort((a, b) => a.r - b.r || a.c - b.c)
}

/**
 * The soil of one sector as Figma-like nodes for the SVG writer, in the sector's coordinates:
 * the tints as rectangles (drawn first, under the grid, as the designer layers them) and the
 * dots as one path per colour (much smaller than a circle per dot).
 */
export function soilNodes(
  map: SoilMap,
  sector: CellRect,
  idPrefix: string,
): { tints: FigmaNode[]; dots: FigmaNode[] } {
  const dots: Record<'weak' | 'fair' | 'rich', string[]> = { weak: [], fair: [], rich: [] }
  for (let r = 0; r < sector.h; r++) {
    for (let c = 0; c < sector.w; c++) {
      const s = map.soil.get(sector.c + c, sector.r + r)
      if (s === 'weak' || s === 'fair' || s === 'rich') {
        const cx = c * CELL + CELL / 2 - DOT / 2
        const cy = r * CELL + CELL / 2
        dots[s].push(`M${cx} ${cy}a4 4 0 1 0 8 0a4 4 0 1 0-8 0z`)
      }
    }
  }
  const tints = (['dry', 'wet'] as const).flatMap((t) =>
    cellRects(sector, (c, r) => map.tint.get(c, r) === t).map((x): FigmaNode => ({
      id: `${idPrefix}:${t}:${x.c - sector.c}:${x.r - sector.r}`,
      name: t === 'dry' ? 'dry soil' : 'waterlogged soil',
      type: 'RECTANGLE',
      fills: [solid(TINT_COLORS[t])],
      size: { x: x.w * CELL, y: x.h * CELL },
      relativeTransform: at((x.c - sector.c) * CELL, (x.r - sector.r) * CELL),
    })),
  )
  const paths = (['weak', 'fair', 'rich'] as const)
    .filter((k) => dots[k].length)
    .map((k): FigmaNode => ({
      id: `${idPrefix}:soil:${k}`,
      name: `${k} soil`,
      type: 'VECTOR',
      fills: [solid(SOIL_COLORS[k])],
      fillGeometry: [{ path: dots[k].join(''), windingRule: 'NONZERO' }],
      size: { x: sector.w * CELL, y: sector.h * CELL },
      relativeTransform: at(0, 0),
    }))
  return { tints, dots: paths }
}

// --- Statistics, for tuning and the export report -------------------------------------------

export interface SoilStats {
  /** Cells that can hold soil (not under a symbol, not in an area). */
  free: number
  weak: number
  fair: number
  rich: number
  blank: number
  /** Tinted cells. */
  dry: number
  wet: number
  /** Share of the free cells next to a symbol that have a dot, and of the others. */
  dottedNear: number
  dottedAway: number
  /** Sizes of the fair and nutrient-rich clusters (4-connected), largest first. */
  fairClusters: number[]
  richClusters: number[]
}

export function soilStats(map: SoilMap, ground: Lattice<Ground>, region: CellRect): SoilStats {
  const { soil, tint } = map
  const s: SoilStats = {
    free: 0,
    weak: 0,
    fair: 0,
    rich: 0,
    blank: 0,
    dry: 0,
    wet: 0,
    dottedNear: 0,
    dottedAway: 0,
    fairClusters: [],
    richClusters: [],
  }
  const inRegion = (c: number, r: number) =>
    c >= region.c && r >= region.r && c < region.c + region.w && r < region.r + region.h
  let near = 0
  let away = 0
  for (let r = region.r; r < region.r + region.h; r++) {
    for (let c = region.c; c < region.c + region.w; c++) {
      const t = tint.get(c, r)
      if (t) s[t]++
      const v = soil.get(c, r)
      if (!v) continue
      s.free++
      s[v]++
      const isNear = NEIGHBOURS_8.some(([dc, dr]) => ground.get(c + dc, r + dr) === 'symbol')
      const dotted = v !== 'blank' ? 1 : 0
      if (isNear) {
        near++
        s.dottedNear += dotted
      } else {
        away++
        s.dottedAway += dotted
      }
    }
  }
  s.dottedNear = near ? s.dottedNear / near : 0
  s.dottedAway = away ? s.dottedAway / away : 0
  const seen = new Set<number>()
  for (const kind of ['fair', 'rich'] as const) {
    const sizes: number[] = []
    for (let r = region.r; r < region.r + region.h; r++) {
      for (let c = region.c; c < region.c + region.w; c++) {
        if (soil.get(c, r) !== kind || seen.has(r * soil.cols + c)) continue
        let size = 0
        const stack = [[c, r]]
        seen.add(r * soil.cols + c)
        while (stack.length) {
          const [x, y] = stack.pop()!
          size++
          for (const [dc, dr] of SIDES) {
            const [nx, ny] = [x + dc, y + dr]
            const key = ny * soil.cols + nx
            if (inRegion(nx, ny) && soil.get(nx, ny) === kind && !seen.has(key)) {
              seen.add(key)
              stack.push([nx, ny])
            }
          }
        }
        sizes.push(size)
      }
    }
    sizes.sort((a, b) => b - a)
    s[kind === 'fair' ? 'fairClusters' : 'richClusters'] = sizes
  }
  return s
}

export function formatStats(s: SoilStats): string {
  const dots = s.weak + s.fair + s.rich
  const pct = (n: number, of: number) => `${of ? Math.round((n / of) * 100) : 0}%`
  return (
    `${dots} dots on ${s.free} free cells (${pct(s.blank, s.free)} blank): ` +
    `weak ${s.weak} (${pct(s.weak, dots)}), fair ${s.fair} (${pct(s.fair, dots)}), ` +
    `rich ${s.rich} (${pct(s.rich, dots)}); dotted next to symbols ${pct(s.dottedNear, 1)}, ` +
    `elsewhere ${pct(s.dottedAway, 1)}; fair clusters ${s.fairClusters.join(' ') || '-'}; ` +
    `rich clusters ${s.richClusters.join(' ') || '-'}; tinted dry ${s.dry}, waterlogged ${s.wet}`
  )
}
