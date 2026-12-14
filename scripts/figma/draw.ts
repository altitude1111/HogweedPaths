// Draws SVG straight from the Figma file JSON, so the export needs no render calls.
//
// The file is fetched with `geometry=paths`, which gives every node its `relativeTransform`
// (relative to its parent, groups included), its `size`, and its outlines: `fillGeometry` and
// `strokeGeometry` (strokes already outlined as filled paths). Notes on Figma's data:
// - An INSIDE or OUTSIDE stroke comes back in strokeGeometry as a centred stroke of twice the
//   weight, so it is clipped to the shape (inside) or to everything but the shape (outside).
// - Rectangles, frames and full ellipses are drawn as <rect> / <ellipse> with a real stroke
//   instead (inset or outset by half the weight): exact, smaller, and sharp at any zoom.
// - A frame draws its fills, then its children (clipped if it clips content), then its stroke.
//
// Anything this writer can't draw faithfully (gradients, images, effects, masks, blend modes)
// throws with the node id, so a design change never disappears silently.

import { type FigmaNode, type Paint, solidHex } from './types.ts'

/** Figma's 2×3 affine matrix: [[a, c, e], [b, d, f]]. */
export type Matrix = [[number, number, number], [number, number, number]]

interface Geometry {
  path: string
  windingRule?: string
}

interface TypeStyleExtra {
  textAlignHorizontal?: string
  textAlignVertical?: string
  textCase?: string
}

export interface DrawOptions {
  /** Leave a node (and everything in it) out. */
  skip?: (node: FigmaNode) => boolean
  /**
   * TEXT nodes: 'svg' draws them as <text> in the page fonts (for SVG inlined in the page);
   * 'error' throws, for SVG drawn as an <image>, which can't load web fonts.
   */
  text: 'svg' | 'error'
}

export interface Drawing {
  svg: string
  width: number
  height: number
}

const r3 = (v: number) => {
  const x = Math.round(v * 1000) / 1000
  return Object.is(x, -0) ? 0 : x
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    [
      a[0][0] * b[0][0] + a[0][1] * b[1][0],
      a[0][0] * b[0][1] + a[0][1] * b[1][1],
      a[0][0] * b[0][2] + a[0][1] * b[1][2] + a[0][2],
    ],
    [
      a[1][0] * b[0][0] + a[1][1] * b[1][0],
      a[1][0] * b[0][1] + a[1][1] * b[1][1],
      a[1][0] * b[0][2] + a[1][1] * b[1][2] + a[1][2],
    ],
  ]
}

export const IDENTITY: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
]

