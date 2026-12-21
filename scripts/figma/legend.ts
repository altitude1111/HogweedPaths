// Reads a sign legend out of a home frame (scripts/figma-frames.json, `homeLegends`).
//
// Each home frame shows one signs panel open: a full-width rounded rectangle holding a title
// ("humans signs"), section headings ("Hogweed Patch", "Ecology", …) and signs, each a drawing
// with a caption 40 px under it. Nothing is named consistently in Figma, so this goes by type,
// size and position only:
// - The two sign tiles are found by their titles (text of 50–100 px). The open one is the one
//   followed by section headings; its panel is the full-width rectangle around its title.
// - Text in the panel is classified by font size: section headings (≥ 24 px) and captions.
// - Every other visible node in the panel is (part of) a sign drawing. It belongs to the nearest
//   caption below its centre, in the same column. A sign may be drawn as several loose nodes.
// - A group that contains text is a layout group: its children are read one by one. So is a
//   frame wider than a sign that contains text (since 2026-12-20 each signs tile is a frame).
//   Anything else is one drawing: a group without text (the nets), a 320 px sign frame, even
//   one with small labels inside (Growth Status).
// A drawing with no caption, or a caption with no drawing, stops the export with the node id,
// so a design change never drops a sign silently.

import { IDENTITY, type Matrix, multiply } from './draw.ts'
import type { FigmaNode, Rect } from './types.ts'

const TITLE_MIN_SIZE = 50
/** Page titles ("hogweed paths", "artifacts") are 130 px. */
const PAGE_TITLE_MIN_SIZE = 100
const HEADING_MIN_SIZE = 24
const PANEL_MIN_WIDTH = 1900
/** Frames up to this wide are drawings (signs are 320 px), wider ones layout (tiles). */
const SIGN_MAX_WIDTH = 640
/** How far a drawing's centre may sit from its caption: half a 640 px column across, … */
const MAX_DX = 320
/** … and up to this far above the caption's top (a 400 px net centre sits 240 above). */
const MAX_DY = 440

/** A node with its transform relative to the home frame. */
export interface PlacedNode {
  node: FigmaNode
  transform: Matrix
}

export interface LegendSign {
  caption: string
  /** The caption's text box, in frame coordinates. */
  captionBox: Rect
  /** The drawing's painted bounds (strokes included), in frame coordinates. */
  box: Rect
  nodes: PlacedNode[]
}

export interface LegendSection {
  heading: string
  box: Rect
  signs: LegendSign[]
}

export interface Legend {
  title: string
  titleBox: Rect
  /** The open panel, in frame coordinates. */
  panel: Rect
  /** The height of the closed tile for the other sign group (the other full-width rectangles). */
  closedHeight: number
  sections: LegendSection[]
}

export class LegendError extends Error {}

function fail(message: string): never {
  throw new LegendError(message)
}

const visible = (n: FigmaNode) => n.visible !== false

function hasText(n: FigmaNode): boolean {
  return n.type === 'TEXT' || (n.children ?? []).some((c) => visible(c) && hasText(c))
}

function bounds(n: FigmaNode, key: 'absoluteBoundingBox' | 'absoluteRenderBounds'): Rect {
  const b = (n[key] as Rect | null | undefined) ?? n.absoluteBoundingBox
  if (!b) fail(`${n.id} "${n.name}": no bounding box`)
  return b
}

function relative(b: Rect, origin: Rect): Rect {
  return { x: b.x - origin.x, y: b.y - origin.y, width: b.width, height: b.height }
}

