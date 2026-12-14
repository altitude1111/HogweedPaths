// The hogweed view of the map (PLAN.md, section 14): the same ground as the plant senses it.
//
// A sector the designer has drawn in the hogweed style is used as it is. Every other sector is
// generated from its humans tile by the symbol rules below, which were measured by matching
// the designer's hogweed sector A against the humans sector A:
//   kept as they are:  grid, zone outlines, hogweed patches of every kind (ring with a dot,
//                      super, recovering, dried), Antimoneia
//   infertile patch    -> dried patch (the small inner ring is dropped)
//   removed:           cleaned patches, biodiversity recovery and loss, observation spots,
//                      hogweed paths (arrows), place labels, info boxes
//   facilities         -> obstruction: one outlined 40×40 square per 40-unit cell they cover
//   biomass, water     -> obstruction area: the same rectangle without its hatching
//   agricultural areas -> left empty (nutrient-rich soil comes with Phase 7)
// No soil is generated yet (Phase 7).
//
// Classification is by shape, as for patches (layer names can't be trusted). A symbol the
// rules don't recognise throws, with its node id: it is never kept or dropped silently.

import { readInfoBoxes, readLabels, ringDot } from './patches.ts'
import { type FigmaNode, type Rect, solidHex, visiblePaints } from './types.ts'

/** The map lattice: grid cells and obstruction squares are 40 map units. */
export const CELL = 40

export type SymbolKind =
  | 'background'
  | 'grid line'
  | 'group'
  | 'outline'
  | 'hogweed patch'
  | 'recovering patch'
  | 'dried patch'
  | 'infertile patch'
  | 'antimoneia'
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

