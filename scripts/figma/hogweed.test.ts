import { describe, expect, it } from 'vitest'
import {
  classify,
  designedTiles,
  footprint,
  hogweedMap,
  hogweedTile,
  readDesignedTile,
} from './hogweed.ts'
import type { FigmaNode, Paint } from './types.ts'

const WHITE: Paint = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
const BG: Paint = { type: 'SOLID', color: { r: 0.76, g: 0.78, b: 0.8, a: 1 } } // #c2c7cc

let nextId = 1
/** A node at (x, y) in tile coordinates; the tile sits at (0, 0). */
function n(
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
    size: { x: w, y: h },
    relativeTransform: [
      [1, 0, x],
      [0, 1, y],
    ],
    ...extra,
  }
}

const ring = (x: number, y: number, d: number, children: FigmaNode[] = [], extra = {}) =>
  n('FRAME', x, y, d, d, {
    cornerRadius: d / 2,
    strokes: [WHITE],
    strokeWeight: 2,
    children,
    ...extra,
  })
const line = (x: number, y: number, w: number, h: number) =>
  n('VECTOR', x, y, w, h, { strokes: [WHITE], strokeWeight: 2 })
const triangle = (x: number, y: number) => n('VECTOR', x, y, 40, 40, { fills: [WHITE] })
const square = (x: number, y: number, children: FigmaNode[] = []) =>
  n('FRAME', x, y, 40, 40, { strokes: [WHITE], children })

function tile(children: FigmaNode[]): FigmaNode {
  return n('FRAME', 0, 0, 1920, 960, {
    name: 'centre up',
    fills: [BG],
    clipsContent: true,
    children,
  })
}

const kindOf = (node: FigmaNode, t = tile([node])) =>
  classify(node, { tile: t, bg: '#c2c7cc', infoBoxes: new Set() })

describe('classify', () => {
  it('knows every sign of the humans legend that is on the map', () => {
    const dot = (d: number) => n('ELLIPSE', 0, 0, d, d, { fills: [WHITE] })
    const cases: [FigmaNode, string][] = [
      [n('RECTANGLE', 0, 0, 1920, 960, { fills: [BG] }), 'background'],
      [line(0, 40, 1920, 0), 'grid line'],
      [n('RECTANGLE', 320, 0, 240, 240, { strokes: [WHITE] }), 'outline'],
      [ring(40, 40, 40, [n('ELLIPSE', 56, 56, 8, 8, { fills: [WHITE] })]), 'hogweed patch'],
      [
        ring(40, 40, 40, [
          n('ELLIPSE', 40, 40, 40, 40, {
            fills: [WHITE],
            arcData: { startingAngle: 0, endingAngle: Math.PI, innerRadius: 0 },
          }),
        ]),
        'recovering patch',
      ],
      [n('ELLIPSE', 40, 40, 40, 40, { strokes: [WHITE] }), 'dried patch'],
      [ring(40, 40, 40), 'dried patch'],
      [ring(40, 40, 40, [n('ELLIPSE', 54, 54, 12, 12, { strokes: [WHITE] })]), 'infertile patch'],
      [
        ring(40, 40, 80, [
          line(0, 0, 72, 59),
          line(0, 0, 0, 78),
          line(0, 0, 71, 0),
          line(0, 0, 30, 16),
        ]),
        'antimoneia',
      ],
      [
        ring(40, 40, 40, [line(0, 0, 16, 29), line(0, 0, 16, 29), line(0, 0, 0, 39)]),
        'biodiversity recovery',
      ],
      [ring(40, 40, 40, [line(0, 0, 28, 28), line(0, 0, 28, 28)]), 'biodiversity loss'],
      [dot(16), 'cleaned patch'],
      [
        n('GROUP', 100, 100, 28.3, 28.3, { children: [line(0, 0, 14, 14), line(0, 0, 14, 14)] }),
        'observation spot',
      ],
      [line(400, 560, 40, 0), 'hogweed path'],
      [
        n('FRAME', 611, 50, 61, 20, {
          fills: [BG],
          children: [n('TEXT', 617, 52, 49, 15, { characters: 'spc-a2' })],
        }),
        'place label',
      ],
      [n('FRAME', 473, 710, 28, 20, { fills: [BG] }), 'place label'],
      [triangle(1800, 320), 'facility'],
      [
        n('FRAME', 320, 280, 80, 40, { children: [triangle(320, 280), triangle(360, 280)] }),
        'facility',
      ],
      [square(920, 600, [n('RECTANGLE', 936, 616, 8, 8, { fills: [WHITE] })]), 'facility'],
      [n('FRAME', 0, 0, 160, 38, { children: [line(0, 0, 40, 38)] }), 'facility'],
      [
        n('FRAME', 0, 0, 320, 240, {
          fills: [BG],
          strokes: [WHITE],
          children: [line(0, 10, 1920, 0)],
        }),
        'biomass or water',
      ],
      [
        n('FRAME', 0, 0, 400, 480, {
          fills: [BG],
          strokes: [WHITE],
          children: [n('VECTOR', 0, 0, 404, 204, { fills: [WHITE] })],
        }),
        'agricultural area',
      ],
    ]
    for (const [node, kind] of cases) expect(kindOf(node), `${node.type} ${node.name}`).toBe(kind)
  })

  it("doesn't guess: an unknown shape has no kind", () => {
    expect(kindOf(n('STAR', 0, 0, 40, 40, { fills: [WHITE] }))).toBeUndefined()
    expect(kindOf(line(0, 0, 200, 0))).toBeUndefined() // neither a grid line nor a path
  })
})

