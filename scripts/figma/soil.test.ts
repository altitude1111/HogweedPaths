import { describe, expect, it } from 'vitest'
import {
  cellRects,
  cellsUnder,
  generateSoil,
  type Ground,
  Lattice,
  random,
  type Soil,
  SOIL_COLORS,
  soilNodes,
  soilStats,
  type SoilInput,
  type Tint,
  TINT_COLORS,
} from './soil.ts'

/** A whole map (3 × 2 sectors of 48 × 24 cells) with nothing on it. */
function emptyMap(cols = 144, rows = 48): SoilInput {
  return {
    ground: new Lattice<Ground>(cols, rows, 'free'),
    fixed: new Lattice<Soil | null | undefined>(cols, rows, undefined),
    areas: [],
    water: [],
  }
}

function count<T>(lattice: Lattice<T>, kind: T): number {
  return lattice.cells.filter((s) => s === kind).length
}

/** The 8-connected groups of cells for which `has` holds. */
function groups(cols: number, rows: number, has: (c: number, r: number) => boolean): number[][][] {
  const seen = new Set<number>()
  const out: number[][][] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!has(c, r) || seen.has(r * cols + c)) continue
      const group: number[][] = []
      const stack = [[c, r]]
      seen.add(r * cols + c)
      while (stack.length) {
        const [x, y] = stack.pop()!
        group.push([x, y])
        for (const [dc, dr] of NEAR) {
          const [nx, ny] = [x + dc, y + dr]
          if (
            nx >= 0 &&
            ny >= 0 &&
            nx < cols &&
            ny < rows &&
            has(nx, ny) &&
            !seen.has(ny * cols + nx)
          ) {
            seen.add(ny * cols + nx)
            stack.push([nx, ny])
          }
        }
      }
      out.push(group)
    }
  return out
}

const NEAR = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
]

describe('random', () => {
  it('depends only on its key', () => {
    expect(random('fair', 3, 4)).toBe(random('fair', 3, 4))
    expect(random('fair', 3, 4)).not.toBe(random('fair', 4, 3))
    const values = Array.from({ length: 1000 }, (_, i) => random('x', i))
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...values)).toBeLessThan(1)
    // Spread evenly enough for tuning by chance per block.
    const mean = values.reduce((a, b) => a + b) / values.length
    expect(mean).toBeGreaterThan(0.45)
    expect(mean).toBeLessThan(0.55)
  })
})

describe('cellsUnder', () => {
  it('covers the cells a box covers, both cells when it sits half a cell off the lattice', () => {
    expect(cellsUnder({ x: 80, y: 40, width: 80, height: 80 })).toEqual({ c: 2, r: 1, w: 2, h: 2 })
    expect(cellsUnder({ x: 1060, y: 240, width: 40, height: 40 })).toEqual({
      c: 26,
      r: 6,
      w: 2,
      h: 1,
    })
    // A 2 px outline sticking out doesn't reach the next cell.
    expect(cellsUnder({ x: 39, y: 39, width: 42, height: 42 })).toEqual({ c: 1, r: 1, w: 1, h: 1 })
  })
})