export const RULES: Record<SymbolKind, Rule> = {
  background: 'keep',
  'grid line': 'keep',
  group: 'recurse',
  outline: 'keep',
  'hogweed patch': 'keep', // stripped from the base layer later: the React patch layer draws it
  'recovering patch': 'keep',
  'dried patch': 'keep',
  'infertile patch': 'to dried patch',
  antimoneia: 'keep',
  'biodiversity recovery': 'remove',
  'biodiversity loss': 'remove',
  'cleaned patch': 'remove',
  'observation spot': 'remove',
  'hogweed path': 'remove',
  'place label': 'remove',
  'info box': 'remove',
  facility: 'to obstruction squares',
  'biomass or water': 'to obstruction area',
  'agricultural area': 'remove',
}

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
export function classify(
  n: FigmaNode,
  ctx: { tile: FigmaNode; bg: string | undefined; infoBoxes: Set<string> },
): SymbolKind | undefined {
  const b = box(n)
  const t = box(ctx.tile)
  const kids = visibleKids(n)
  const fill = solidHex(visiblePaints(n.fills)[0])

  if (ctx.infoBoxes.has(n.id)) return 'info box'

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
    if (ringDot(n)) return 'hogweed patch'
    if (kids.length === 0) return 'dried patch'
    if (kids.length === 1 && kids[0].type === 'ELLIPSE') {
      const k = kids[0]
      if (isPartialArc(k) && hasFill(k)) return 'recovering patch'
      if (!hasFill(k) && hasStroke(k) && box(k).width < b.width / 2) return 'infertile patch'
      return undefined
    }
    if (kids.every((k) => k.type === 'VECTOR' && hasStroke(k))) {
      // Antimoneia: a leaf in an 80 unit circle; the 40 unit signs are umbels (3 lines) or an X.
      if (b.width >= 60 && kids.length === 4) return 'antimoneia'
      if (kids.length === 3) return 'biodiversity recovery'
      if (kids.length === 2) return 'biodiversity loss'
    }
    return undefined
  }

  // Areas: frames filled with the background colour and outlined.
  if (fill && fill === ctx.bg && hasStroke(n) && b.width >= CELL * 2) {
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

function hasText(n: FigmaNode): boolean {
  return n.type === 'TEXT' || (n.children ?? []).some(hasText)
}

export interface TileCensus {
  counts: Partial<Record<SymbolKind, number>>
  unknown: string[]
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
): { tile: FigmaNode; census: TileCensus } {
  const bg = solidHex(visiblePaints(tile.fills)[0])
  const infoBoxes = new Set(readInfoBoxes(tile).ids)
  const ctx = { tile, bg, infoBoxes }
  const origin = box(tile)
  const census: TileCensus = { counts: {}, unknown: [] }

  const convert = (n: FigmaNode, parent: FigmaNode): FigmaNode[] => {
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
    switch (RULES[kind]) {
      case 'keep':
        return [n]
      case 'remove':
        return []
      case 'recurse': {
        if (!isTranslation(n.relativeTransform))
          throw new Error(`Hogweed view: rotated group "${n.name}" (${n.id}) in sector ${sector}`)
        const children = (n.children ?? []).flatMap((c) => convert(c, n))
        return children.length ? [{ ...n, children }] : []
      }
      case 'to dried patch':
        return [{ ...n, children: [] }]
      case 'to obstruction area':
        return [{ ...n, children: [] }]
      case 'to obstruction squares': {
        // Squares are placed in the parent's coordinates; parents here are the tile or
        // unrotated groups, so that is the parent's box offset.
        const pb = parent === tile ? origin : box(parent)
        const b = box(n)
        const rel = { x: b.x - origin.x, y: b.y - origin.y, width: b.width, height: b.height }
        return footprint(rel).map(([c, r]) =>
          obstructionSquare(n.id, c * CELL - (pb.x - origin.x), r * CELL - (pb.y - origin.y), n),
        )
      }
    }
  }

  const children = (tile.children ?? []).flatMap((c) => convert(c, tile))
  if (census.unknown.length)
    throw new Error(
      `Hogweed view: sector ${sector} has map symbols the rules don't know (PLAN.md, section 14). ` +
        `Add a rule in scripts/figma/hogweed.ts:\n  ${census.unknown.join('\n  ')}`,
    )
  return { tile: { ...tile, children }, census }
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

export interface DesignedTile {
  node: FigmaNode
  /** Offset in map coordinates: which sector it is. */
  x: number
  y: number
  dots: number
}

/**
 * Tiles in "the whole map hogweed" that the designer has drawn in the hogweed style, wherever
 * they sit in it (top level, or inside a frame such as `focus`). One per sector: the one with
 * the most soil dots.
 */
export function designedTiles(hogweedMap: FigmaNode): DesignedTile[] {
  const origin = box(hogweedMap)
  const found = new Map<string, DesignedTile>()
  const visit = (n: FigmaNode, depth: number) => {
    if (n.visible === false) return
    const b = box(n)
    if (n.type === 'FRAME' && near(b.width, 1920) && near(b.height, 960)) {
      const dots = soilDots(n)
      if (dots >= DESIGNED_MIN_DOTS) {
        const x = Math.round((b.x - origin.x) / 1920) * 1920
        const y = Math.round((b.y - origin.y) / 960) * 960
        const prev = found.get(`${x},${y}`)
        if (!prev || prev.dots < dots) found.set(`${x},${y}`, { node: n, x, y, dots })
        return
      }
    }
    if (depth < 2) for (const c of n.children ?? []) visit(c, depth + 1)
  }
  for (const c of hogweedMap.children ?? []) visit(c, 1)
  return [...found.values()]
}

export interface HogweedSector {
  sector: string
  source: 'designer' | 'generated'
  node: FigmaNode
  census?: TileCensus
}

/**
 * The whole hogweed map as one node tree, in the humans map's frame: every visible humans tile
 * replaced by the designer's tile for that sector, or by its generated hogweed version.
 */
export function hogweedMap(
  humansMap: FigmaNode,
  tiles: { node: FigmaNode; x: number; y: number; sector?: string }[],
  designed: DesignedTile[],
): { root: FigmaNode; sectors: HogweedSector[] } {
  const sectors: HogweedSector[] = []
  const children = tiles.map((t) => {
    const sector = t.sector ?? t.node.name
    const own = designed.find((d) => near(d.x, t.x, 2) && near(d.y, t.y, 2))
    if (own) {
      sectors.push({ sector, source: 'designer', node: own.node })
      // Same place as the humans tile, whatever frame the designer drew it in.
      return {
        ...own.node,
        relativeTransform: [
          [1, 0, t.x],
          [0, 1, t.y],
        ],
      } as FigmaNode
    }
    const { tile, census } = hogweedTile(t.node, sector)
    sectors.push({ sector, source: 'generated', node: tile, census })
    return tile
  })
  return { root: { ...humansMap, children }, sectors }
}

/** Ids to leave out of a designer's hogweed tile: patches (drawn by React), info box, labels. */
export function designedTileStrip(tile: FigmaNode, origin: Rect): string[] {
  const ids = [...readInfoBoxes(tile).ids, ...readLabels(tile, origin).map((l) => l.figmaId)]
  const visit = (n: FigmaNode) => {
    if (n.visible === false) return
    if (ringDot(n)) {
      ids.push(n.id)
      return
    }
    for (const c of n.children ?? []) visit(c)
  }
  for (const c of tile.children ?? []) visit(c)
  return ids
}
