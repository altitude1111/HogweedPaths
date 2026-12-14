import { describe, expect, it } from 'vitest'
import {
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
} from './soil.ts'

/** A whole map (3 × 2 sectors of 48 × 24 cells) with nothing on it. */
function emptyMap(cols = 144, rows = 48): SoilInput {
  return {
    ground: new Lattice<Ground>(cols, rows, 'free'),
    fixed: new Lattice<Soil | null | undefined>(cols, rows, undefined),
    areas: [],
  }
}

function count(soil: Lattice<Soil | null>, kind: Soil | null): number {
  return soil.cells.filter((s) => s === kind).length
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
    const soil = generateSoil(map)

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
    const soil = generateSoil(map)
    for (let r = 5; r < 11; r++) for (let c = 30; c < 40; c++) expect(soil.get(c, r)).toBe('rich')
  })

  it('mixes soils on open ground', () => {
    // On a map with no symbols. In a real sector about 40% of the cells are under or next to a
    // symbol, so the same clusters make up about twice the share of the dots there (the export
    // prints the check against the designer's sector A: fair 18%, nutrient-rich 7%).
    const soil = generateSoil(emptyMap())
    const dots = soil.cells.filter((s) => s && s !== 'blank').length
    expect(count(soil, 'blank') / soil.cells.length).toBeLessThan(0.05)
    expect(count(soil, 'fair') / dots).toBeGreaterThan(0.05)
    expect(count(soil, 'fair') / dots).toBeLessThan(0.15)
    expect(count(soil, 'rich') / dots).toBeGreaterThan(0.015)
    expect(count(soil, 'rich') / dots).toBeLessThan(0.06)
    // About 8 dry cells per sector.
    expect(count(soil, 'dry')).toBeGreaterThan(6 * 4)
    expect(count(soil, 'dry')).toBeLessThan(6 * 14)
  })

  it('lays dry soil in straight runs of 2 to 6 cells, apart from each other and from symbols', () => {
    const map = emptyMap()
    for (let i = 0; i < 200; i++)
      map.ground.set(
        Math.floor(random('s', i, 'c') * 144),
        Math.floor(random('s', i, 'r') * 48),
        'symbol',
      )
    const soil = generateSoil(map)
    const seen = new Set<number>()
    let runs = 0
    for (let r = 0; r < 48; r++) {
      for (let c = 0; c < 144; c++) {
        if (soil.get(c, r) !== 'dry' || seen.has(r * 144 + c)) continue
        runs++
        const run: number[][] = []
        const stack = [[c, r]]
        seen.add(r * 144 + c)
        while (stack.length) {
          const [x, y] = stack.pop()!
          run.push([x, y])
          for (const [dc, dr] of NEAR) {
            const [nx, ny] = [x + dc, y + dr]
            if (soil.get(nx, ny) === 'dry' && !seen.has(ny * 144 + nx)) {
              seen.add(ny * 144 + nx)
              stack.push([nx, ny])
            }
          }
        }
        expect(run.length).toBeGreaterThanOrEqual(2)
        expect(run.length).toBeLessThanOrEqual(6)
        const straight =
          run.every(([x]) => x === run[0][0]) || run.every(([, y]) => y === run[0][1])
        expect(straight).toBe(true)
        for (const [x, y] of run) {
          expect(map.ground.get(x, y)).toBe('free')
          expect(NEAR.some(([dc, dr]) => map.ground.get(x + dc, y + dr) === 'symbol')).toBe(false)
        }
      }
    }
    expect(runs).toBeGreaterThan(0)
  })

  it('keeps what the designer drew, and runs the designer’s clusters on across the border', () => {
    const map = emptyMap()
    // Sector A (48 × 24 cells) is the designer's: blank, with a fair block touching its right edge.
    for (let r = 0; r < 24; r++) for (let c = 0; c < 48; c++) map.fixed.set(c, r, 'blank')
    for (let r = 10; r < 13; r++) for (let c = 44; c < 48; c++) map.fixed.set(c, r, 'fair')
    map.fixed.set(5, 5, null)
    const soil = generateSoil(map)
    for (let r = 0; r < 24; r++)
      for (let c = 0; c < 48; c++) expect(soil.get(c, r)).toBe(map.fixed.get(c, r))
    for (let r = 10; r < 13; r++) expect(soil.get(48, r)).toBe('fair')
    // Nothing spills from the generated sectors into the designer's.
    expect(count(soil, 'rich')).toBeGreaterThan(0)
  })

  it('is the same on every run, and a change stays local', () => {
    const before = generateSoil(emptyMap())
    expect(generateSoil(emptyMap()).cells).toEqual(before.cells)

    const map = emptyMap()
    map.ground.set(5, 5, 'symbol')
    const after = generateSoil(map)
    const changed: number[][] = []
    for (let r = 0; r < 48; r++)
      for (let c = 0; c < 144; c++) if (before.get(c, r) !== after.get(c, r)) changed.push([c, r])
    expect(changed.length).toBeGreaterThan(0)
    // Clusters choose their place within their block (at most 24 × 12 cells) and reach out a few
    // cells from it, so a change can't travel further than that.
    for (const [c, r] of changed) {
      expect(c).toBeLessThan(24 + 8)
      expect(r).toBeLessThan(12 + 8)
    }
  })
})

describe('soilNodes', () => {
  it('draws one path per dot colour and a frame per dry cell, in the sector’s coordinates', () => {
    const soil = new Lattice<Soil | null>(4, 2, null)
    soil.set(2, 0, 'weak')
    soil.set(3, 0, 'weak')
    soil.set(2, 1, 'rich')
    soil.set(3, 1, 'dry')
    soil.set(0, 0, 'fair') // outside the sector
    const nodes = soilNodes(soil, { c: 2, r: 0, w: 2, h: 2 }, '1:2')

    expect(nodes.map((n) => n.name)).toEqual(['dry soil', 'weak soil', 'rich soil'])
    const [dry, weak, rich] = nodes
    expect(dry).toMatchObject({
      type: 'FRAME',
      strokeWeight: 2,
      relativeTransform: [
        [1, 0, 40],
        [0, 1, 40],
      ],
      children: [{ type: 'ELLIPSE', size: { x: 8, y: 8 } }],
    })
    expect(dry.fills![0].opacity).toBeCloseTo(0.2)
    // Dots of 8 units at the cell centres (20, 20) and (60, 20).
    expect(weak.fillGeometry).toEqual([
      {
        path: 'M16 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM56 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0z',
        windingRule: 'NONZERO',
      },
    ])
    expect(rich.fills![0].color).toMatchObject({ r: 0xb2 / 255, g: 1, b: 0xb2 / 255 })
    expect(SOIL_COLORS.rich).toBe('#b2ffb2')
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
    soil.set(2, 2, 'dry')
    const s = soilStats(soil, ground, { c: 0, r: 0, w: 6, h: 3 })
    expect(s).toMatchObject({ free: 17, weak: 10, fair: 4, dry: 1, blank: 2 })
    expect(s.fairClusters).toEqual([3, 1])
    expect(s.dottedNear).toBeCloseTo(1 / 3) // (1, 1) has a dot, (1, 0) and (0, 1) don't
    expect(s.dottedAway).toBe(1)
  })
})