describe('footprint', () => {
  it('covers every 40-unit cell of a facility, rounding small offsets', () => {
    expect(footprint({ x: 160, y: 640, width: 160, height: 40 })).toEqual([
      [4, 16],
      [5, 16],
      [6, 16],
      [7, 16],
    ])
    expect(footprint({ x: 1000, y: 1, width: 160, height: 38 })).toHaveLength(4)
  })
})

describe('hogweedTile', () => {
  it('applies the rules and leaves the humans tile untouched', () => {
    const housing = n('FRAME', 320, 280, 80, 40, {
      children: [triangle(320, 280), triangle(360, 280)],
    })
    const water = n('FRAME', 1520, 0, 200, 480, {
      fills: [BG],
      strokes: [WHITE],
      clipsContent: true,
      children: [line(1520, 0, 0, 1920), line(1540, 0, 0, 1920)],
    })
    const infertile = ring(40, 40, 40, [n('ELLIPSE', 54, 54, 12, 12, { strokes: [WHITE] })])
    const patch = ring(80, 80, 40, [n('ELLIPSE', 96, 96, 8, 8, { fills: [WHITE] })])
    const cleaned = n('ELLIPSE', 672, 552, 16, 16, { fills: [WHITE] })
    const grid = n('GROUP', 0, 0, 1920, 960, {
      children: [line(0, 40, 1920, 0), line(40, 0, 0, 960)],
    })
    const humans = tile([grid, housing, water, infertile, patch, cleaned])

    const { tile: hog, census } = hogweedTile(humans, 'M34 – B')
    const kids = hog.children!
    expect(kids.map((k) => k.name)).toEqual([
      'group',
      'obstruction',
      'obstruction',
      'frame',
      'frame',
      'frame',
    ])
    // Two triangles -> two 40×40 outlined squares in their cells.
    expect(kids[1]).toMatchObject({
      type: 'RECTANGLE',
      strokes: [WHITE],
      strokeWeight: 2,
      strokeAlign: 'CENTER',
      relativeTransform: [
        [1, 0, 320],
        [0, 1, 280],
      ],
    })
    expect(kids[2].relativeTransform).toEqual([
      [1, 0, 360],
      [0, 1, 280],
    ])
    expect(kids[3]).toMatchObject({ id: water.id, children: [] }) // obstruction area: no hatching
    expect(kids[4]).toMatchObject({ id: infertile.id, children: [] }) // now a dried patch
    expect(kids[5]).toBe(patch) // kept; the React layer draws it
    expect(census.counts).toMatchObject({ facility: 1, 'cleaned patch': 1, 'grid line': 2 })
    expect(humans.children).toHaveLength(6)
    expect(housing.children).toHaveLength(2)
  })

  it('records the ground for the soil: symbols, obstruction areas and farmland', () => {
    const housing = n('FRAME', 320, 280, 80, 40, {
      children: [triangle(320, 280), triangle(360, 280)],
    })
    const patch = ring(80, 80, 40, [n('ELLIPSE', 96, 96, 8, 8, { fills: [WHITE] })])
    const water = n('FRAME', 1520, 0, 200, 480, {
      fills: [BG],
      strokes: [WHITE],
      children: [line(1520, 0, 0, 1920)],
    })
    const garden = n('FRAME', 400, 480, 400, 240, {
      fills: [BG],
      strokes: [WHITE],
      children: [n('VECTOR', 400, 480, 404, 204, { fills: [WHITE] })],
    })
    const cleaned = n('ELLIPSE', 672, 552, 16, 16, { fills: [WHITE] })
    const humans = tile([housing, patch, water, garden, cleaned])

    const { tile: hog, ground } = hogweedTile(humans, 'M34 – D')
    expect(hog.children!.map((k) => k.id)).not.toContain(garden.id) // no outline, soil only
    expect(ground.fertile).toEqual([{ x: 400, y: 480, width: 400, height: 240 }])
    expect(ground.areas).toEqual([{ x: 1520, y: 0, width: 200, height: 480 }])
    expect(ground.symbols).toEqual([
      { x: 320, y: 280, width: 40, height: 40 },
      { x: 360, y: 280, width: 40, height: 40 },
      { x: 80, y: 80, width: 40, height: 40 },
    ])
  })

  it('fails loudly, with the node id, on a symbol the rules do not know', () => {
    const star = n('STAR', 100, 100, 40, 40, { name: 'new sign', fills: [WHITE] })
    expect(() => hogweedTile(tile([star]), 'M34 – C')).toThrow(
      new RegExp(`sector M34 – C .*\\n  STAR "new sign" \\(${star.id}\\) at 100,100, 40×40`),
    )
  })
})

