// Finds the clickable patches in the "the whole map" frame and gives them stable ids.
//
// Classification is by shape, not by layer name: in the Figma file "hogweed S" is also
// used for the biodiversity-recovery and learning-centre symbols.
//   active patch  = a circular frame (corner radius = half its width) with a stroke and
//                   exactly one filled, centred ellipse inside ("ring with a dot")
//   cleaned patch = a lone filled circle 12-20 px across ("solid dot")
//
// Ids are labels such as "P5". A patch keeps its label across re-exports because the
// label is stored with its Figma node id in patches.geometry.json. Priority:
//   1. layer name "P5" set in Figma
//   2. a "p5" label drawn next to the patch in the map page design
//   3. the label from the previous export
//   4. the next free number, in reading order (sector, then top to bottom, left to right)

import { type FigmaNode, type Rect, solidHex, visiblePaints, walk } from './types.ts'

export type PatchSize = '1x' | '4x' | '8x'
export type PatchKind = 'white' | 'beige' | 'mint' | 'lavender'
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
  patches: FoundPatch[]
}

const INFO_BOX_TEXT = /^(.*Zone .*)\n\s*Patch\s+(.+?)\s*\n\s*Zoom/i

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
function ringDot(node: FigmaNode): FigmaNode | undefined {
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

function isCleanedDot(node: FigmaNode, parent: FigmaNode | undefined, tile: FigmaNode): boolean {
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

/** Reads the zone and sector from the "Ruropolis C21, Zone M34 / Patch M34 – A / Zoom 2X" box. */
function readInfoBox(tile: FigmaNode): { ids: string[]; zone?: string; sector?: string } {
  const ids: string[] = []
  let zone: string | undefined
  let sector: string | undefined
  for (const child of tile.children ?? []) {
    let text: string | undefined
    walk(child, (n) => {
      if (n.type === 'TEXT' && n.characters && INFO_BOX_TEXT.test(n.characters)) text = n.characters
    })
    if (text) {
      ids.push(child.id)
      const m = INFO_BOX_TEXT.exec(text)!
      zone ??= m[1].trim()
      sector ??= m[2].trim()
    }
  }
  return { ids, zone, sector }
}

export function scanMap(map: FigmaNode, kindColors: Record<string, PatchKind>): MapScan {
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
    const info = readInfoBox(node)
    infoBoxIds.push(...info.ids)
    tiles.push({ node, x: b.x, y: b.y, zone: info.zone, sector: info.sector })
  })

  const patches: FoundPatch[] = []
  const skip = new Set(infoBoxIds)
  for (const tile of tiles) {
    walk(tile.node, (n, parent) => {
      if (n.visible === false || skip.has(n.id)) return false
      const b = n.absoluteBoundingBox
      if (!b) return
      const r = rel(b, origin)
      const cx = r.x + r.width / 2
      const cy = r.y + r.height / 2
      if (cx < 0 || cy < 0 || cx > bounds.width || cy > bounds.height) return
      const dot = ringDot(n)
      if (dot || isCleanedDot(n, parent, tile.node)) {
        patches.push({
          figmaId: n.id,
          layerName: n.name,
          x: round(cx),
          y: round(cy),
          d: round(r.width),
          size: dot ? sizeClass(r.width) : '1x',
          status: dot ? 'active' : 'cleaned',
          kind: kindOf(dot ?? n, kindColors),
          zone: tile.zone,
          sector: tile.sector,
        })
        return false
      }
    })
  }
  return { width: origin.width, height: origin.height, tiles, skippedTiles, infoBoxIds, patches }
}

function round(v: number): number {
  return Math.round(v * 10) / 10
}

const LABEL = /^\s*p\s*[-–]?\s*(\d+)\s*$/i

export interface MapLabel {
  figmaId: string
  text: string
  x: number // centre, map coordinates
  y: number
  width: number
  height: number
  pinsPatch?: string // Figma id of the patch a "p5"-style label names
}

/**
 * The map tiles inside a design viewport: children that copy a tile of "the whole map"
 * (same name and size). The rest of the viewport (e.g. the side panel) is page UI.
 */
export function viewportTiles(viewport: FigmaNode, map: FigmaNode): FigmaNode[] {
  const names = new Set((map.children ?? []).map((c) => c.name))
  return (viewport.children ?? []).filter((c) => {
    const b = c.absoluteBoundingBox
    return names.has(c.name) && b && Math.round(b.width) === 1920 && Math.round(b.height) === 960
  })
}

/**
 * Text labels drawn on the map tiles of a design viewport ("p5", "spc-a2", "CLF–A1").
 * The viewport shows the tiles at the same offsets as "the whole map", so a label's
 * position relative to the viewport is its map position.
 */
export function readDesignLabels(viewport: FigmaNode, map: FigmaNode): MapLabel[] {
  const origin = viewport.absoluteBoundingBox!
  const labels: MapLabel[] = []
  for (const tile of viewportTiles(viewport, map)) {
    walk(tile, (n) => {
      if (n.visible === false) return false
      if (n.type !== 'TEXT' || !n.characters?.trim() || !n.absoluteBoundingBox) return
      if (INFO_BOX_TEXT.test(n.characters)) return
      const b = rel(n.absoluteBoundingBox, origin)
      labels.push({
        figmaId: n.id,
        text: n.characters.trim(),
        x: round(b.x + b.width / 2),
        y: round(b.y + b.height / 2),
        width: round(b.width),
        height: round(b.height),
      })
    })
  }
  return labels
}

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

export interface AssignResult {
  patches: PatchGeometry[]
  warnings: string[]
}

export function assignIds(
  found: FoundPatch[],
  previous: Map<string, string>,
  designPins: Map<string, string>,
): AssignResult {
  const warnings: string[] = []
  const taken = new Map<string, string>() // label -> figmaId
  const ids = new Map<string, string>() // figmaId -> label

  const claim = (figmaId: string, label: string, source: string) => {
    if (ids.has(figmaId)) return
    const owner = taken.get(label)
    if (owner && owner !== figmaId) {
      warnings.push(
        `${label} (${source}) for ${figmaId} is already used by ${owner}; ${figmaId} gets another id`,
      )
      return
    }
    taken.set(label, figmaId)
    ids.set(figmaId, label)
  }

  for (const p of found) {
    const m = LABEL.exec(p.layerName)
    if (m) claim(p.figmaId, 'P' + Number(m[1]), 'Figma layer name')
  }
  for (const p of found) {
    const pin = designPins.get(p.figmaId)
    if (pin) claim(p.figmaId, pin, 'map page label')
  }
  for (const p of found) {
    const prev = previous.get(p.figmaId)
    if (prev) claim(p.figmaId, prev, 'previous export')
  }

  // New patches take the lowest free number. Labels from the previous export stay
  // reserved even if their patch is gone, so stale hand-written content is not reattached.
  const reserved = new Set([...taken.keys(), ...previous.values()])
  let next = 1
  const order = [...found].sort(
    (a, b) => (a.sector ?? '').localeCompare(b.sector ?? '') || a.y - b.y || a.x - b.x,
  )
  for (const p of order) {
    if (ids.has(p.figmaId)) continue
    while (reserved.has('P' + next)) next++
    reserved.add('P' + next)
    claim(p.figmaId, 'P' + next, 'new')
  }

  const patches = order.map((p) => ({ id: ids.get(p.figmaId)!, ...p }))
  patches.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  return { patches, warnings }
}
