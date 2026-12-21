// Finds the clickable patches in the "the whole map" frame and gives them stable ids.
//
// Classification is by shape, not by layer name: in the Figma file "hogweed S" is also
// used for the biodiversity-recovery and learning-centre symbols.
//   active patch  = a circular frame (corner radius = half its width) with a stroke and
//                   exactly one filled, centred ellipse inside ("ring with a dot"), or the
//                   Antimoneia sign stroked in the Antimonea patch colour (since 2026-12-20)
//   cleaned patch = a lone filled circle 12-20 px across ("solid dot")
//
// Ids are labels such as "P5". A patch keeps its label across re-exports because the
// label is stored with its Figma node id in patches.geometry.json. Priority:
//   1. layer name "P5" set in Figma
//   2. a "p5" place label drawn next to the patch on the map
//   3. the label from the previous export, by Figma node id
//   4. the label of the previous export's patch at the same place (centre within ±4 map units)
//      and of the same size, when the node id is new (the designer rebuilt the layers)
//   5. the next free number, in reading order (sector, then top to bottom, left to right)

import { type FigmaNode, type Rect, solidHex, visiblePaints, walk } from './types.ts'

export type PatchSize = '1x' | '4x' | '8x'
/** Patch types (PLAN-v2 section 3, "Patch types"): read from the patch-* colour tokens. */
export type PatchKind = 'white' | 'yellow' | 'antimonea'
export type PatchStatus = 'active' | 'cleaned'

export interface FoundPatch {
  figmaId: string
  layerName: string
  x: number // centre, map coordinates
  y: number
  d: number // diameter in map units
  size: PatchSize
  status: PatchStatus
  kind: PatchKind
  zone?: string
  sector?: string
}

export interface PatchGeometry extends FoundPatch {
  id: string
}

export interface Tile {
  node: FigmaNode
  x: number // offset in map coordinates
  y: number
  zone?: string
  sector?: string
}

export interface MapScan {
  width: number
  height: number
  tiles: Tile[]
  skippedTiles: { id: string; name: string; reason: string }[]
  infoBoxIds: string[]
  labels: MapLabel[]
  patches: FoundPatch[]
}

/**
 * The info box text: "Ruropolis C21, Zone M34 / Sector M34 – E / Zoom 2X" (until 2026-12-13
 * "Patch M34 – E"), or on sector A "Ruropolis C21, / Sector M34, Zone A / Zoom 2X".
 */
const INFO_BOX_TEXT = /^(.*?)\s*\n\s*(?:Patch|Sector)\s+(.+?)\s*\n\s*Zoom/i

/** The largest an info box ("legend A" or the "zoom" group around it) is drawn. */
const INFO_BOX_MAX = { width: 500, height: 170 }

function rel(b: Rect, origin: Rect): Rect {
  return { x: b.x - origin.x, y: b.y - origin.y, width: b.width, height: b.height }
}

function contains(outer: Rect, inner: Rect, tolerance = 0.5): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.height <= outer.y + outer.height + tolerance
  )
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? w * h : 0
}

function isOpaque(node: FigmaNode): boolean {
  return visiblePaints(node.fills).some(
    (p) => p.type === 'SOLID' && (p.opacity ?? 1) * (p.color?.a ?? 1) >= 0.999,
  )
}

export function sizeClass(diameter: number): PatchSize {
  if (diameter <= 60) return '1x'
  if (diameter <= 120) return '4x'
  return '8x'
}

function isCircle(b: Rect): boolean {
  return Math.abs(b.width - b.height) < 1
}