describe('designer tiles', () => {
  const soil = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      n('ELLIPSE', 16 + (i % 48) * 40, 16 + Math.floor(i / 48) * 40, 8, 8, { fills: [WHITE] }),
    )

  it('are found inside nested frames by their soil dots, and win over generated ones', () => {
    const designed = n('FRAME', 0, 0, 1920, 960, {
      name: 'left up',
      fills: [BG],
      children: soil(60),
    })
    const copy = n('FRAME', 1920, 0, 1920, 960, {
      name: 'centre up',
      fills: [BG],
      children: soil(10),
    })
    const focus = n('FRAME', 0, 0, 1920, 960, { name: 'focus', children: [copy, designed] })
    const map = n('FRAME', 0, 0, 3840, 960, { name: 'the whole map hogweed', children: [focus] })
    const found = designedTiles(map)
    expect(found.map((d) => [d.node.id, d.x, d.y, d.dots])).toEqual([[designed.id, 0, 0, 60]])

    const humansA = tile([n('ELLIPSE', 672, 552, 16, 16, { fills: [WHITE] })])
    const humansB = {
      ...tile([triangle(0, 0)]),
      absoluteBoundingBox: { x: 1920, y: 0, width: 1920, height: 960 },
    }
    const humans = n('FRAME', 0, 0, 3840, 960, { children: [humansA, humansB] })
    const { root, sectors } = hogweedMap(
      humans,
      [
        { node: humansA, x: 0, y: 0, sector: 'M34 – A' },
        { node: humansB, x: 1920, y: 0, sector: 'M34 – B' },
      ],
      found,
    )
    expect(sectors.map((s) => [s.sector, s.source])).toEqual([
      ['M34 – A', 'designer'],
      ['M34 – B', 'generated'],
    ])
    expect(root.children![0].id).toBe(designed.id)
    expect(root.children![1].children![0].name).toBe('obstruction')
  })
})

