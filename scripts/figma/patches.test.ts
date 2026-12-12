import { describe, expect, it } from 'vitest'
import {
  assignIds,
  type FoundPatch,
  pinsFromLabels,
  readDesignLabels,
  scanMap,
  sizeClass,
} from './patches.ts'
import type { FigmaNode, Paint } from './types.ts'

let nextId = 1
const WHITE: Paint = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
const GREY: Paint = { type: 'SOLID', color: { r: 0.74, g: 0.76, b: 0.78, a: 1 } }
const MINT: Paint = { type: 'SOLID', color: { r: 0.898, g: 1, b: 0.984, a: 1 } }

function node(
  type: string,
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<FigmaNode> = {},
): FigmaNode {
  return {
    id: `1:${nextId++}`,
    name: type.toLowerCase(),
    type,
    absoluteBoundingBox: { x, y, width: w, height: h },
    ...extra,
  }
}

/** Ring with a dot, as drawn in the Figma file. */
function ring(x: number, y: number, d: number, dot: Paint = WHITE): FigmaNode {
  const dd = d / 5
  return node('FRAME', x, y, d, d, {
    name: 'hogweed S',
    cornerRadius: d / 2,
    strokes: [WHITE],
    children: [node('ELLIPSE', x + (d - dd) / 2, y + (d - dd) / 2, dd, dd, { fills: [dot] })],
  })
}

function infoBox(x: number, y: number, sector: string): FigmaNode {
  return node('GROUP', x, y, 320, 160, {
    name: 'legend A',
    children: [
      node('TEXT', x + 10, y + 10, 150, 50, {
        characters: `Ruropolis C21, Zone M34\nPatch ${sector}\nZoom 2X`,
      }),
    ],
  })
}

function tile(
  name: string,
  x: number,
  y: number,
  children: FigmaNode[],
  extra: Partial<FigmaNode> = {},
): FigmaNode {
  return node('FRAME', x, y, 1920, 960, {
    name,
    fills: [GREY],
    clipsContent: true,
    children,
    ...extra,
  })
}

// The map frame sits at (1000, 500) on the canvas; patch coordinates are relative to it.
const OX = 1000
const OY = 500

function map(tiles: FigmaNode[]): FigmaNode {
  return node('FRAME', OX, OY, 3840, 960, { name: 'the whole map', children: tiles })
}

const kinds = { '#e5fffb': 'mint' } as const

describe('scanMap', () => {
  it('finds rings with a dot and lone solid dots, by shape', () => {
    const umbel = node('FRAME', OX + 300, OY + 100, 40, 40, {
      name: 'hogweed S',
      cornerRadius: 20,
      strokes: [WHITE],
      children: [
        node('VECTOR', 0, 0, 16, 29),
        node('VECTOR', 0, 0, 16, 29),
        node('VECTOR', 0, 0, 0, 39),
      ],
    })
    const halfDisc = node('FRAME', OX + 400, OY + 100, 40, 40, {
      name: 'hogweed S',
      cornerRadius: 20,
      strokes: [WHITE],
      children: [node('VECTOR', OX + 420, OY + 100, 20, 40, { fills: [WHITE] })],
    })
    const marketSquare = node('FRAME', OX + 500, OY + 100, 40, 40, {
      strokes: [WHITE],
      children: [node('ELLIPSE', OX + 516, OY + 116, 8, 8, { fills: [WHITE] })],
    })
    const cleaned = node('ELLIPSE', OX + 600, OY + 100, 16, 16, { fills: [WHITE] })
    const m = map([
      tile('left', OX, OY, [
        ring(OX + 100, OY + 100, 40),
        ring(OX + 200, OY + 100, 80, MINT),
        ring(OX + 100, OY + 400, 160),
        umbel,
        halfDisc,
        marketSquare,
        cleaned,
        infoBox(OX, OY + 800, 'M34 – A'),
      ]),
    ])
    const scan = scanMap(m, kinds)
    expect(scan.patches.map((p) => [p.status, p.size, p.kind, p.x, p.y])).toEqual([
      ['active', '1x', 'white', 120, 120],
      ['active', '4x', 'mint', 240, 140],
      ['active', '8x', 'white', 180, 480],
      ['cleaned', '1x', 'white', 608, 108],
    ])
    expect(scan.patches[0].sector).toBe('M34 – A')
    expect(scan.patches[0].zone).toBe('Ruropolis C21, Zone M34')
    expect(scan.infoBoxIds).toHaveLength(1)
  })

  it('skips tiles that are hidden, outside the frame, or under an opaque later tile', () => {
    const covered = tile('right', OX + 1920, OY, [ring(OX + 2000, OY + 100, 40)])
    const cover = tile('right', OX + 1920, OY, [ring(OX + 2100, OY + 100, 40)])
    const below = tile('down', OX, OY + 960, [ring(OX + 100, OY + 1000, 40)])
    const hidden = tile('left', OX, OY, [ring(OX + 100, OY + 100, 40)], { visible: false })
    const scan = scanMap(map([hidden, covered, cover, below]), kinds)
    expect(scan.skippedTiles.map((t) => t.reason)).toEqual([
      'hidden',
      `covered by ${cover.id}`,
      'outside the map frame',
    ])
    expect(scan.patches.map((p) => p.x)).toEqual([2120])
  })
})