/** Ring with a dot: returns the dot, or undefined. */
export function ringDot(node: FigmaNode): FigmaNode | undefined {
  const b = node.absoluteBoundingBox
  if (node.type !== 'FRAME' || !b || !isCircle(b)) return undefined
  if ((node.cornerRadius ?? 0) < b.width / 2 - 1) return undefined
  if (visiblePaints(node.strokes).length === 0) return undefined
  const kids = (node.children ?? []).filter((c) => c.visible !== false)
  if (kids.length !== 1 || kids[0].type !== 'ELLIPSE') return undefined
  const dot = kids[0]
  const db = dot.absoluteBoundingBox
  if (!db || !isCircle(db) || !solidHex(visiblePaints(dot.fills)[0])) return undefined
  const ratio = db.width / b.width
  if (ratio < 0.1 || ratio > 0.35) return undefined
  const off = Math.hypot(
    db.x + db.width / 2 - (b.x + b.width / 2),
    db.y + db.height / 2 - (b.y + b.height / 2),
  )
  return off <= 2 ? dot : undefined
}

/**
 * An Antimonea patch: the Antimoneia sign (a leaf over a stem) in a stroked circle of 60 units or
 * more, holding nothing but stroked lines. The 40 unit circles with lines inside are the
 * biodiversity signs, not patches.
 */
export function antimoneaSign(node: FigmaNode): boolean {
  const b = node.absoluteBoundingBox
  if (node.type !== 'FRAME' || !b || !isCircle(b) || b.width < 60) return false
  if ((node.cornerRadius ?? 0) < b.width / 2 - 1) return false
  if (visiblePaints(node.strokes).length === 0 || visiblePaints(node.fills).length > 0) return false
  const kids = (node.children ?? []).filter((c) => c.visible !== false)
  return (
    kids.length >= 2 &&
    kids.every((k) => k.type === 'VECTOR' && visiblePaints(k.strokes).length > 0)
  )
}

/** An active patch of any type: a ring with a dot or an Antimonea sign. */
export function isActivePatch(node: FigmaNode): boolean {
  return !!ringDot(node) || antimoneaSign(node)
}

export function isCleanedDot(
  node: FigmaNode,
  parent: FigmaNode | undefined,
  tile: FigmaNode,
): boolean {
  const b = node.absoluteBoundingBox
  if (node.type !== 'ELLIPSE' || !b || !isCircle(b)) return false
  if (b.width < 12 || b.width > 20) return false
  if (!solidHex(visiblePaints(node.fills)[0]) || visiblePaints(node.strokes).length > 0)
    return false
  // A dot inside a symbol frame (e.g. a supply market square) is part of that symbol.
  return parent === tile || parent?.type === 'GROUP'
}

function kindOf(node: FigmaNode, kindColors: Record<string, PatchKind>): PatchKind {
  const hex = solidHex(visiblePaints(node.fills)[0])?.slice(0, 7).toLowerCase()
  return (hex && kindColors[hex]) || 'white'
}

/**
 * The info boxes of a tile ("Ruropolis C21, Zone M34 / Patch M34 – A / Zoom 2X", compass and
 * zoom buttons): for each such text, its largest ancestor that is still box-sized. Some boxes sit
 * inside a tile's "grid h" group, so the group itself must not count as the box.
 */
export function readInfoBoxes(tile: FigmaNode): { ids: string[]; zone?: string; sector?: string } {
  const ids: string[] = []
  let zone: string | undefined
  let sector: string | undefined
  const visit = (n: FigmaNode, path: FigmaNode[]) => {
    if (n.visible === false) return
    if (n.type === 'TEXT' && n.characters && INFO_BOX_TEXT.test(n.characters)) {
      const box = path.find((a) => {
        const b = a.absoluteBoundingBox
        return b && b.width <= INFO_BOX_MAX.width && b.height <= INFO_BOX_MAX.height
      })
      if (box && !ids.includes(box.id)) ids.push(box.id)
      const m = INFO_BOX_TEXT.exec(n.characters)!
      // Sector A's box swaps the terms ("Sector M34, Zone A"): its first line names no zone.
      if (/Zone\s+\S/.test(m[1])) zone ??= m[1].trim()
      sector ??= m[2].trim()
      return
    }
    for (const c of n.children ?? []) visit(c, [...path, c])
  }
  for (const c of tile.children ?? []) visit(c, [c])
  return { ids, zone, sector }
}