describe('generateSoil', () => {
  it('leaves symbols and areas bare, and a blank ring around each symbol', () => {
    const map = emptyMap()
    map.ground.set(20, 10, 'symbol')
    for (let r = 30; r < 36; r++) for (let c = 60; c < 68; c++) map.ground.set(c, r, 'area')
    map.areas.push({ c: 60, r: 30, w: 8, h: 6 })
    const { soil } = generateSoil(map)

    expect(soil.get(20, 10)).toBeNull()
    const ring = NEAR.map(([dc, dr]) => soil.get(20 + dc, 10 + dr))
    expect(ring.filter((s) => s === 'blank').length).toBeGreaterThanOrEqual(7)
    expect(ring.every((s) => s === 'blank' || s === 'weak' || s === 'fair')).toBe(true)
    for (let r = 30; r < 36; r++) for (let c = 60; c < 68; c++) expect(soil.get(c, r)).toBeNull()
    // Obstruction areas don't blank the cells around them.
    expect(soil.get(59, 32)).not.toBeNull()
  })

  it('puts nutrient-rich soil on every cell of farmland', () => {
    const map = emptyMap()
    for (let r = 5; r < 11; r++) for (let c = 30; c < 40; c++) map.ground.set(c, r, 'fertile')
    const { soil, tint } = generateSoil(map)
    for (let r = 5; r < 11; r++)
      for (let c = 30; c < 40; c++) {
        expect(soil.get(c, r)).toBe('rich')
        expect(tint.get(c, r)).toBeNull()
      }
  })

  it('mixes soils on open ground', () => {
    // On a map with no symbols. In a real sector about 40% of the cells are under or next to a
    // symbol, so the same clusters make up about twice the share of the dots there (the export
    // prints the check against the designer's sector A: fair 18%, nutrient-rich 7%).
    const { soil, tint } = generateSoil(emptyMap())
    const dots = soil.cells.filter((s) => s && s !== 'blank').length
    expect(count(soil, 'blank') / soil.cells.length).toBeLessThan(0.05)
    expect(count(soil, 'fair') / dots).toBeGreaterThan(0.05)
    expect(count(soil, 'fair') / dots).toBeLessThan(0.15)
    expect(count(soil, 'rich') / dots).toBeGreaterThan(0.015)
    expect(count(soil, 'rich') / dots).toBeLessThan(0.06)
    // With no areas to line, only the dry blocks: about one per sector, 4 to 9 cells each.
    const blocks = groups(144, 48, (c, r) => tint.get(c, r) === 'dry')
    expect(blocks.length).toBeGreaterThanOrEqual(3)
    expect(blocks.length).toBeLessThanOrEqual(15)
    expect(count(tint, 'wet')).toBe(0)
  })

  it('lays dry blocks of 2 to 3 cells a side on open ground, apart from each other', () => {
    const map = emptyMap()
    for (let i = 0; i < 200; i++)
      map.ground.set(
        Math.floor(random('s', i, 'c') * 144),
        Math.floor(random('s', i, 'r') * 48),
        'symbol',
      )
    const { soil, tint } = generateSoil(map)
    const blocks = groups(144, 48, (c, r) => tint.get(c, r) === 'dry')
    expect(blocks.length).toBeGreaterThan(0)
    for (const block of blocks) {
      const cs = block.map(([c]) => c)
      const rs = block.map(([, r]) => r)
      const w = Math.max(...cs) - Math.min(...cs) + 1
      const h = Math.max(...rs) - Math.min(...rs) + 1
      expect(block.length).toBe(w * h) // a whole rectangle, not two touching
      expect([w, h].every((n) => n >= 2 && n <= 3)).toBe(true)
      for (const [x, y] of block) {
        expect(map.ground.get(x, y)).toBe('free')
        // A tinted cell holds a fair dot, never a blank.
        expect(soil.get(x, y)).toBe('fair')
      }
    }
  })

  it('lines forest with dry soil along whole sides, and water with waterlogged soil', () => {
    const map = emptyMap()
    const areas = [
      { c: 10, r: 10, w: 8, h: 6, water: false },
      { c: 40, r: 10, w: 5, h: 12, water: true },
      { c: 70, r: 20, w: 8, h: 8, water: false },
      { c: 100, r: 20, w: 6, h: 10, water: true },
    ]
    for (const a of areas) {
      for (let r = a.r; r < a.r + a.h; r++)
        for (let c = a.c; c < a.c + a.w; c++) map.ground.set(c, r, 'area')
      map.areas.push(a)
      map.water!.push(a.water)
    }
    const { tint } = generateSoil(map)
    const beside = (a: (typeof areas)[number], t: Tint) => {
      let n = 0
      for (let r = a.r - 2; r < a.r + a.h + 2; r++)
        for (let c = a.c - 2; c < a.c + a.w + 2; c++) if (tint.get(c, r) === t) n++
      return n
    }
    const forests = areas.filter((a) => !a.water)
    const waters = areas.filter((a) => a.water)
    expect(forests.reduce((n, a) => n + beside(a, 'dry'), 0)).toBeGreaterThan(0)
    expect(waters.reduce((n, a) => n + beside(a, 'wet'), 0)).toBeGreaterThan(0)
    for (const a of forests) expect(beside(a, 'wet')).toBe(0)
    // Never inside an area.
    for (const a of areas)
      for (let r = a.r; r < a.r + a.h; r++)
        for (let c = a.c; c < a.c + a.w; c++) expect(tint.get(c, r)).toBeNull()
  })

  it('keeps what the designer drew, and runs the designer’s clusters on across the border', () => {
    const map = emptyMap()
    // Sector A (48 × 24 cells) is the designer's: blank, with a fair block touching its right edge.
    for (let r = 0; r < 24; r++) for (let c = 0; c < 48; c++) map.fixed.set(c, r, 'blank')
    for (let r = 10; r < 13; r++) for (let c = 44; c < 48; c++) map.fixed.set(c, r, 'fair')
    map.fixed.set(5, 5, null)
    map.fixedTint = new Lattice<Tint | null | undefined>(144, 48, undefined)
    for (let r = 0; r < 24; r++) for (let c = 0; c < 48; c++) map.fixedTint.set(c, r, null)
    map.fixedTint.set(3, 3, 'wet')
    const { soil, tint } = generateSoil(map)
    for (let r = 0; r < 24; r++)
      for (let c = 0; c < 48; c++) {
        expect(soil.get(c, r)).toBe(map.fixed.get(c, r))
        expect(tint.get(c, r)).toBe(c === 3 && r === 3 ? 'wet' : null)
      }
    for (let r = 10; r < 13; r++) expect(soil.get(48, r)).toBe('fair')
    // Nothing spills from the generated sectors into the designer's.
    expect(count(soil, 'rich')).toBeGreaterThan(0)
  })

  it('is the same on every run, and a change stays local', () => {
    const before = generateSoil(emptyMap())
    expect(generateSoil(emptyMap())).toEqual(before)

    const map = emptyMap()
    map.ground.set(5, 5, 'symbol')
    const after = generateSoil(map)
    const changed: number[][] = []
    for (let r = 0; r < 48; r++)
      for (let c = 0; c < 144; c++)
        if (
          before.soil.get(c, r) !== after.soil.get(c, r) ||
          before.tint.get(c, r) !== after.tint.get(c, r)
        )
          changed.push([c, r])
    expect(changed.length).toBeGreaterThan(0)
    // Clusters choose their place within their block (at most 24 × 12 cells) and reach out a few
    // cells from it, so a change can't travel further than that.
    for (const [c, r] of changed) {
      expect(c).toBeLessThan(24 + 8)
      expect(r).toBeLessThan(12 + 8)
    }
  })
})

