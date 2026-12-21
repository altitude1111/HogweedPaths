// The hogweed view of the map (PLAN.md, section 14): the same ground as the plant senses it.
//
// A sector the designer has drawn in the hogweed style is used as it is. Every other sector is
// generated from its humans tile by the symbol rules below, which were measured by matching
// the designer's hogweed sector A against the humans sector A:
//   kept as they are:  grid, zone outlines, hogweed patches of every kind (ring with a dot,
//                      super, recovering, dried, Antimonea)
//   infertile patch    -> dried patch (the small inner ring is dropped)
//   removed:           cleaned patches, biodiversity recovery and loss, observation spots,
//                      hogweed paths (arrows), place labels, info boxes
//   facilities         -> obstruction: one outlined 40×40 square per 40-unit cell they cover
//   biomass, water     -> obstruction area: the same rectangle without its hatching, in the
//                         background colour (forest and water have colours of their own since
//                         2026-12-20; the designer's hogweed sector A draws them so)
//   agricultural areas -> nutrient-rich soil on every cell, no outline
// Then the soil is generated over the whole map at once (scripts/figma/soil.ts), so it runs on
// across sector borders, including those with a designer's sector.
//
// Classification is by shape, as for patches (layer names can't be trusted). A symbol the
// rules don't recognise throws, with its node id: it is never kept or dropped silently.

import { isActivePatch, readInfoBoxes, readLabels } from './patches.ts'
import {
  CELL,
  type CellRect,
  cellsUnder,
  generateSoil,
  type Ground,
  Lattice,
  type Soil,
  SOIL_COLORS,
  type SoilMap,
  type SoilStats,
  soilNodes,
  soilStats,
  type Tint,
  TINT_COLORS,
} from './soil.ts'
import { type FigmaNode, type Rect, solidHex, visiblePaints } from './types.ts'

export { CELL }

export type SymbolKind =
  | 'background'
  | 'grid line'
  | 'group'
  | 'outline'
  | 'hogweed patch'
  | 'recovering patch'
  | 'dried patch'
  | 'infertile patch'
  | 'biodiversity recovery'
  | 'biodiversity loss'
  | 'cleaned patch'
  | 'observation spot'
  | 'hogweed path'
  | 'place label'
  | 'info box'
  | 'facility'
  | 'biomass or water'
  | 'agricultural area'

export type Rule =
  | 'keep'
  | 'remove'
  | 'recurse'
  | 'to dried patch'
  | 'to obstruction squares'
  | 'to obstruction area'
  | 'to nutrient-rich soil'

export const RULES: Record<SymbolKind, Rule> = {
  background: 'keep',
  'grid line': 'keep',
  group: 'recurse',
  outline: 'keep',
  'hogweed patch': 'keep', // stripped from the base layer later: the React patch layer draws it
  'recovering patch': 'keep',
  'dried patch': 'keep',
  'infertile patch': 'to dried patch',
  'biodiversity recovery': 'remove',
  'biodiversity loss': 'remove',
  'cleaned patch': 'remove',
  'observation spot': 'remove',
  'hogweed path': 'remove',
  'place label': 'remove',
  'info box': 'remove',
  facility: 'to obstruction squares',
  'biomass or water': 'to obstruction area',
  'agricultural area': 'to nutrient-rich soil',
}

/** Kinds that sit on the soil lattice: no soil under them, and a blank ring around them. */
const SYMBOLS = new Set<SymbolKind>([
  'hogweed patch',
  'recovering patch',
  'dried patch',
  'infertile patch',
])

const visibleKids = (n: FigmaNode) => (n.children ?? []).filter((c) => c.visible !== false)
const hasFill = (n: FigmaNode) => visiblePaints(n.fills).length > 0
const hasStroke = (n: FigmaNode) => visiblePaints(n.strokes).length > 0
const box = (n: FigmaNode): Rect => n.absoluteBoundingBox ?? { x: 0, y: 0, width: 0, height: 0 }
const near = (a: number, b: number, tol = 1.5) => Math.abs(a - b) <= tol

/** A straight stroked line (one side of its box is 0; a fill, if any, has no area to paint). */
function isLine(n: FigmaNode): boolean {
  const b = box(n)
  return n.type === 'VECTOR' && hasStroke(n) && (b.width < 0.5 || b.height < 0.5)
}