export interface MapLabel {
  figmaId: string // the label's frame
  text: string
  x: number // text centre, map coordinates
  y: number
  width: number // text size
  height: number
  /** The background-coloured box behind the text, which breaks the lines under it. */
  box: Rect
  /** The box's colour when it isn't the map background: a label on a forest or water area. */
  fill?: string
  pinsPatch?: string // Figma id of the patch a "p5"-style label names
}

/**
 * The fill colours of a tile's areas (forest, water: outlined frames with a fill of their own,
 * since 2026-12-20), on which labels sit in the area's colour.
 */
function areaFills(tile: FigmaNode): Set<string> {
  const fills = new Set<string>()
  walk(tile, (n) => {
    if (n.visible === false) return false
    const b = n.absoluteBoundingBox
    const fill = solidHex(visiblePaints(n.fills)[0])
    if (n !== tile && n.type === 'FRAME' && b && b.width >= 80 && b.height >= 80 && fill)
      if (visiblePaints(n.strokes).length > 0) fills.add(fill)
  })
  return fills
}

/**
 * Place labels ("oak trees alley", "spc-a2", "Rf–A1", "wl m34–e"): frames that hold a single
 * text, filled with the tile background colour, or with an area's colour for a label on that
 * area. Their position relative to the map is their map position.
 */
export function readLabels(tile: FigmaNode, origin: Rect): MapLabel[] {
  const bg = solidHex(visiblePaints(tile.fills)[0])
  const onArea = areaFills(tile)
  const labels: MapLabel[] = []
  walk(tile, (n) => {
    if (n.visible === false) return false
    if (n === tile || n.type !== 'FRAME' || !n.absoluteBoundingBox) return
    const kids = (n.children ?? []).filter((c) => c.visible !== false)
    const fill = solidHex(visiblePaints(n.fills)[0])
    if (kids.length !== 1 || kids[0].type !== 'TEXT' || !bg || !fill) return
    if (fill !== bg && !(onArea.has(fill) && n.absoluteBoundingBox.height <= 40)) return
    const t = kids[0]
    if (!t.characters?.trim() || !t.absoluteBoundingBox || INFO_BOX_TEXT.test(t.characters)) return
    const b = rel(t.absoluteBoundingBox, origin)
    const box = rel(n.absoluteBoundingBox, origin)
    labels.push({
      figmaId: n.id,
      text: t.characters.trim(),
      x: round(b.x + b.width / 2),
      y: round(b.y + b.height / 2),
      width: round(b.width),
      height: round(b.height),
      box: { x: round(box.x), y: round(box.y), width: round(box.width), height: round(box.height) },
      ...(fill !== bg ? { fill } : {}),
    })
    return false
  })
  return labels
}

/** The visible tiles of a map frame, with the reasons the others are left out. */
export function mapTiles(map: FigmaNode): Pick<MapScan, 'tiles' | 'skippedTiles' | 'infoBoxIds'> {
  const origin = map.absoluteBoundingBox!
  const bounds: Rect = { x: 0, y: 0, width: origin.width, height: origin.height }
  const tiles: Tile[] = []
  const skippedTiles: MapScan['skippedTiles'] = []
  const infoBoxIds: string[] = []
  const children = (map.children ?? []).filter((c) => c.absoluteBoundingBox)

  children.forEach((node, i) => {
    const b = rel(node.absoluteBoundingBox!, origin)
    if (node.visible === false) {
      skippedTiles.push({ id: node.id, name: node.name, reason: 'hidden' })
      return
    }
    if (overlapArea(b, bounds) === 0) {
      skippedTiles.push({ id: node.id, name: node.name, reason: 'outside the map frame' })
      return
    }
    // Later siblings are drawn on top. A tile fully under an opaque later one is never seen.
    const cover = children
      .slice(i + 1)
      .find(
        (s) =>
          s.visible !== false && isOpaque(s) && contains(rel(s.absoluteBoundingBox!, origin), b),
      )
    if (cover) {
      skippedTiles.push({ id: node.id, name: node.name, reason: `covered by ${cover.id}` })
      return
    }
    const info = readInfoBoxes(node)
    infoBoxIds.push(...info.ids)
    tiles.push({ node, x: b.x, y: b.y, zone: info.zone })
  })
  // A tile whose box names no zone (sector A's) is in the zone the others name.
  const zones = tiles.map((t) => t.zone).filter((z) => z !== undefined)
  const common = zones.sort(
    (a, b) => zones.filter((z) => z === b).length - zones.filter((z) => z === a).length,
  )[0]
  for (const t of tiles) {
    t.zone ??= common
    t.sector = sectorAt({ ...t.node.absoluteBoundingBox!, x: t.x, y: t.y }, t.zone)
  }
  return { tiles, skippedTiles, infoBoxIds }
}

