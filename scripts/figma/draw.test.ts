import { describe, expect, it } from 'vitest'
import { drawSvg, type Matrix, rootTransform } from './draw.ts'
import type { FigmaNode, Paint } from './types.ts'

const WHITE: Paint = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
const GREY: Paint = { type: 'SOLID', color: { r: 0.76, g: 0.78, b: 0.8, a: 1 } }
const HALF: Paint = { type: 'SOLID', opacity: 0.2, color: { r: 1, g: 1, b: 1, a: 1 } }

let nextId = 1
const at = (x: number, y: number): Matrix => [
  [1, 0, x],
  [0, 1, y],
]

function n(type: string, w: number, h: number, extra: Partial<FigmaNode> = {}): FigmaNode {
  return {
    id: `1:${nextId++}`,
    name: type.toLowerCase(),
    type,
    size: { x: w, y: h },
    relativeTransform: at(0, 0),
    absoluteBoundingBox: { x: 0, y: 0, width: w, height: h },
    ...extra,
  }
}

const frame = (children: FigmaNode[], extra: Partial<FigmaNode> = {}) =>
  n('FRAME', 100, 50, { fills: [GREY], children, ...extra })

const draw = (root: FigmaNode, text: 'svg' | 'error' = 'error') => drawSvg(root, { text }).svg