describe('sizeClass', () => {
  it('maps the three drawn diameters to the palette sizes', () => {
    expect([sizeClass(40), sizeClass(80), sizeClass(160)]).toEqual(['1x', '4x', '8x'])
  })
})

function found(
  figmaId: string,
  x: number,
  y: number,
  layerName = 'hogweed S',
  sector = 'M34 – A',
): FoundPatch {
  return { figmaId, layerName, x, y, d: 40, size: '1x', status: 'active', kind: 'white', sector }
}

describe('assignIds', () => {
  it('numbers new patches in reading order, filling gaps around pinned labels', () => {
    const ps = [
      found('a', 500, 100),
      found('b', 100, 100),
      found('c', 100, 50, 'hogweed S', 'M34 – B'),
    ]
    const { patches } = assignIds(ps, new Map(), new Map([['a', 'P2']]))
    expect(patches.map((p) => [p.id, p.figmaId])).toEqual([
      ['P1', 'b'],
      ['P2', 'a'],
      ['P3', 'c'],
    ])
  })

  it('keeps previous labels, and never reuses the label of a removed patch', () => {
    const previous = new Map([
      ['a', 'P1'],
      ['gone', 'P2'],
    ])
    const { patches } = assignIds([found('a', 0, 0), found('new', 10, 10)], previous, new Map())
    expect(patches.map((p) => [p.id, p.figmaId])).toEqual([
      ['P1', 'a'],
      ['P3', 'new'],
    ])
  })

  it('prefers a "P7" layer name, then a design label, then the previous label', () => {
    const previous = new Map([
      ['a', 'P1'],
      ['b', 'P2'],
    ])
    const pins = new Map([['b', 'P9']])
    const { patches, warnings } = assignIds(
      [found('a', 0, 0, 'P7'), found('b', 10, 10)],
      previous,
      pins,
    )
    expect(patches.map((p) => [p.id, p.figmaId])).toEqual([
      ['P7', 'a'],
      ['P9', 'b'],
    ])
    expect(warnings).toEqual([])
  })

  it('warns when two patches claim the same label', () => {
    const { patches, warnings } = assignIds(
      [found('a', 0, 0, 'P4'), found('b', 10, 10, 'P4')],
      new Map(),
      new Map(),
    )
    expect(patches.map((p) => p.id).sort()).toEqual(['P1', 'P4'])
    expect(warnings).toHaveLength(1)
  })
})

describe('design labels', () => {
  it('reads tile text in map coordinates and pins "p5" to the nearest patch', () => {
    // The design viewport sits elsewhere on the canvas but shows the same tile layout.
    const VX = 9000
    const VY = 9000
    const label = node('TEXT', VX + 470, VY + 710, 28, 20, { characters: 'p5' })
    const place = node('TEXT', VX + 600, VY + 50, 60, 20, { characters: 'spc-a2' })
    const panelText = node('TEXT', VX + 1600, VY + 50, 100, 20, { characters: 'p6' })
    const viewport = node('FRAME', VX, VY, 1920, 960, {
      children: [
        tile('left', VX, VY, [label, place]),
        node('FRAME', VX + 1519, VY, 401, 960, { children: [panelText] }),
      ],
    })
    const m = map([tile('left', OX, OY, [])])
    const labels = readDesignLabels(viewport, m)
    expect(labels.map((l) => [l.text, l.x, l.y])).toEqual([
      ['p5', 484, 720],
      ['spc-a2', 630, 60],
    ])
    const pins = pinsFromLabels(labels, [found('far', 1500, 100), found('near', 560, 720)])
    expect([...pins]).toEqual([['near', 'P5']])
  })
})