/**
 * Sector name by position: A B C on the top row, D E F, then G H I, as named in the zone
 * ("M34 – A"). Not read from the info boxes: on 2026-12-13 several tiles carried a copy of
 * sector A's box. Since 2026-12-20 every box agrees with this naming (PLAN-v2 open question 7).
 */
export function sectorAt(b: Rect, zone: string | undefined): string | undefined {
  const col = Math.round(b.x / 1920)
  const row = Math.round(b.y / 960)
  if (col < 0 || col > 2 || row < 0 || row > 2) return undefined
  const code = zone && /Zone\s+(\S+)/.exec(zone)?.[1]
  const letter = 'ABCDEFGHI'[row * 3 + col]
  return code ? `${code} – ${letter}` : letter
}

/** Patches (ring with a dot, or solid dot) in one tile, in map coordinates. */
export function findPatches(
  tile: Tile,
  origin: Rect,
  kindColors: Record<string, PatchKind>,
  skip: Set<string>,
): FoundPatch[] {
  const patches: FoundPatch[] = []
  walk(tile.node, (n, parent) => {
    if (n.visible === false || skip.has(n.id)) return false
    const b = n.absoluteBoundingBox
    if (!b) return
    const r = rel(b, origin)
    const cx = r.x + r.width / 2
    const cy = r.y + r.height / 2
    if (cx < 0 || cy < 0 || cx > origin.width || cy > origin.height) return
    const dot = ringDot(n)
    const sign = !dot && antimoneaSign(n)
    if (dot || sign || isCleanedDot(n, parent, tile.node)) {
      const active = !!dot || sign
      patches.push({
        figmaId: n.id,
        layerName: n.name,
        x: round(cx),
        y: round(cy),
        d: round(r.width),
        size: active ? sizeClass(r.width) : '1x',
        status: active ? 'active' : 'cleaned',
        kind: sign ? 'antimonea' : kindOf(dot ?? n, kindColors),
        zone: tile.zone,
        sector: tile.sector,
      })
      return false
    }
  })
  return patches
}

export function scanMap(map: FigmaNode, kindColors: Record<string, PatchKind>): MapScan {
  const origin = map.absoluteBoundingBox!
  const { tiles, skippedTiles, infoBoxIds } = mapTiles(map)
  const skip = new Set(infoBoxIds)
  const labels = tiles.flatMap((t) => readLabels(t.node, origin))
  for (const l of labels) skip.add(l.figmaId)
  const patches = tiles.flatMap((t) => findPatches(t, origin, kindColors, skip))
  return {
    width: origin.width,
    height: origin.height,
    tiles,
    skippedTiles,
    infoBoxIds,
    labels,
    patches,
  }
}

function round(v: number): number {
  return Math.round(v * 10) / 10
}

const LABEL = /^\s*p\s*[-–]?\s*(\d+)\s*$/i

