import { describe, expect, it } from 'vitest'
import {
  classify,
  designedVariants,
  footprint,
  hogweedMap,
  hogweedTile,
  readDesignedTile,
} from './hogweed.ts'
import { readLabels } from './patches.ts'
import type { FigmaNode, Paint } from './types.ts'

const WHITE: Paint = { type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }
const BG: Paint = { type: 'SOLID', color: { r: 0.76, g: 0.78, b: 0.8, a: 1 } } // #c2c7cc
const FOREST: Paint = {
  type: 'SOLID',
  color: { r: 0xbf / 255, g: 0xd4 / 255, b: 0xcd / 255, a: 1 },
}
const PINK: Paint = { type: 'SOLID', color: { r: 0xfb / 255, g: 0xe5 / 255, b: 1, a: 1 } }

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
  classify(node, {
    tile: t,
    bg: '#c2c7cc',
    infoBoxes: new Set(),
    labels: new Set(readLabels(t, t.absoluteBoundingBox!).map((l) => l.figmaId)),
  })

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
      // An Antimonea patch: the sign, in pink since 2026-12-20 (white with 4 lines before).
      [
        ring(40, 40, 80, [line(44, 40, 72, 59), line(80, 99, 0, 21), line(44, 99, 71, 0)], {
          strokes: [PINK],
        }),
        'hogweed patch',
      ],
      [
        ring(40, 40, 80, [
          line(0, 0, 72, 59),
          line(0, 0, 0, 78),
          line(0, 0, 71, 0),
          line(0, 0, 30, 16),
        ]),
        'hogweed patch',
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
      // Since 2026-12-20 forest and water have colours of their own.
      [
        n('FRAME', 0, 0, 320, 240, {
          fills: [FOREST],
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

    // A label on a forest, in the forest's colour (as a sibling of the forest, or inside it).
    const forestLabel = () =>
      n('FRAME', 100, 110, 79, 15, {
        fills: [FOREST],
        children: [n('TEXT', 106, 110, 67, 15, { characters: 'f m34–a' })],
      })
    const inside = forestLabel()
    const forest = n('FRAME', 0, 0, 320, 240, {
      fills: [FOREST],
      strokes: [WHITE],
      children: [line(0, 10, 1920, 0), inside],
    })
    const beside = forestLabel()
    const t = tile([forest, beside])
    expect(kindOf(beside, t)).toBe('place label')
    expect(kindOf(forest, t)).toBe('biomass or water')
    expect(readLabels(t, t.absoluteBoundingBox!).map((l) => [l.figmaId, l.fill])).toEqual([
      [inside.id, '#bfd4cd'],
      [beside.id, '#bfd4cd'],
    ])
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
    // Obstruction area: no hatching, in the background colour.
    expect(kids[3]).toMatchObject({ id: water.id, children: [], fills: [BG] })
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
    expect(ground.water).toEqual([true]) // hatched with vertical lines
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

  it('are the hogweed variant of a tile’s component set, and win over generated ones', () => {
    const humansVariant = n('COMPONENT', 0, 1000, 1920, 960, { name: 'Property 1=Default' })
    const designed = n('COMPONENT', 0, 2000, 1920, 960, {
      name: 'Property 1=Variant2',
      fills: [BG],
      children: soil(60),
    })
    const sparse = n('COMPONENT', 0, 3000, 1920, 960, { children: soil(10) })
    const set = n('COMPONENT_SET', 0, 1000, 1920, 2960, {
      children: [humansVariant, designed, sparse],
    })

    const humansA = n('INSTANCE', 0, 0, 1920, 960, {
      componentId: humansVariant.id,
      fills: [BG],
      children: [n('ELLIPSE', 672, 552, 16, 16, { fills: [WHITE] })],
    })
    const humansB = {
      ...tile([triangle(0, 0)]),
      absoluteBoundingBox: { x: 1920, y: 0, width: 1920, height: 960 },
    }
    const tiles = [
      { node: humansA, x: 0, y: 0, sector: 'M34 – A' },
      { node: humansB, x: 1920, y: 0, sector: 'M34 – B' },
    ]
    const found = designedVariants(tiles, [set])
    expect(found.map((d) => [d.node.id, d.x, d.y, d.dots])).toEqual([[designed.id, 0, 0, 60]])
    expect(designedVariants(tiles, [])).toEqual([])

    const humans = n('FRAME', 0, 0, 3840, 960, { children: [humansA, humansB] })
    const { root, sectors } = hogweedMap(humans, tiles, found)
    expect(sectors.map((s) => [s.sector, s.source])).toEqual([
      ['M34 – A', 'designer'],
      ['M34 – B', 'generated'],
    ])
    expect(root.children![0].id).toBe(designed.id)
    // Drawn where the humans tile is, not where the variant sits in its set.
    expect(root.children![0].relativeTransform).toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ])
    // Generated: the facility is now a square; tints (if any) go first, dots last.
    const b = root.children![1].children!
    expect(b.map((k) => k.name)).toContain('obstruction')
    expect(b.at(-1)!.name).toMatch(/ soil$/)
  })
})