describe('drawSvg', () => {
  it('sizes the document to the root and draws its fill', () => {
    const svg = draw(frame([]))
    expect(svg).toMatch(/^<svg [^>]*width="100" height="50" viewBox="0 0 100 50"/)
    expect(svg).toContain('<rect x="0" y="0" width="100" height="50" fill="#c2c7cc"/>')
  })

  it('draws an inside stroke as a rect inset by half the weight, an outside one outset', () => {
    const inside = n('RECTANGLE', 40, 40, {
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'INSIDE',
      relativeTransform: at(10, 5),
    })
    const outside = n('ELLIPSE', 40, 40, {
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'OUTSIDE',
    })
    const svg = draw(frame([inside, outside]))
    expect(svg).toContain(
      '<rect transform="translate(10 5)" x="1" y="1" width="38" height="38" fill="none" stroke="#ffffff" stroke-width="2"/>',
    )
    expect(svg).toContain(
      '<ellipse cx="20" cy="20" rx="21" ry="21" fill="none" stroke="#ffffff" stroke-width="2"/>',
    )
  })

  it('keeps rounded corners, shrunk with an inside stroke, and never larger than the shape', () => {
    const ring = n('FRAME', 40, 40, {
      cornerRadius: 250,
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'INSIDE',
    })
    expect(draw(frame([ring]))).toContain('width="38" height="38" rx="19"')
  })

  it('applies rotations as matrices, through groups', () => {
    const line = n('VECTOR', 0, 20, {
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'CENTER',
      strokeGeometry: [{ path: 'M-1 0L1 0L1 20L-1 20Z', windingRule: 'NONZERO' }],
      relativeTransform: at(10, 0),
    })
    const r = Math.SQRT1_2
    const group = n('GROUP', 20, 20, {
      relativeTransform: [
        [r, -r, 50],
        [r, r, 10],
      ],
      children: [line],
    })
    const svg = draw(frame([group]))
    expect(svg).toContain('transform="matrix(0.707 0.707 -0.707 0.707 50 10)"')
    expect(svg).toContain(
      '<path transform="translate(10 0)" d="M-1 0L1 0L1 20L-1 20Z" fill="#ffffff"/>',
    )
  })

  it('clips the children of a frame that clips content, and draws its stroke on top', () => {
    const hatch = n('VECTOR', 300, 0, {
      strokes: [WHITE],
      strokeWeight: 2,
      strokeGeometry: [{ path: 'M0 -1H300V1H0Z' }],
    })
    const area = frame([hatch], {
      clipsContent: true,
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'CENTER',
    })
    const svg = draw(area)
    expect(svg).toContain(
      '<clipPath id="c0"><rect x="0" y="0" width="100" height="50"/></clipPath>',
    )
    const clipped = svg.indexOf('<g clip-path="url(#c0)"><path d="M0 -1H300V1H0Z"')
    const stroke = svg.indexOf('stroke="#ffffff" stroke-width="2"/>')
    expect(clipped).toBeGreaterThan(0)
    expect(stroke).toBeGreaterThan(clipped)
  })

  it('clips the outlined inside stroke of a free shape to the shape', () => {
    const leaf = n('VECTOR', 72, 59, {
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'INSIDE',
      fillGeometry: [{ path: 'M0 0L72 0L36 59Z' }],
      strokeGeometry: [{ path: 'M-2 -2L74 -2L36 62Z' }],
    })
    const svg = draw(frame([leaf]))
    expect(svg).toContain('<clipPath id="c0"><path d="M0 0L72 0L36 59Z"/></clipPath>')
    expect(svg).toContain(
      '<g clip-path="url(#c0)"><path d="M-2 -2L74 -2L36 62Z" fill="#ffffff"/></g>',
    )
  })

  it('draws a half disc from its fill geometry, not as a full ellipse', () => {
    const half = n('ELLIPSE', 40, 40, {
      fills: [WHITE],
      arcData: { startingAngle: 0, endingAngle: Math.PI, innerRadius: 0 },
      fillGeometry: [{ path: 'M40 20A20 20 0 0 1 0 20Z' }],
    })
    const svg = draw(frame([half]))
    expect(svg).toContain('<path d="M40 20A20 20 0 0 1 0 20Z" fill="#ffffff"/>')
    expect(svg).not.toContain('<ellipse')
  })

  it('keeps paint opacity and node opacity', () => {
    const dry = n('RECTANGLE', 40, 40, { fills: [HALF] })
    const faint = n('RECTANGLE', 40, 40, { fills: [WHITE], opacity: 0.5 })
    const svg = draw(frame([dry, faint]))
    expect(svg).toContain('fill="#ffffff" fill-opacity="0.2"')
    expect(svg).toContain('<g opacity="0.5">')
  })

  it('leaves out hidden nodes and the nodes it is told to skip', () => {
    const hidden = n('RECTANGLE', 10, 10, { fills: [WHITE], visible: false })
    const patch = n('ELLIPSE', 10, 10, { fills: [WHITE] })
    const svg = drawSvg(frame([hidden, patch]), {
      text: 'error',
      skip: (x) => x.id === patch.id,
    }).svg
    expect(svg).not.toContain('#ffffff')
  })

  it('draws text in the page fonts only where allowed, and fails loudly elsewhere', () => {
    const label = n('TEXT', 78, 181, {
      characters: 'eight',
      fills: [WHITE],
      style: {
        fontFamily: 'Inter Display',
        fontWeight: 100,
        fontSize: 150,
        letterSpacing: 4.5,
        lineHeightPx: 181,
        textCase: 'UPPER',
        textAlignHorizontal: 'CENTER',
      },
    })
    const svg = draw(frame([label]), 'svg')
    expect(svg).toContain(
      'font-size="150" font-weight="100" letter-spacing="4.5" text-anchor="middle"',
    )
    expect(svg).toContain('font-family:var(--font-body)')
    expect(svg).toContain('<tspan x="39" y="90.5">EIGHT</tspan>')
    expect(() => draw(frame([label]), 'error')).toThrow(
      /TEXT "text" \(1:\d+\).*text is not allowed/,
    )
  })

  it('fails loudly on anything it cannot draw faithfully', () => {
    const gradient = n('RECTANGLE', 10, 10, { fills: [{ type: 'GRADIENT_LINEAR' }] })
    expect(() => draw(frame([gradient]))).toThrow(
      /RECTANGLE "rectangle" \(1:\d+\).*GRADIENT_LINEAR/,
    )
    const shadow = n('RECTANGLE', 10, 10, { effects: [{ type: 'DROP_SHADOW' }] })
    expect(() => draw(frame([shadow]))).toThrow(/effects/)
  })
})

describe('rootTransform', () => {
  it('keeps a rotated root its own rotation and puts its bounding box at the origin', () => {
    // A 320 sign rotated by -90°, as the strip signs are drawn in Figma.
    const sign = n('FRAME', 320, 320, {
      relativeTransform: [
        [0, 1, 80],
        [-1, 0, 1858],
      ],
    })
    const { matrix, width, height } = rootTransform(sign)
    expect([width, height]).toEqual([320, 320])
    expect(matrix).toEqual([
      [0, 1, 0],
      [-1, 0, 320],
    ])
  })
})