describe('soil on the hogweed map', () => {
  const GREY: Paint = {
    type: 'SOLID',
    color: { r: 0xda / 255, g: 0xe0 / 255, b: 0xe5 / 255, a: 1 },
  }
  const dotAt = (c: number, r: number, fill: Paint = GREY) =>
    n('ELLIPSE', c * 40 + 16, r * 40 + 16, 8, 8, { fills: [fill] })
  const dry = (c: number, r: number) =>
    n('FRAME', c * 40, r * 40, 40, 40, {
      fills: [{ ...WHITE, opacity: 0.2 }],
      strokes: [WHITE],
      children: [dotAt(c, r)],
    })

  it('reads a designer tile: dots by colour, dry soil, areas and symbols', () => {
    const area = n('FRAME', 0, 0, 320, 240, { fills: [BG], strokes: [WHITE] })
    const square = n('RECTANGLE', 400, 0, 40, 40, { strokes: [WHITE] })
    const zones = n('GROUP', 0, 0, 1600, 960, {
      children: [n('RECTANGLE', 0, 0, 400, 480, { strokes: [WHITE] })],
    })
    const designed = tile([
      n('RECTANGLE', 0, 0, 1920, 960, { fills: [BG] }),
      zones,
      area,
      square,
      dotAt(10, 0),
      dotAt(11, 0, WHITE),
      dry(0, 6),
    ])
    const g = readDesignedTile(designed)
    expect(g.areas).toEqual([{ x: 0, y: 0, width: 320, height: 240 }])
    expect(g.symbols).toEqual([{ x: 400, y: 0, width: 40, height: 40 }])
    expect(g.soil).toEqual([
      { x: 420, y: 20, soil: 'weak' },
      { x: 460, y: 20, soil: 'fair' },
      { x: 20, y: 260, soil: 'dry' },
    ])

    const odd = tile([dotAt(1, 1, BG)])
    expect(() => readDesignedTile(odd)).toThrow(/soil dot .* colour the soil doesn't know/)
  })

  it('generates soil for every sector but the designer’s, and keeps the designer’s', () => {
    const soil = Array.from({ length: 60 }, (_, i) => dotAt(i % 48, Math.floor(i / 48) + 10))
    const designed = n('FRAME', 0, 0, 1920, 960, { name: 'left up', fills: [BG], children: soil })
    const map = n('FRAME', 0, 0, 3840, 960, { children: [designed] })
    const found = designedTiles(map)

    const humansA = tile([])
    const patch = ring(2000, 400, 40, [n('ELLIPSE', 2016, 416, 8, 8, { fills: [WHITE] })])
    const humansB = {
      ...tile([patch]),
      absoluteBoundingBox: { x: 1920, y: 0, width: 1920, height: 960 },
    }
    const humans = n('FRAME', 0, 0, 3840, 960, { children: [humansA, humansB] })
    const tiles = [
      { node: humansA, x: 0, y: 0, sector: 'A' },
      { node: humansB, x: 1920, y: 0, sector: 'B' },
    ]
    const { root, sectors, soil: lattice } = hogweedMap(humans, tiles, found)

    expect(root.children![0].children).toHaveLength(60) // the designer's tile, untouched
    const b = root.children![1].children!
    expect(b.map((k) => k.name)).toContain('weak soil')
    expect(sectors[0].soil).toMatchObject({ weak: 60, blank: 48 * 24 - 60 })
    expect(sectors[1].soil.weak).toBeGreaterThan(600)
    // The patch at cell (2, 10) of sector B: bare under it, blank around it.
    expect(lattice.get(50, 10)).toBeNull()
    expect(lattice.get(51, 10)).toBe('blank')
    // The same output on every run.
    expect(hogweedMap(humans, tiles, found).soil.cells).toEqual(lattice.cells)
  })
})