describe('cellRects', () => {
  it('covers the cells with few rectangles: row runs merged down', () => {
    const on = new Set(['1,0', '2,0', '1,1', '2,1', '4,1', '0,2', '1,2', '2,2'])
    expect(cellRects({ c: 0, r: 0, w: 5, h: 3 }, (c, r) => on.has(`${c},${r}`))).toEqual([
      { c: 1, r: 0, w: 2, h: 2 },
      { c: 4, r: 1, w: 1, h: 1 },
      { c: 0, r: 2, w: 3, h: 1 },
    ])
  })
})

describe('soilNodes', () => {
  it('draws the tints as rectangles and one path per dot colour, in the sector’s coordinates', () => {
    const soil = new Lattice<Soil | null>(4, 2, null)
    const tint = new Lattice<Tint | null>(4, 2, null)
    soil.set(2, 0, 'weak')
    soil.set(3, 0, 'weak')
    soil.set(2, 1, 'rich')
    soil.set(3, 1, 'fair')
    tint.set(3, 0, 'dry')
    tint.set(3, 1, 'dry')
    tint.set(2, 1, 'wet')
    soil.set(0, 0, 'fair') // outside the sector
    const { tints, dots } = soilNodes({ soil, tint }, { c: 2, r: 0, w: 2, h: 2 }, '1:2')

    expect(tints.map((n) => n.name)).toEqual(['dry soil', 'waterlogged soil'])
    expect(tints[0]).toMatchObject({
      type: 'RECTANGLE',
      size: { x: 40, y: 80 },
      relativeTransform: [
        [1, 0, 40],
        [0, 1, 0],
      ],
    })
    expect(tints[0].strokes).toBeUndefined()
    expect(tints[1].fills![0].color).toMatchObject({ r: 0xbf / 255, g: 0xcd / 255, b: 0xd4 / 255 })
    expect(TINT_COLORS).toEqual({ dry: '#cccccc', wet: '#bfcdd4' })

    expect(dots.map((n) => n.name)).toEqual(['weak soil', 'fair soil', 'rich soil'])
    const [weak, , rich] = dots
    // Dots of 8 units at the cell centres (20, 20) and (60, 20).
    expect(weak.fillGeometry).toEqual([
      {
        path: 'M16 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM56 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0z',
        windingRule: 'NONZERO',
      },
    ])
    expect(rich.fills![0].color).toMatchObject({ r: 0xb2 / 255, g: 1, b: 0xd3 / 255 })
    expect(SOIL_COLORS.rich).toBe('#b2ffd3')
  })
})

describe('soilStats', () => {
  it('counts soils, blanks next to symbols and clusters', () => {
    const ground = new Lattice<Ground>(6, 3, 'free')
    ground.set(0, 0, 'symbol')
    const soil = new Lattice<Soil | null>(6, 3, 'weak')
    soil.set(0, 0, null)
    soil.set(1, 0, 'blank')
    soil.set(0, 1, 'blank')
    for (const [c, r] of [
      [3, 0],
      [4, 0],
      [3, 1],
      [5, 2],
    ])
      soil.set(c, r, 'fair')
    const tint = new Lattice<Tint | null>(6, 3, null)
    tint.set(2, 2, 'dry')
    tint.set(5, 2, 'wet')
    const s = soilStats({ soil, tint }, ground, { c: 0, r: 0, w: 6, h: 3 })
    expect(s).toMatchObject({ free: 17, weak: 11, fair: 4, blank: 2, dry: 1, wet: 1 })
    expect(s.fairClusters).toEqual([3, 1])
    expect(s.dottedNear).toBeCloseTo(1 / 3) // (1, 1) has a dot, (1, 0) and (0, 1) don't
    expect(s.dottedAway).toBe(1)
  })
})