function isCircularFrame(n: FigmaNode): boolean {
  const b = box(n)
  return (
    n.type === 'FRAME' &&
    near(b.width, b.height) &&
    (n.cornerRadius ?? 0) >= b.width / 2 - 1 &&
    hasStroke(n)
  )
}

function isPartialArc(n: FigmaNode): boolean {
  const arc = n.arcData as { startingAngle: number; endingAngle: number } | undefined
  return !!arc && Math.abs(arc.endingAngle - arc.startingAngle - 2 * Math.PI) > 1e-3
}

/** Every lattice cell a box covers, as [column, row] relative to the tile. */
export function footprint(b: Rect): [number, number][] {
  const c0 = Math.round(b.x / CELL)
  const r0 = Math.round(b.y / CELL)
  const c1 = Math.max(c0 + 1, Math.round((b.x + b.width) / CELL))
  const r1 = Math.max(r0 + 1, Math.round((b.y + b.height) / CELL))
  const cells: [number, number][] = []
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) cells.push([c, r])
  return cells
}

function onLattice(length: number): boolean {
  return length >= CELL - 3 && Math.abs(length - Math.round(length / CELL) * CELL) <= 3
}

/** What a node on a humans tile is, or undefined if the rules don't know it. */
export interface ClassifyContext {
  tile: FigmaNode
  bg: string | undefined
  infoBoxes: Set<string>
  /** Place labels, as the patch scanner reads them (some sit on an area's colour). */
  labels: Set<string>
}

export function classify(n: FigmaNode, ctx: ClassifyContext): SymbolKind | undefined {
  const b = box(n)
  const t = box(ctx.tile)
  const kids = visibleKids(n)
  const fill = solidHex(visiblePaints(n.fills)[0])

  if (ctx.infoBoxes.has(n.id)) return 'info box'
  if (ctx.labels.has(n.id)) return 'place label'

  if (n.type === 'RECTANGLE') {
    if (hasFill(n) && !hasStroke(n) && near(b.width, t.width) && near(b.height, t.height))
      return 'background'
    if (!hasFill(n) && hasStroke(n)) return 'outline'
    return undefined
  }

  if (n.type === 'VECTOR') {
    if (isLine(n)) {
      const length = Math.max(b.width, b.height)
      if (length >= 900) return 'grid line'
      if (length <= 60) return 'hogweed path'
      return undefined
    }
    // A filled triangle: a housing unit on its own.
    if (hasFill(n) && onLattice(b.width) && onLattice(b.height) && b.width <= CELL + 3)
      return 'facility'
    return undefined
  }

  if (n.type === 'ELLIPSE') {
    if (!near(b.width, b.height)) return undefined
    if (hasFill(n) && !hasStroke(n) && b.width >= 12 && b.width <= 20) return 'cleaned patch'
    if (!hasFill(n) && hasStroke(n) && b.width >= 30) return 'dried patch'
    return undefined
  }

  if (n.type === 'GROUP') {
    // Observation spot: an X of two short lines, about 28 units across.
    if (
      b.width <= 40 &&
      b.height <= 40 &&
      kids.length === 2 &&
      kids.every((k) => k.type === 'VECTOR')
    )
      return 'observation spot'
    return 'group'
  }

  if (n.type !== 'FRAME') return undefined

  // Place label: a box in the background colour holding one text (or left empty).
  if (fill && fill === ctx.bg && !hasStroke(n) && b.height <= 40 && b.width <= 200) {
    if (kids.length === 0) return 'place label'
    if (kids.length === 1 && kids[0].type === 'TEXT') return 'place label'
  }

  if (isCircularFrame(n)) {
    // Active patches of every type, Antimonea signs included (React draws them).
    if (isActivePatch(n)) return 'hogweed patch'
    if (kids.length === 0) return 'dried patch'
    if (kids.length === 1 && kids[0].type === 'ELLIPSE') {
      const k = kids[0]
      if (isPartialArc(k) && hasFill(k)) return 'recovering patch'
      if (!hasFill(k) && hasStroke(k) && box(k).width < b.width / 2) return 'infertile patch'
      return undefined
    }
    if (kids.every((k) => k.type === 'VECTOR' && hasStroke(k))) {
      // The 40 unit signs are umbels (3 lines) or an X; an 80 unit one is an Antimonea patch.
      if (kids.length === 3) return 'biodiversity recovery'
      if (kids.length === 2) return 'biodiversity loss'
    }
    return undefined
  }

  // Areas: outlined frames filled with the background colour, or (since 2026-12-20) with a
  // colour of their own: forest and water.
  if (fill && hasStroke(n) && b.width >= CELL * 2 && b.height >= CELL * 2) {
    const art = kids.filter(
      (k) => !(k.type === 'FRAME' && visibleKids(k).some((c) => c.type === 'TEXT')),
    )
    if (art.length > 0 && art.every(isLine)) return 'biomass or water'
    if (art.length > 0 && art.every((k) => k.type === 'VECTOR' && hasFill(k) && !hasStroke(k)))
      return 'agricultural area'
    return undefined
  }

  // Facilities: square-cornered frames on the lattice (housing rows, production, market,
  // recycling, government), with no fill of their own and no text.
  if (
    !hasFill(n) &&
    !(n.cornerRadius && n.cornerRadius > 2) &&
    onLattice(b.width) &&
    onLattice(b.height) &&
    b.width <= 400 &&
    b.height <= 400 &&
    !hasText(n)
  )
    return 'facility'

  return undefined
}