function transformAttr(m: Matrix | undefined): string {
  if (!m) return ''
  const [[a, c, e], [b, d, f]] = m.map((row) => row.map(r3)) as Matrix
  if (a === 1 && b === 0 && c === 0 && d === 1) {
    return e === 0 && f === 0 ? '' : ` transform="translate(${e} ${f})"`
  }
  return ` transform="matrix(${a} ${b} ${c} ${d} ${e} ${f})"`
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function fail(n: FigmaNode, what: string): never {
  throw new Error(`Can't draw ${n.type} "${n.name}" (${n.id}): ${what}`)
}

function size(n: FigmaNode): { w: number; h: number } {
  const s = n.size as { x: number; y: number } | undefined
  if (!s) fail(n, 'no size (fetch the file with geometry=paths)')
  return { w: s.x, h: s.y }
}

/** The colour of a solid paint, or a loud error for any other paint. */
function paintAttrs(n: FigmaNode, p: Paint, prop: 'fill' | 'stroke'): string {
  if (p.blendMode && !['NORMAL', 'PASS_THROUGH'].includes(p.blendMode))
    fail(n, `${prop} blend mode ${p.blendMode}`)
  const hex = solidHex(p)
  if (!hex) fail(n, `${prop} paint ${p.type} (only solid colours are supported)`)
  const colour = hex.slice(0, 7)
  const alpha = hex.length > 7 ? parseInt(hex.slice(7), 16) / 255 : 1
  return ` ${prop}="${colour}"${alpha < 1 ? ` ${prop}-opacity="${r3(alpha)}"` : ''}`
}

const visible = (paints: Paint[] | undefined) => (paints ?? []).filter((p) => p.visible !== false)

function isFullEllipse(n: FigmaNode): boolean {
  const arc = n.arcData as
    { startingAngle: number; endingAngle: number; innerRadius: number } | undefined
  if (!arc) return true
  return (
    Math.abs(arc.startingAngle) < 1e-6 &&
    Math.abs(arc.endingAngle - 2 * Math.PI) < 1e-4 &&
    !arc.innerRadius
  )
}

const BOXES = new Set(['RECTANGLE', 'FRAME', 'COMPONENT', 'INSTANCE', 'COMPONENT_SET'])

/**
 * The node's outline as a <rect> or <ellipse>, grown by `grow` on every side (negative: shrunk),
 * or undefined if the shape isn't one of those.
 */
function primitive(n: FigmaNode, grow: number): string | undefined {
  const { w, h } = size(n)
  const W = w + 2 * grow
  const H = h + 2 * grow
  if (W < 0 || H < 0) return undefined
  if (BOXES.has(n.type)) {
    const radii = n.rectangleCornerRadii as number[] | undefined
    if (radii && radii.some((v) => v !== radii[0])) return undefined
    const radius = Math.min(radii?.[0] ?? n.cornerRadius ?? 0, w / 2, h / 2)
    const rx = Math.max(0, radius + grow)
    return `<rect x="${r3(-grow)}" y="${r3(-grow)}" width="${r3(W)}" height="${r3(H)}"${rx > 0 ? ` rx="${r3(rx)}"` : ''}`
  }
  if (n.type === 'ELLIPSE' && isFullEllipse(n)) {
    return `<ellipse cx="${r3(w / 2)}" cy="${r3(h / 2)}" rx="${r3(W / 2)}" ry="${r3(H / 2)}"`
  }
  return undefined
}

function paths(geometry: Geometry[], attrs: string): string[] {
  return geometry.map(
    (g) =>
      `<path d="${g.path}"${g.windingRule === 'EVENODD' ? ' fill-rule="evenodd"' : ''}${attrs}/>`,
  )
}

class Writer {
  private defs: string[] = []
  private nextId = 0
  readonly opts: DrawOptions
  constructor(opts: DrawOptions) {
    this.opts = opts
  }

  private id(): string {
    return 'c' + this.nextId++
  }

  /** A clipPath around a shape, in the coordinates of the element that uses it. */
  private clip(shape: string, ruleEvenOdd = false): string {
    const id = this.id()
    this.defs.push(
      `<clipPath id="${id}">${ruleEvenOdd ? shape.replace('<path ', '<path clip-rule="evenodd" ') : shape}</clipPath>`,
    )
    return ` clip-path="url(#${id})"`
  }

  /** The node's own fill shape (fillGeometry, or the primitive), for clipping. */
  private outline(n: FigmaNode): string | undefined {
    const prim = primitive(n, 0)
    if (prim) return prim + '/>'
    const geo = (n.fillGeometry as Geometry[] | undefined) ?? []
    if (geo.length === 0) return undefined
    return paths(geo, '').join('')
  }

  private fills(n: FigmaNode): string[] {
    const out: string[] = []
    for (const p of visible(n.fills)) {
      const attrs = paintAttrs(n, p, 'fill')
      const prim = primitive(n, 0)
      if (prim) out.push(prim + attrs + '/>')
      else out.push(...paths((n.fillGeometry as Geometry[] | undefined) ?? [], attrs))
    }
    return out
  }

  private strokes(n: FigmaNode): string[] {
    const out: string[] = []
    const weight = n.strokeWeight ?? 0
    if (weight <= 0) return out
    const align = (n.strokeAlign as string | undefined) ?? 'CENTER'
    const dashed = Array.isArray(n.strokeDashes) && (n.strokeDashes as number[]).length > 0
    const individual = !!n.individualStrokeWeights
    for (const p of visible(n.strokes)) {
      const colour = paintAttrs(n, p, 'stroke')
      const grow = align === 'INSIDE' ? -weight / 2 : align === 'OUTSIDE' ? weight / 2 : 0
      const prim = dashed || individual ? undefined : primitive(n, grow)
      if (prim) {
        out.push(`${prim} fill="none"${colour} stroke-width="${r3(weight)}"/>`)
        continue
      }
      const geo = (n.strokeGeometry as Geometry[] | undefined) ?? []
      if (geo.length === 0) continue
      const filled = paths(geo, colour.replace(/stroke/g, 'fill'))
      const shape = align === 'CENTER' ? undefined : this.outline(n)
      if (!shape) {
        out.push(...filled)
      } else if (align === 'INSIDE') {
        out.push(`<g${this.clip(shape)}>${filled.join('')}</g>`)
      } else {
        // Outside: clip to a large box minus the shape.
        const { w, h } = size(n)
        const m = weight * 4 + 1
        const box = `M${r3(-m)} ${r3(-m)}H${r3(w + m)}V${r3(h + m)}H${r3(-m)}Z`
        const inner = ((n.fillGeometry as Geometry[] | undefined) ?? []).map((g) => g.path).join('')
        if (!inner) fail(n, 'OUTSIDE stroke on a shape without fill geometry')
        out.push(`<g${this.clip(`<path d="${box}${inner}"/>`, true)}>${filled.join('')}</g>`)
      }
    }
    return out
  }

  private text(n: FigmaNode): string[] {
    if (this.opts.text === 'error')
      fail(n, 'text is not allowed here (an SVG drawn as <image> cannot use the page fonts)')
    const style = n.style as (FigmaNode['style'] & TypeStyleExtra) | undefined
    if (!style || typeof n.characters !== 'string') fail(n, 'text without style')
    const { w, h } = size(n)
    const fill = visible(n.fills)[0]
    let chars = n.characters
    if (style.textCase === 'UPPER') chars = chars.toUpperCase()
    else if (style.textCase === 'LOWER') chars = chars.toLowerCase()
    const lines = chars.split('\n')
    const lh = style.lineHeightPx || style.fontSize * 1.2
    const align = style.textAlignHorizontal ?? 'LEFT'
    const x = align === 'CENTER' ? w / 2 : align === 'RIGHT' ? w : 0
    const anchor = align === 'CENTER' ? 'middle' : align === 'RIGHT' ? 'end' : 'start'
    const block = lines.length * lh
    const top =
      style.textAlignVertical === 'CENTER'
        ? (h - block) / 2
        : style.textAlignVertical === 'BOTTOM'
          ? h - block
          : 0
    const display = /constrictor/i.test(style.fontFamily)
    const font = display
      ? 'font-family:var(--font-display);font-stretch:var(--font-display-stretch)'
      : 'font-family:var(--font-body);font-variation-settings:var(--font-body-variation)'
    const attrs =
      `${fill ? paintAttrs(n, fill, 'fill') : ' fill="none"'} font-size="${r3(style.fontSize)}" font-weight="${style.fontWeight}"` +
      (style.letterSpacing ? ` letter-spacing="${r3(style.letterSpacing)}"` : '') +
      ` text-anchor="${anchor}" dominant-baseline="central" style="${font}"`
    // Each line is centred on its line box, which matches Figma when the line height is the
    // font's own (Inter: 1.21 em).
    const spans = lines
      .map(
        (line, i) =>
          `<tspan x="${r3(x)}" y="${r3(top + lh * i + lh / 2)}">${escapeXml(line)}</tspan>`,
      )
      .join('')
    return [`<text${attrs}>${spans}</text>`]
  }

  node(n: FigmaNode, transform: Matrix | undefined): string[] {
    if (n.visible === false) return []
    if (this.opts.skip?.(n)) return []
    if (n.isMask) fail(n, 'masks are not supported')
    if (
      Array.isArray(n.effects) &&
      (n.effects as { visible?: boolean }[]).some((e) => e.visible !== false)
    )
      fail(n, 'effects (shadows, blurs) are not supported')
    const blend = n.blendMode as string | undefined
    if (blend && !['PASS_THROUGH', 'NORMAL'].includes(blend)) fail(n, `blend mode ${blend}`)

    let body: string[]
    switch (n.type) {
      case 'TEXT':
        body = this.text(n)
        break
      case 'GROUP':
        body = this.children(n)
        break
      case 'FRAME':
      case 'COMPONENT':
      case 'COMPONENT_SET':
      case 'INSTANCE':
      case 'SECTION': {
        const kids = this.children(n)
        const shape = n.clipsContent && kids.length ? this.outline(n) : undefined
        body = [
          ...this.fills(n),
          ...(shape ? [`<g${this.clip(shape)}>${kids.join('')}</g>`] : kids),
          ...this.strokes(n),
        ]
        break
      }
      case 'RECTANGLE':
      case 'ELLIPSE':
      case 'VECTOR':
      case 'LINE':
      case 'STAR':
      case 'REGULAR_POLYGON':
      case 'BOOLEAN_OPERATION':
        body = [...this.fills(n), ...this.strokes(n)]
        break
      default:
        fail(n, 'unknown node type')
    }
    if (body.length === 0) return []
    const opacity =
      typeof n.opacity === 'number' && n.opacity < 1 ? ` opacity="${r3(n.opacity)}"` : ''
    const t = transformAttr(transform)
    if (!t && !opacity) return body
    // A lone element takes the transform itself, unless it already has its own.
    if (body.length === 1 && !opacity && !/^<(g\b|\w+ transform=)/.test(body[0])) {
      return [body[0].replace(/^<(\w+)/, `<$1${t}`)]
    }
    return [`<g${t}${opacity}>${body.join('')}</g>`]
  }

  private children(n: FigmaNode): string[] {
    return (n.children ?? []).flatMap((c) =>
      this.node(c, c.relativeTransform as Matrix | undefined),
    )
  }

  defsMarkup(): string {
    return this.defs.length ? `<defs>${this.defs.join('')}</defs>` : ''
  }
}

/** Where a node lands when drawn on its own: its rotation kept, its bounding box at (0, 0). */
export function rootTransform(n: FigmaNode): { matrix: Matrix; width: number; height: number } {
  const { w, h } = size(n)
  const t = (n.relativeTransform as Matrix | undefined) ?? IDENTITY
  const corners = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => [t[0][0] * x + t[0][1] * y, t[1][0] * x + t[1][1] * y])
  const xs = corners.map((c) => c[0])
  const ys = corners.map((c) => c[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return {
    matrix: [
      [t[0][0], t[0][1], -minX || 0],
      [t[1][0], t[1][1], -minY || 0],
    ],
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  }
}

/**
 * Draws a node and everything in it as a standalone SVG document, sized to the node's bounding
 * box. The output is plain and verbose: run it through SVGO before writing it.
 */
export function drawSvg(root: FigmaNode, opts: DrawOptions): Drawing {
  const writer = new Writer(opts)
  const { matrix, width, height } = rootTransform(root)
  const body = writer.node(root, matrix).join('')
  const w = r3(width)
  const h = r3(height)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">` +
    writer.defsMarkup() +
    body +
    '</svg>'
  return { svg, width: w, height: h }
}
