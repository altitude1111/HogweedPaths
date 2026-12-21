import { describe, expect, it } from 'vitest'
import { drawSvg, type Matrix } from './draw.ts'
import { LegendError, readLegend, signRoot, slug } from './legend.ts'
import type { FigmaNode, Paint } from './types.ts'

const WHITE: Paint = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
// The frame sits away from the origin, as on the Figma canvas: the reader works in frame space.
const FX = -4800
const FY = 11800

let nextId = 1
const at = (x: number, y: number): Matrix => [
  [1, 0, x],
  [0, 1, y],
]

/** A node at (x, y) in its parent `px, py` (frame space), with an absolute bounding box. */
function n(
  type: string,
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<FigmaNode> = {},
  parent = { x: 0, y: 0 },
): FigmaNode {
  const box = { x: FX + parent.x + x, y: FY + parent.y + y, width: w, height: h }
  return {
    id: `1:${nextId++}`,
    name: type.toLowerCase(),
    type,
    size: { x: w, y: h },
    relativeTransform: at(x, y),
    absoluteBoundingBox: box,
    absoluteRenderBounds: box,
    ...extra,
  }
}

const text = (s: string, size: number, x: number, y: number, w = 200, h = 23) =>
  n('TEXT', x, y, w, h, { characters: s, style: { fontSize: size } as FigmaNode['style'] })
const rect = (y: number, h: number) => n('RECTANGLE', 1, y, 1918, h, { strokes: [WHITE] })
const ring = (x: number, y: number, size = 320) =>
  n('ELLIPSE', x, y, size, size, { strokes: [WHITE], strokeWeight: 2, strokeAlign: 'INSIDE' })

/** A home frame: nav labels, a closed "hogweed signs" tile, an open "humans signs" panel. */
function home(panel: FigmaNode[], opts: { openRect?: boolean } = {}): FigmaNode {
  const children = [
    text('hogweed paths', 130, 40, 15, 1835, 155),
    text('hogweed atlas', 60, 94, 1892, 449, 144),
    text('map of paths', 60, 744, 1892, 434, 144),
    text('artifacts', 60, 1351, 1928, 505, 72),
    rect(2677, 476),
    text('hogweed signs', 60, 579, 2879, 763, 72),
    ...(opts.openRect === false ? [] : [rect(3153, 2000)]),
    text('humans signs', 60, 613, 3355, 695, 72),
    ...panel,
    ...(opts.openRect === false ? [rect(5153, 476)] : []),
  ]
  return {
    ...n('FRAME', 0, 0, 1920, 6000),
    absoluteBoundingBox: { x: FX, y: FY, width: 1920, height: 6000 },
    children,
  }
}

const basicPanel = () => [
  text('Hogweed Patch', 32, 849, 3627, 222, 42),
  ring(160, 3809),
  text('Hogweed Patch (P)', 18, 244, 4169, 151),
  ring(800, 3809),
  text('Super Patch (SP)', 18, 893, 4169, 133),
  text('Ecology', 32, 904, 4400, 112, 42),
  ring(1440, 4600),
  text('Strong Sun', 18, 1559, 4960, 80),
  ring(160, 4600),
  text('Weak Sun', 18, 258, 4960, 80),
]