/**
 * Water or forest: water is hatched with vertical lines, forest (and v1's biomass) with
 * horizontal ones (the legend's "water logs" and "forests"). The frames are rotated, so this
 * looks at the lines as drawn.
 */
export function isWater(area: FigmaNode): boolean {
  const lines = visibleKids(area).filter(isLine)
  return lines.length > 0 && lines.every((l) => box(l).width < 0.5)
}

function hasText(n: FigmaNode): boolean {
  return n.type === 'TEXT' || (n.children ?? []).some(hasText)
}

export interface TileCensus {
  counts: Partial<Record<SymbolKind, number>>
  unknown: string[]
}

/** What the soil needs to know about a tile, in the tile's coordinates. */
export interface TileGround {
  /** Patches and obstruction squares: no soil under them, a blank ring around them. */
  symbols: Rect[]
  /** Obstruction areas (biomass, water): no soil inside. */
  areas: Rect[]
  /** Which of the areas are water (the others are forest or biomass), by index. */
  water?: boolean[]
  /** Agricultural areas: nutrient-rich soil on every cell. */
  fertile: Rect[]
}

let synthetic = 0

/** One outlined 40×40 square, drawn like the designer's obstruction squares. */
function obstructionSquare(id: string, x: number, y: number, like: FigmaNode): FigmaNode {
  const white = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
  return {
    id: `${id}#${synthetic++}`,
    name: 'obstruction',
    type: 'RECTANGLE',
    fills: [],
    strokes: [white],
    strokeWeight: 2,
    strokeAlign: 'CENTER',
    size: { x: CELL, y: CELL },
    relativeTransform: [
      [1, 0, x],
      [0, 1, y],
    ],
    absoluteBoundingBox: {
      x: box(like).x + 0, // only used for reporting
      y: box(like).y + 0,
      width: CELL,
      height: CELL,
    },
  }
}

function isTranslation(m: unknown): boolean {
  const t = m as number[][] | undefined
  return (
    !t ||
    (near(t[0][0], 1, 1e-6) &&
      near(t[1][1], 1, 1e-6) &&
      near(t[0][1], 0, 1e-6) &&
      near(t[1][0], 0, 1e-6))
  )
}

/**
 * The hogweed version of one humans tile. Returns a new node tree (the input is not changed)
 * and a census of the symbols found. Throws on any symbol the rules don't know.
 */