function union(rects: Rect[]): Rect {
  const x0 = Math.floor(Math.min(...rects.map((r) => r.x)))
  const y0 = Math.floor(Math.min(...rects.map((r) => r.y)))
  const x1 = Math.ceil(Math.max(...rects.map((r) => r.x + r.width)))
  const y1 = Math.ceil(Math.max(...rects.map((r) => r.y + r.height)))
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

const centerX = (r: Rect) => r.x + r.width / 2
const centerY = (r: Rect) => r.y + r.height / 2

function fontSize(n: FigmaNode): number {
  return (n.style?.fontSize as number | undefined) ?? 0
}

function text(n: FigmaNode): string {
  return (n.characters ?? '').replace(/\s+/g, ' ').trim()
}

/** The frame's visible leaves for layout: layout groups and frames opened up, transforms composed. */
function items(frame: FigmaNode): PlacedNode[] {
  const out: PlacedNode[] = []
  const visit = (n: FigmaNode, parent: Matrix) => {
    if (!visible(n)) return
    const transform = multiply(parent, (n.relativeTransform as Matrix | undefined) ?? IDENTITY)
    const layout =
      n.type === 'GROUP' ||
      (n.type === 'FRAME' && (n.absoluteBoundingBox?.width ?? 0) > SIGN_MAX_WIDTH)
    if (layout && hasText(n)) {
      for (const c of n.children ?? []) visit(c, transform)
    } else {
      out.push({ node: n, transform })
    }
  }
  for (const c of frame.children ?? []) visit(c, IDENTITY)
  return out
}

export function readLegend(frame: FigmaNode): Legend {
  const origin = bounds(frame, 'absoluteBoundingBox')
  const all = items(frame)
  const box = (p: PlacedNode) => relative(bounds(p.node, 'absoluteBoundingBox'), origin)
  const contains = (r: Rect, p: PlacedNode) => {
    const cy = centerY(box(p))
    return cy > r.y && cy < r.y + r.height
  }

  // The two sign tiles: their titles, and the full-width rectangles drawn around them.
  // Nav tile labels have the same size but come three to a row; a sign title is alone in its row.
  const tileSized = all.filter(
    (p) =>
      p.node.type === 'TEXT' &&
      fontSize(p.node) >= TITLE_MIN_SIZE &&
      fontSize(p.node) < PAGE_TITLE_MIN_SIZE,
  )
  const overlaps = (a: Rect, b: Rect) => a.y < b.y + b.height && b.y < a.y + a.height
  const titles = tileSized
    .filter((p) => !tileSized.some((q) => q !== p && overlaps(box(p), box(q))))
    .sort((a, b) => box(a).y - box(b).y)
  if (titles.length !== 2)
    fail(
      `frame ${frame.id}: expected two sign tile titles (${TITLE_MIN_SIZE}–${PAGE_TITLE_MIN_SIZE} px text), found ${titles.length}`,
    )
  const wide = all.filter((p) => p.node.type === 'RECTANGLE' && box(p).width >= PANEL_MIN_WIDTH)
  const tileOf = (title: PlacedNode) =>
    wide
      .map(box)
      .filter((r) => r.y <= box(title).y && r.y + r.height >= box(title).y + box(title).height)
      .sort((a, b) => a.height - b.height)[0]

  // The open tile is the one followed by section headings.
  const isHeading = (p: PlacedNode) =>
    p.node.type === 'TEXT' &&
    fontSize(p.node) >= HEADING_MIN_SIZE &&
    fontSize(p.node) < TITLE_MIN_SIZE
  const openIndex = titles.findIndex((t, i) =>
    all.some(
      (p) => isHeading(p) && box(p).y > box(t).y && (i === 1 || box(p).y < box(titles[1]).y),
    ),
  )
  if (openIndex < 0) fail(`frame ${frame.id}: neither sign tile is open (no section headings)`)
  const title = titles[openIndex]
  const closedTile = tileOf(titles[1 - openIndex])
  if (!closedTile) fail(`frame ${frame.id}: the closed sign tile has no full-width rectangle`)
  const closedHeight = closedTile.height

  // The open panel is the rectangle around its title. An early draft of the hogweed frame had
  // none: then it runs from the title's place in a closed tile down to the next tile.
  let panel = tileOf(title)
  if (!panel || panel.height <= closedHeight) {
    const top = box(title).y - (box(titles[1 - openIndex]).y - closedTile.y)
    const below = wide
      .map(box)
      .filter((r) => r.y > box(title).y)
      .sort((a, b) => a.y - b.y)[0]
    if (!below) fail(`frame ${frame.id}: can't find where the open signs panel ends`)
    panel = { x: closedTile.x, y: top, width: closedTile.width, height: below.y - top }
  }

  const inPanel = all.filter(
    (p) => p !== title && contains(panel, p) && box(p).y > box(title).y && !wide.includes(p),
  )
  const texts = inPanel.filter((p) => p.node.type === 'TEXT')
  const stray = texts.find((p) => fontSize(p.node) >= TITLE_MIN_SIZE)
  if (stray) fail(`frame ${frame.id}: unexpected large text ${stray.node.id} in the signs panel`)
  const headings = texts.filter(isHeading).sort((a, b) => box(a).y - box(b).y)
  const captions = texts.filter((p) => fontSize(p.node) < HEADING_MIN_SIZE)
  const drawings = inPanel.filter((p) => p.node.type !== 'TEXT')

  // Each drawing goes to the nearest caption below its centre, in the same column.
  const parts = new Map<PlacedNode, PlacedNode[]>(captions.map((c) => [c, []]))
  for (const d of drawings) {
    const b = box(d)
    let best: { caption: PlacedNode; dy: number; dx: number } | undefined
    for (const c of captions) {
      const cb = box(c)
      const dx = Math.abs(centerX(b) - centerX(cb))
      const dy = cb.y - centerY(b)
      if (dx > MAX_DX || dy <= 0 || dy > MAX_DY) continue
      if (!best || dy < best.dy || (dy === best.dy && dx < best.dx)) best = { caption: c, dy, dx }
    }
    if (!best)
      fail(
        `frame ${frame.id}: ${d.node.type} ${d.node.id} "${d.node.name}" in the signs panel has no caption under it`,
      )
    parts.get(best.caption)!.push(d)
  }

  const signs: LegendSign[] = captions.map((c) => {
    const nodes = parts.get(c)!
    if (!nodes.length)
      fail(`frame ${frame.id}: caption ${c.node.id} "${text(c.node)}" has no sign above it`)
    return {
      caption: text(c.node),
      captionBox: box(c),
      box: union(nodes.map((p) => relative(bounds(p.node, 'absoluteRenderBounds'), origin))),
      nodes,
    }
  })

  // Sections: the signs under each heading, in reading order (rows, then left to right).
  const sections: LegendSection[] = headings.map((h) => ({
    heading: text(h.node),
    box: box(h),
    signs: [],
  }))
  for (const s of signs) {
    const section = sections.findLast((sec) => sec.box.y < s.box.y)
    if (!section)
      fail(`frame ${frame.id}: sign "${s.caption}" sits above the first section heading`)
    section.signs.push(s)
  }
  for (const sec of sections) {
    if (!sec.signs.length) fail(`frame ${frame.id}: section "${sec.heading}" has no signs`)
    sec.signs.sort((a, b) =>
      Math.abs(a.captionBox.y - b.captionBox.y) > 30
        ? a.captionBox.y - b.captionBox.y
        : a.captionBox.x - b.captionBox.x,
    )
  }

  return {
    title: text(title.node),
    titleBox: box(title),
    panel,
    closedHeight,
    sections,
  }
}

/**
 * A stand-in frame holding one sign's nodes, positioned so that the sign's painted bounds start
 * at (0, 0). drawSvg() draws it like any node.
 */
export function signRoot(sign: LegendSign): FigmaNode {
  const { x, y, width, height } = sign.box
  const shift: Matrix = [
    [1, 0, -x],
    [0, 1, -y],
  ]
  return {
    id: `legend:${sign.nodes[0].node.id}`,
    name: sign.caption,
    type: 'FRAME',
    size: { x: width, y: height },
    relativeTransform: IDENTITY,
    fills: [],
    strokes: [],
    clipsContent: false,
    children: sign.nodes.map((p) => ({
      ...p.node,
      relativeTransform: multiply(shift, p.transform),
    })),
  }
}

/** File-name slug for a caption: "Carbon Dioxide (CO₂)" → "carbon-dioxide-co2". */
export function slug(caption: string): string {
  return caption
    .normalize('NFKD')
    .replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