/** Pins "p5"-style labels to the nearest patch (label centre to patch edge, within maxDistance). */
export function pinsFromLabels(
  labels: MapLabel[],
  patches: FoundPatch[],
  maxDistance = 60,
): Map<string, string> {
  const pins = new Map<string, string>()
  for (const label of labels) {
    const m = LABEL.exec(label.text)
    if (!m) continue
    let best: FoundPatch | undefined
    let bestDist = Infinity
    for (const p of patches) {
      const dist = Math.max(0, Math.hypot(p.x - label.x, p.y - label.y) - p.d / 2)
      if (dist < bestDist) {
        best = p
        bestDist = dist
      }
    }
    if (best && bestDist <= maxDistance) {
      pins.set(best.figmaId, 'P' + Number(m[1]))
      label.pinsPatch = best.figmaId
    }
  }
  return pins
}

/** How far, in map units, a rebuilt patch may sit from where it was and still keep its id. */
export const POSITION_TOLERANCE = 4

export interface AssignResult {
  patches: PatchGeometry[]
  warnings: string[]
  /** How each patch got its id. */
  counts: { name: number; label: number; node: number; position: number; new: number }
}

export function assignIds(
  found: FoundPatch[],
  previous: PatchGeometry[],
  designPins: Map<string, string>,
): AssignResult {
  const warnings: string[] = []
  const taken = new Map<string, string>() // label -> figmaId
  const ids = new Map<string, string>() // figmaId -> label
  const counts = { name: 0, label: 0, node: 0, position: 0, new: 0 }

  const claim = (figmaId: string, label: string, source: keyof typeof counts, why: string) => {
    if (ids.has(figmaId)) return
    const owner = taken.get(label)
    if (owner && owner !== figmaId) {
      if (source !== 'position')
        warnings.push(
          `${label} (${why}) for ${figmaId} is already used by ${owner}; ${figmaId} gets another id`,
        )
      return
    }
    taken.set(label, figmaId)
    ids.set(figmaId, label)
    counts[source]++
  }

  for (const p of found) {
    const m = LABEL.exec(p.layerName)
    if (m) claim(p.figmaId, 'P' + Number(m[1]), 'name', 'Figma layer name')
  }
  for (const p of found) {
    const pin = designPins.get(p.figmaId)
    if (pin) claim(p.figmaId, pin, 'label', 'map label')
  }
  // A layer inside an instance has the id "I<instance>;<layer in the component>": the layer's
  // own id is the last part (sector A became an instance on 2026-12-20).
  const own = (figmaId: string) => figmaId.split(';').pop()!
  const byNode = new Map(previous.map((p) => [own(p.figmaId), p.id]))
  for (const p of found) {
    const prev = byNode.get(own(p.figmaId))
    if (prev) claim(p.figmaId, prev, 'node', 'previous export')
  }
  for (const p of found) {
    if (ids.has(p.figmaId)) continue
    const match = previous.find(
      (q) =>
        !taken.has(q.id) &&
        q.size === p.size &&
        q.status === p.status &&
        Math.abs(q.x - p.x) <= POSITION_TOLERANCE &&
        Math.abs(q.y - p.y) <= POSITION_TOLERANCE,
    )
    if (match) claim(p.figmaId, match.id, 'position', 'same place in the previous export')
  }

  // New patches take the lowest free number. Labels from the previous export stay
  // reserved even if their patch is gone, so stale hand-written content is not reattached.
  const reserved = new Set([...taken.keys(), ...previous.map((p) => p.id)])
  let next = 1
  const order = [...found].sort(
    (a, b) => (a.sector ?? '').localeCompare(b.sector ?? '') || a.y - b.y || a.x - b.x,
  )
  for (const p of order) {
    if (ids.has(p.figmaId)) continue
    while (reserved.has('P' + next)) next++
    reserved.add('P' + next)
    claim(p.figmaId, 'P' + next, 'new', 'new')
  }

  const patches = order.map((p) => ({ id: ids.get(p.figmaId)!, ...p }))
  patches.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  return { patches, warnings, counts }
}