export function hogweedTile(
  tile: FigmaNode,
  sector: string,
): { tile: FigmaNode; census: TileCensus; ground: TileGround } {
  const bg = solidHex(visiblePaints(tile.fills)[0])
  const infoBoxes = new Set(readInfoBoxes(tile).ids)
  const origin = box(tile)
  const labels = new Set(readLabels(tile, origin).map((l) => l.figmaId))
  const ctx: ClassifyContext = { tile, bg, infoBoxes, labels }
  const census: TileCensus = { counts: {}, unknown: [] }
  const ground: TileGround = { symbols: [], areas: [], fertile: [], water: [] }
  const rel = (n: FigmaNode): Rect => {
    const b = box(n)
    return { x: b.x - origin.x, y: b.y - origin.y, width: b.width, height: b.height }
  }

  /** rotated: some group above n is rotated or flipped, so its box is no offset to place by. */
  const convert = (n: FigmaNode, parent: FigmaNode, rotated = false): FigmaNode[] => {
    if (n.visible === false) return []
    const kind = classify(n, ctx)
    if (!kind) {
      const b = box(n)
      census.unknown.push(
        `${n.type} "${n.name}" (${n.id}) at ${Math.round(b.x - origin.x)},${Math.round(b.y - origin.y)}, ${Math.round(b.width)}×${Math.round(b.height)}`,
      )
      return []
    }
    census.counts[kind] = (census.counts[kind] ?? 0) + 1
    if (SYMBOLS.has(kind)) ground.symbols.push(rel(n))
    switch (RULES[kind]) {
      case 'keep':
        return [n]
      case 'remove':
        return []
      case 'recurse': {
        // A rotated group is fine as long as what it holds is kept or dropped as it is (sector G's
        // zone outlines are a group turned 180°); only new squares need placing inside it.
        const turned = rotated || !isTranslation(n.relativeTransform)
        const children = (n.children ?? []).flatMap((c) => convert(c, n, turned))
        return children.length ? [{ ...n, children }] : []
      }
      case 'to dried patch':
        return [{ ...n, children: [] }]
      case 'to obstruction area':
        ground.areas.push(rel(n))
        ground.water!.push(isWater(n))
        return [{ ...n, fills: tile.fills, children: [] }]
      case 'to nutrient-rich soil':
        ground.fertile.push(rel(n))
        return []
      case 'to obstruction squares': {
        // Squares are placed in the parent's coordinates; parents here are the tile or
        // unrotated groups, so that is the parent's box offset.
        if (rotated)
          throw new Error(
            `Hogweed view: facility "${n.name}" (${n.id}) in a rotated group in sector ${sector}`,
          )
        const pb = parent === tile ? origin : box(parent)
        return footprint(rel(n)).map(([c, r]) => {
          ground.symbols.push({ x: c * CELL, y: r * CELL, width: CELL, height: CELL })
          return obstructionSquare(
            n.id,
            c * CELL - (pb.x - origin.x),
            r * CELL - (pb.y - origin.y),
            n,
          )
        })
      }
    }
  }

  const children = (tile.children ?? []).flatMap((c) => convert(c, tile))
  if (census.unknown.length)
    throw new Error(
      `Hogweed view: sector ${sector} has map symbols the rules don't know (PLAN.md, section 14). ` +
        `Add a rule in scripts/figma/hogweed.ts:\n  ${census.unknown.join('\n  ')}`,
    )
  return { tile: { ...tile, children }, census, ground }
}

/** Soil dots: the small filled circles of the hogweed style (8 units across). */
function soilDots(tile: FigmaNode): number {
  return visibleKids(tile).filter(
    (k) =>
      k.type === 'ELLIPSE' && hasFill(k) && box(k).width <= 10 && near(box(k).width, box(k).height),
  ).length
}

/** A tile counts as drawn in the hogweed style once it has this many soil dots. */
const DESIGNED_MIN_DOTS = 50

/** A sector the designer drew in the hogweed style. */
export interface DesignedTile {
  node: FigmaNode
  /** Offset in map coordinates: which sector it is. */
  x: number
  y: number
  dots: number
}

/**
 * Sectors the designer drew in the hogweed style as a component variant (since 2026-12-20): a
 * map tile that is an instance of a variant in one of `sets` is drawn, in the hogweed view, from
 * the set's variant that has soil dots. Sector A is the only one so far (338:90777).
 */
export function designedVariants(
  tiles: { node: FigmaNode; x: number; y: number }[],
  sets: FigmaNode[],
): DesignedTile[] {
  const out: DesignedTile[] = []
  for (const t of tiles) {
    if (t.node.type !== 'INSTANCE') continue
    const set = sets.find((s) => s.children?.some((v) => v.id === t.node.componentId))
    if (!set) continue
    const variants = (set.children ?? [])
      .filter((v) => v.type === 'COMPONENT' && v.id !== t.node.componentId)
      .map((v) => ({ node: v, x: t.x, y: t.y, dots: soilDots(v) }))
      .filter((v) => v.dots >= DESIGNED_MIN_DOTS)
      .sort((a, b) => b.dots - a.dots)
    if (variants[0]) out.push(variants[0])
  }
  return out
}

/**
 * The soil a designer drew on a hogweed tile, and the ground under it, in the tile's
 * coordinates: soil dots (by colour), tinted ground (dry, waterlogged), obstruction areas, and
 * every other mark on the lattice (patches, obstruction squares, Antimonea) as a symbol.
 */