describe('soil on the hogweed map', () => {
  const GREY: Paint = {
    type: 'SOLID',
    color: { r: 0xda / 255, g: 0xe0 / 255, b: 0xe5 / 255, a: 1 },
  }
  const dotAt = (c: number, r: number, fill: Paint = GREY) =>
    n('ELLIPSE', c * 40 + 16, r * 40 + 16, 8, 8, { fills: [fill] })
  const DRY: Paint = { type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8, a: 1 } } // #cccccc
  const WET: Paint = { type: 'SOLID', color: { r: 0xbf / 255, g: 0xcd / 255, b: 0xd4 / 255, a: 1 } }
  /** Dry soil until 2026-12-20: one see-through, outlined cell. */
  const oldDry = (c: number, r: number) =>
    n('FRAME', c * 40, r * 40, 40, 40, {
      fills: [{ ...WHITE, opacity: 0.2 }],
      strokes: [WHITE],
      children: [dotAt(c, r)],
    })

  it('reads a designer tile: dots by colour, tinted ground, areas and symbols', () => {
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
      oldDry(0, 6),
      n('RECTANGLE', 0, 280, 320, 80, { fills: [DRY] }),
      n('RECTANGLE', 1480, 240, 40, 240, { fills: [WET] }),
    ])
    const g = readDesignedTile(designed)
    expect(g.areas).toEqual([{ x: 0, y: 0, width: 320, height: 240 }])
    expect(g.symbols).toEqual([{ x: 400, y: 0, width: 40, height: 40 }])
    expect(g.soil).toEqual([
      { x: 420, y: 20, soil: 'weak' },
      { x: 460, y: 20, soil: 'fair' },
      { x: 20, y: 260, soil: 'weak' },
    ])
    expect(g.tints).toEqual([
      { rect: { x: 0, y: 240, width: 40, height: 40 }, tint: 'dry' },
      { rect: { x: 0, y: 280, width: 320, height: 80 }, tint: 'dry' },
      { rect: { x: 1480, y: 240, width: 40, height: 240 }, tint: 'wet' },
    ])

    const odd = tile([dotAt(1, 1, BG)])
    expect(() => readDesignedTile(odd)).toThrow(/soil dot .* colour the soil doesn't know/)
  })

  it('generates soil for every sector but the designer’s, and keeps the designer’s', () => {
    const soil = Array.from({ length: 60 }, (_, i) => dotAt(i % 48, Math.floor(i / 48) + 10))
    const designed = n('COMPONENT', 0, 0, 1920, 960, {
      name: 'left up',
      fills: [BG],
      children: soil,
    })
    const found = [{ node: designed, x: 0, y: 0, dots: 60 }]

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
    const { root, sectors, soil: map } = hogweedMap(humans, tiles, found)
    const lattice = map.soil

    expect(root.children![0].children).toHaveLength(60) // the designer's tile, untouched
    const b = root.children![1].children!
    expect(b.map((k) => k.name)).toContain('weak soil')
    expect(sectors[0].soil).toMatchObject({ weak: 60, blank: 48 * 24 - 60 })
    expect(sectors[1].soil.weak).toBeGreaterThan(600)
    // The patch at cell (2, 10) of sector B: bare under it, blank around it.
    expect(lattice.get(50, 10)).toBeNull()
    expect(lattice.get(51, 10)).toBe('blank')
    // The same output on every run.
    expect(hogweedMap(humans, tiles, found).soil).toEqual(map)
  })
})
