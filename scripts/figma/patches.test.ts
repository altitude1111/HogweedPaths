import { describe, expect, it } from 'vitest'
import {
  assignIds,
  type FoundPatch,
  type PatchGeometry,
  pinsFromLabels,
  readInfoBoxes,
  readLabels,
  scanMap,
  sectorAt,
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

const kinds = { '#e5fffb': 'yellow' } as const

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
      ['active', '4x', 'yellow', 240, 140],
      ['active', '8x', 'white', 180, 480],
      ['cleaned', '1x', 'white', 608, 108],
    ])
    expect(scan.patches[0].sector).toBe('M34 – A')
    expect(scan.patches[0].zone).toBe('Ruropolis C21, Zone M34')
    expect(scan.infoBoxIds).toHaveLength(1)
  })

  it('finds the Antimonea sign as an active patch of its own type', () => {
    const PINK: Paint = { type: 'SOLID', color: { r: 0xfb / 255, g: 0xe5 / 255, b: 1, a: 1 } }
    const stroked = (x: number, y: number, w: number, h: number) =>
      node('VECTOR', x, y, w, h, { strokes: [PINK] })
    const sign = node('FRAME', OX + 1480, OY + 720, 80, 80, {
      cornerRadius: 250,
      strokes: [PINK],
      children: [
        stroked(OX + 1484, OY + 720, 72, 59),
        stroked(OX + 1520, OY + 779, 0, 21),
        stroked(OX + 1484, OY + 779, 71, 0),
      ],
    })
    // The 40 unit biodiversity sign has lines in a circle too: not a patch.
    const umbel = node('FRAME', OX + 300, OY + 100, 40, 40, {
      cornerRadius: 20,
      strokes: [WHITE],
      children: [stroked(0, 0, 16, 29), stroked(0, 0, 16, 29), stroked(0, 0, 0, 39)],
    })
    const scan = scanMap(map([tile('left', OX, OY, [sign, umbel])]), kinds)
    expect(scan.patches.map((p) => [p.figmaId, p.status, p.size, p.kind, p.x, p.y])).toEqual([
      [sign.id, 'active', '4x', 'antimonea', 1520, 760],
    ])
  })

  it('reads the info box wordings, and gives sector A the zone the others name', () => {
    const box = (x: number, y: number, text: string) =>
      node('GROUP', x, y, 480, 120, {
        name: 'zoom',
        children: [node('TEXT', x + 126, y + 18, 134, 45, { characters: text })],
      })
    const a = tile('left up', OX, OY, [
      box(OX, OY + 880, 'Ruropolis C21, \nSector M34, Zone A\nZoom 2X'),
    ])
    const b = tile('centre up', OX + 1920, OY, [
      box(OX + 1920, OY + 880, 'Ruropolis C21, Zone M34\nSector M34 – B\nZoom 2X'),
    ])
    expect(readInfoBoxes(a)).toMatchObject({ zone: undefined, sector: 'M34, Zone A' })
    expect(readInfoBoxes(b)).toMatchObject({ zone: 'Ruropolis C21, Zone M34', sector: 'M34 – B' })
    const scan = scanMap(map([a, b]), kinds)
    expect(scan.tiles.map((t) => [t.sector, t.zone])).toEqual([
      ['M34 – A', 'Ruropolis C21, Zone M34'],
      ['M34 – B', 'Ruropolis C21, Zone M34'],
    ])
    expect(scan.infoBoxIds).toHaveLength(2)
  })

  it('names sectors by position, whatever their info box says', () => {
    const m = map([
      tile('left', OX, OY, [infoBox(OX, OY + 800, 'M34 – A')]),
      tile('right', OX + 1920, OY, [infoBox(OX + 1920, OY + 800, 'M34 – A')]),
    ])
    expect(scanMap(m, kinds).tiles.map((t) => t.sector)).toEqual(['M34 – A', 'M34 – B'])
    expect(sectorAt({ x: 3840, y: 960, width: 1920, height: 960 }, 'Ruropolis C21, Zone M34')).toBe(
      'M34 – F',
    )
    // The third row, since 2026-12-20.
    expect(sectorAt({ x: 0, y: 1920, width: 1920, height: 960 }, 'Zone M34')).toBe('M34 – G')
    expect(sectorAt({ x: 3840, y: 1920, width: 1920, height: 960 }, 'Zone M34')).toBe('M34 – I')
    expect(sectorAt({ x: 0, y: 2880, width: 1920, height: 960 }, 'Zone M34')).toBeUndefined()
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

describe('readInfoBoxes', () => {
  it('takes the box-sized group around the text, not a grid group the box sits in', () => {
    const box = infoBox(OX, OY + 800, 'M34 – B')
    const zoom = node('GROUP', OX, OY + 800, 480, 120, { name: 'zoom', children: [box] })
    const grid = node('GROUP', OX, OY, 1920, 1000, {
      name: 'grid h',
      children: [node('VECTOR', OX, OY + 40, 1920, 0), zoom],
    })
    const t = tile('left', OX, OY, [grid])
    expect(readInfoBoxes(t)).toEqual({
      ids: [zoom.id],
      zone: 'Ruropolis C21, Zone M34',
      sector: 'M34 – B',
    })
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

/** Patches of a previous export: [figmaId, id] pairs, placed far apart. */
function prev(...pairs: [string, string, number?, number?][]): PatchGeometry[] {
  return pairs.map(([figmaId, id, x = 0, y = 0]) => ({ ...found(figmaId, x, y), id }))
}

describe('assignIds', () => {
  it('numbers new patches in reading order, filling gaps around pinned labels', () => {
    const ps = [
      found('a', 500, 100),
      found('b', 100, 100),
      found('c', 100, 50, 'hogweed S', 'M34 – B'),
    ]
    const { patches } = assignIds(ps, [], new Map([['a', 'P2']]))
    expect(patches.map((p) => [p.id, p.figmaId])).toEqual([
      ['P1', 'b'],
      ['P2', 'a'],
      ['P3', 'c'],
    ])
  })

  it('keeps previous labels, and never reuses the label of a removed patch', () => {
    const previous = prev(['a', 'P1', 0, 0], ['gone', 'P2', 500, 500])
    const { patches } = assignIds([found('a', 0, 0), found('new', 10, 10)], previous, new Map())
    expect(patches.map((p) => [p.id, p.figmaId])).toEqual([
      ['P1', 'a'],
      ['P3', 'new'],
    ])
  })

  it('prefers a "P7" layer name, then a design label, then the previous label', () => {
    const previous = prev(['a', 'P1', 0, 0], ['b', 'P2', 10, 10])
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
      [],
      new Map(),
    )
    expect(patches.map((p) => p.id).sort()).toEqual(['P1', 'P4'])
    expect(warnings).toHaveLength(1)
  })

  it('gives a rebuilt patch (new node id) the id of the previous patch at the same place', () => {
    // P5 was node 96:9645; the designer rebuilt sector A, so the same patch is now 294:72610.
    const previous: PatchGeometry[] = [
      { ...found('96:9645', 560, 720), id: 'P5', d: 80, size: '4x' },
      { ...found('96:1', 100, 100), id: 'P1' },
      { ...found('96:2', 300, 300), id: 'P2' },
    ]
    const now = [
      { ...found('294:72610', 561.5, 718), d: 80, size: '4x' as const }, // within 4 units
      found('294:2', 104.5, 100), // 4.5 units away: too far
      { ...found('294:3', 300, 300), d: 80, size: '4x' as const }, // same place, other size
    ]
    const { patches, counts } = assignIds(now, previous, new Map())
    // New ids go in reading order, after the reserved P1, P2 and P5.
    expect(patches.map((p) => [p.figmaId, p.id])).toEqual([
      ['294:2', 'P3'],
      ['294:3', 'P4'],
      ['294:72610', 'P5'],
    ])
    expect(counts).toEqual({ name: 0, label: 0, node: 0, position: 1, new: 2 })
  })

  it('matches by node id before position, so a moved patch keeps its own id', () => {
    const previous = prev(['a', 'P1', 0, 0], ['b', 'P2', 200, 200])
    // a moved onto b's old place; b is gone.
    const { patches, counts } = assignIds([found('a', 200, 200)], previous, new Map())
    expect(patches.map((p) => [p.figmaId, p.id])).toEqual([['a', 'P1']])
    expect(counts.node).toBe(1)
  })

  it('matches a layer that moved into an instance by its own id', () => {
    // Sector A became an instance on 2026-12-20: its layer 294:72610 is now I338:94918;294:72610.
    const previous = prev(['294:72610', 'P5', 560, 720])
    const { patches, counts } = assignIds(
      [found('I338:94918;294:72610', 0, 0)],
      previous,
      new Map(),
    )
    expect(patches.map((p) => p.id)).toEqual(['P5'])
    expect(counts.node).toBe(1)
  })
})

describe('place labels', () => {
  /** A label as drawn on the map: a frame in the tile colour holding one text. */
  function label(x: number, y: number, w: number, text: string, fill: Paint = GREY): FigmaNode {
    return node('FRAME', x, y, w, 20, {
      fills: [fill],
      children: [node('TEXT', x + 6, y + 2.5, w - 12, 15, { characters: text })],
    })
  }

  it('reads label boxes and their text in map coordinates, nested or not, and pins "p5"', () => {
    const p5 = label(OX + 470, OY + 710, 28, 'p5')
    const spc = label(OX + 611, OY + 50, 61, 'spc-a2')
    const alley = label(OX + 95, OY + 112, 130, 'oak trees alley')
    const nature = node('FRAME', OX, OY, 320, 240, {
      fills: [GREY],
      strokes: [WHITE],
      children: [alley],
    })
    const notALabel = label(OX + 900, OY + 50, 61, 'white box', WHITE)
    const t = tile('left', OX, OY, [p5, spc, nature, notALabel, infoBox(OX, OY + 800, 'M34 – A')])
    const labels = readLabels(t, { x: OX, y: OY, width: 3840, height: 960 })
    expect(labels.map((l) => [l.figmaId, l.text, l.x, l.y, l.box])).toEqual([
      [p5.id, 'p5', 484, 720, { x: 470, y: 710, width: 28, height: 20 }],
      [spc.id, 'spc-a2', 641.5, 60, { x: 611, y: 50, width: 61, height: 20 }],
      [alley.id, 'oak trees alley', 160, 122, { x: 95, y: 112, width: 130, height: 20 }],
    ])
    const pins = pinsFromLabels(labels, [found('far', 1500, 100), found('near', 560, 720)])
    expect([...pins]).toEqual([['near', 'P5']])
  })
})