export function readDesignedTile(tile: FigmaNode): TileGround & {
  soil: { x: number; y: number; soil: Exclude<Soil, 'blank'> }[]
  tints: { rect: Rect; tint: Tint }[]
} {
  const origin = box(tile)
  const bg = solidHex(visiblePaints(tile.fills)[0])
  const byColor = new Map(Object.entries(SOIL_COLORS).map(([k, v]) => [v, k as 'weak']))
  const byTint = new Map(Object.entries(TINT_COLORS).map(([k, v]) => [v, k as Tint]))
  const out: ReturnType<typeof readDesignedTile> = {
    symbols: [],
    areas: [],
    fertile: [],
    soil: [],
    tints: [],
  }
  const skip = new Set([
    ...readInfoBoxes(tile).ids,
    ...readLabels(tile, origin).map((l) => l.figmaId),
  ])
  const rel = (n: FigmaNode): Rect => {
    const b = box(n)
    return { x: b.x - origin.x, y: b.y - origin.y, width: b.width, height: b.height }
  }
  const visit = (n: FigmaNode) => {
    if (n.visible === false || skip.has(n.id)) return
    const b = box(n)
    const fill = visiblePaints(n.fills)[0]
    const hex = solidHex(fill)
    if (n.type === 'GROUP') {
      for (const c of n.children ?? []) visit(c)
      return
    }
    if (isLine(n)) return
    if (n.type === 'ELLIPSE' && hasFill(n) && b.width <= 10) {
      const soil = hex && byColor.get(hex)
      if (!soil)
        throw new Error(
          `Hogweed view: soil dot "${n.name}" (${n.id}) in the designer's tile ${tile.id} has a colour the soil doesn't know (${hex})`,
        )
      out.soil.push({ x: b.x - origin.x + b.width / 2, y: b.y - origin.y + b.height / 2, soil })
      return
    }
    // Tinted ground: a rectangle in a tint colour, no outline (since 2026-12-20).
    const tint = hex && !hasStroke(n) ? byTint.get(hex) : undefined
    if ((n.type === 'RECTANGLE' || n.type === 'FRAME') && tint) {
      out.tints.push({ rect: rel(n), tint })
      return
    }
    // Dry soil until 2026-12-20: a 40×40 cell filled with see-through white, outlined, holding
    // a weak dot.
    if (n.type === 'FRAME' && near(b.width, CELL, 2) && near(b.height, CELL, 2) && hex) {
      if (hex.length > 7 && hasStroke(n)) {
        out.tints.push({ rect: rel(n), tint: 'dry' })
        out.soil.push({
          x: b.x - origin.x + b.width / 2,
          y: b.y - origin.y + b.height / 2,
          soil: 'weak',
        })
        return
      }
    }
    if ((n.type === 'FRAME' || n.type === 'RECTANGLE') && hex === bg && hasStroke(n)) {
      if (b.width >= CELL * 2) out.areas.push(rel(n))
      return
    }
    // The background and zone outlines; anything else larger than a symbol is not on the lattice.
    if (b.width > 400 || b.height > 400) return
    if (n.type === 'RECTANGLE' && !hasFill(n) && (b.width > CELL + 3 || b.height > CELL + 3)) return
    out.symbols.push(rel(n))
  }
  for (const c of tile.children ?? []) visit(c)
  return out
}

export interface HogweedSector {
  sector: string
  source: 'designer' | 'generated'
  node: FigmaNode
  census?: TileCensus
  /** The soil of the sector (drawn by the designer, or generated). */
  soil: SoilStats
  /** The sector's cells on the whole map's lattice. */
  cells: CellRect
}

/**
 * The whole hogweed map as one node tree, in the humans map's frame: every visible humans tile
 * replaced by the designer's tile for that sector, or by its generated hogweed version with
 * generated soil.
 */