describe('readLegend', () => {
  it('reads the open panel: its title, sections and signs in reading order', () => {
    const legend = readLegend(home(basicPanel()))
    expect(legend.title).toBe('humans signs')
    expect(legend.panel).toEqual({ x: 1, y: 3153, width: 1918, height: 2000 })
    expect(legend.closedHeight).toBe(476)
    expect(legend.sections.map((s) => s.heading)).toEqual(['Hogweed Patch', 'Ecology'])
    expect(legend.sections[0].signs.map((s) => s.caption)).toEqual([
      'Hogweed Patch (P)',
      'Super Patch (SP)',
    ])
    // Left to right within a row, whatever the layer order.
    expect(legend.sections[1].signs.map((s) => s.caption)).toEqual(['Weak Sun', 'Strong Sun'])
    expect(legend.sections[0].signs[0].box).toEqual({ x: 160, y: 3809, width: 320, height: 320 })
  })

  it('takes a sign drawn as several loose nodes, and opens layout groups only', () => {
    const net = {
      ...n('GROUP', 120, 4600, 400, 400),
      children: [ring(120, 4600, 80), ring(440, 4920, 80)],
    }
    const captionGroup = {
      ...n('GROUP', 280, 5040, 85, 23),
      children: [text('Net A (NA)', 18, 278, 5040, 85)],
    }
    const legend = readLegend(
      home([
        text('Hogweed Patch', 32, 849, 3627, 222, 42),
        ring(800, 3809),
        n('ELLIPSE', 940, 3949, 40, 40, { fills: [WHITE] }), // the dot of the same sign
        text('Hogweed Patch (P)', 18, 893, 4169, 151),
        net,
        captionGroup,
      ]),
    )
    const [patch, netSign] = legend.sections[0].signs
    expect(patch.nodes).toHaveLength(2)
    expect(netSign.caption).toBe('Net A (NA)')
    expect(netSign.nodes.map((p) => p.node.type)).toEqual(['GROUP'])
  })

  it('opens a tile drawn as a frame, but keeps a sign frame with labels inside as one drawing', () => {
    const growth = {
      ...n('FRAME', 160, 3809, 320, 320),
      children: [ring(160, 3809), text('< 300', 12, 200, 3960, 40, 15)],
    }
    const tile = {
      ...n('FRAME', 1, 3153, 1918, 2000),
      children: [
        text('Hogweed Patch', 24, 849, 3627, 222, 29),
        growth,
        text('Growth Status', 16, 244, 4169, 151),
      ],
    }
    const legend = readLegend(home([tile]))
    expect(legend.sections.map((s) => s.heading)).toEqual(['Hogweed Patch'])
    const [sign] = legend.sections[0].signs
    expect(sign.caption).toBe('Growth Status')
    expect(sign.nodes.map((p) => p.node.type)).toEqual(['FRAME'])
  })

  it('finds an open panel drawn without its rectangle', () => {
    const legend = readLegend(home(basicPanel(), { openRect: false }))
    expect(legend.panel).toEqual({ x: 1, y: 3153, width: 1918, height: 2000 })
  })

  it('fails on a drawing with no caption, or a caption with no drawing', () => {
    expect(() => readLegend(home([...basicPanel(), ring(800, 4600)]))).toThrow(
      /ELLIPSE .* has no caption under it/,
    )
    expect(() =>
      readLegend(home([...basicPanel(), text('Pollen Release', 18, 902, 4960, 114)])),
    ).toThrow(/"Pollen Release" has no sign above it/)
    expect(() => readLegend(home([]))).toThrow(LegendError)
  })

  it('ignores hidden nodes', () => {
    const hidden = { ...ring(800, 4600), visible: false }
    expect(() => readLegend(home([...basicPanel(), hidden]))).not.toThrow()
  })
})

describe('signRoot', () => {
  it('draws a sign with its painted bounds at the origin', () => {
    const legend = readLegend(home(basicPanel()))
    const svg = drawSvg(signRoot(legend.sections[0].signs[1]), { text: 'error' }).svg
    expect(svg).toMatch(/^<svg [^>]*width="320" height="320"/)
    expect(svg).toContain('<ellipse cx="160" cy="160" rx="159" ry="159"')
  })
})

describe('slug', () => {
  it('makes file names from captions', () => {
    expect(slug('Carbon Dioxide (CO₂)')).toBe('carbon-dioxide-co2')
    expect(slug('Nutrient-Rich Soil')).toBe('nutrient-rich-soil')
    expect(slug('Waterlogged  Soil (WS)')).toBe('waterlogged-soil-ws')
  })
})