export function hogweedMap(
  humansMap: FigmaNode,
  tiles: { node: FigmaNode; x: number; y: number; sector?: string }[],
  designed: DesignedTile[],
): {
  root: FigmaNode
  sectors: HogweedSector[]
  soil: SoilMap
  ground: Lattice<Ground>
} {
  const size = box(humansMap)
  const cols = Math.round(size.width / CELL)
  const rows = Math.round(size.height / CELL)
  const groundMap = new Lattice<Ground>(cols, rows, 'free')
  const fixed = new Lattice<Soil | null | undefined>(cols, rows, undefined)
  const fixedTint = new Lattice<Tint | null | undefined>(cols, rows, undefined)
  const areas: CellRect[] = []
  const water: boolean[] = []
  const each = (rect: CellRect, f: (c: number, r: number) => void) => {
    for (let r = rect.r; r < rect.r + rect.h; r++)
      for (let c = rect.c; c < rect.c + rect.w; c++) f(c, r)
  }
  /** A tile's rectangle (tile coordinates) as cells of the whole map. */
  const toCells = (t: { x: number; y: number }, b: Rect) =>
    cellsUnder({ x: b.x + t.x, y: b.y + t.y, width: b.width, height: b.height })
  const layGround = (t: { x: number; y: number }, g: TileGround) => {
    for (const b of g.fertile) each(toCells(t, b), (c, r) => groundMap.set(c, r, 'fertile'))
    for (const b of g.areas) each(toCells(t, b), (c, r) => groundMap.set(c, r, 'area'))
    for (const b of g.symbols) each(toCells(t, b), (c, r) => groundMap.set(c, r, 'symbol'))
  }

  const built = tiles.map((t) => {
    const sector = t.sector ?? t.node.name
    const tb = box(t.node)
    const cells = cellsUnder({ x: t.x, y: t.y, width: tb.width, height: tb.height })
    const own = designed.find((d) => near(d.x, t.x, 2) && near(d.y, t.y, 2))
    if (own) {
      // The designer's soil is kept as it is; free cells without a dot are blank.
      const g = readDesignedTile(own.node)
      layGround(t, g)
      each(cells, (c, r) => {
        const kind = groundMap.get(c, r)
        fixed.set(c, r, kind === 'symbol' || kind === 'area' ? null : 'blank')
        fixedTint.set(c, r, null)
      })
      for (const s of g.soil)
        fixed.set(Math.floor((t.x + s.x) / CELL), Math.floor((t.y + s.y) / CELL), s.soil)
      for (const x of g.tints) each(toCells(t, x.rect), (c, r) => fixedTint.set(c, r, x.tint))
      // Same place as the humans tile, whatever frame the designer drew it in.
      const node = {
        ...own.node,
        relativeTransform: [
          [1, 0, t.x],
          [0, 1, t.y],
        ],
      } as FigmaNode
      return { sector, source: 'designer' as const, node, cells }
    }
    const { tile, census, ground } = hogweedTile(t.node, sector)
    layGround(t, ground)
    ground.areas.forEach((b, i) => {
      areas.push(toCells(t, b))
      water.push(ground.water?.[i] ?? false)
    })
    return { sector, source: 'generated' as const, node: tile, census, cells }
  })

  const soil = generateSoil({ ground: groundMap, fixed, areas, water, fixedTint })
  const sectors: HogweedSector[] = built.map((s) => {
    const stats = soilStats(soil, groundMap, s.cells)
    if (s.source === 'designer') return { ...s, soil: stats }
    // Tints go under the grid, right above the tile's background rectangle if it has one, as
    // the designer layers them; dots on top of everything.
    const { tints, dots } = soilNodes(soil, s.cells, s.node.id)
    const kids = s.node.children ?? []
    const tb = box(s.node)
    const bgFirst =
      kids[0]?.type === 'RECTANGLE' &&
      near(box(kids[0]).width, tb.width) &&
      near(box(kids[0]).height, tb.height)
    const at = bgFirst ? 1 : 0
    const node = {
      ...s.node,
      children: [...kids.slice(0, at), ...tints, ...kids.slice(at), ...dots],
    }
    return { ...s, node, soil: stats }
  })
  return {
    root: { ...humansMap, children: sectors.map((s) => s.node) },
    sectors,
    soil,
    ground: groundMap,
  }
}

/** Ids to leave out of a designer's hogweed tile: patches (drawn by React), info box, labels. */
export function designedTileStrip(tile: FigmaNode, origin: Rect): string[] {
  const ids = [...readInfoBoxes(tile).ids, ...readLabels(tile, origin).map((l) => l.figmaId)]
  const visit = (n: FigmaNode) => {
    if (n.visible === false) return
    if (isActivePatch(n)) {
      ids.push(n.id)
      return
    }
    for (const c of n.children ?? []) visit(c)
  }
  for (const c of tile.children ?? []) visit(c)
  return ids
}
