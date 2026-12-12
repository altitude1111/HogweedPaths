import { describe, expect, it } from 'vitest'
import { areaAt, centreOn, isInView, nearestStep, stepFrom, toMap, zoomSteps } from './zoom.ts'

const steps = zoomSteps(1920, 960, 5761, 1920)

describe('zoom steps', () => {
  it('maps 2X to the design view and 1X to the whole map', () => {
    expect(steps.map((s) => s.label)).toEqual(['1X', '2X', '4X', '8X'])
    expect(steps[1].k).toBe(1)
    expect(steps[0].k).toBeCloseTo(1920 / 5761)
  })

  it('scales with the viewport width', () => {
    expect(zoomSteps(1366, 683, 5761, 1920)[1].k).toBeCloseTo(1366 / 1920)
  })

  it('names the nearest step', () => {
    expect(nearestStep(1.1, steps).label).toBe('2X')
    expect(nearestStep(3.5, steps).label).toBe('8X')
    expect(nearestStep(0.34, steps).label).toBe('1X')
  })

  it('steps in and out, stopping at the ends', () => {
    expect(stepFrom(1, steps, 1).label).toBe('4X')
    expect(stepFrom(1, steps, -1).label).toBe('1X')
    expect(stepFrom(1.5, steps, -1).label).toBe('2X')
    expect(stepFrom(4, steps, 1).label).toBe('8X')
    expect(stepFrom(steps[0].k, steps, -1).label).toBe('1X')
  })
})

describe('view maths', () => {
  it('centres a map point and maps it back', () => {
    const v = centreOn(2, 560, 720, 1519, 960)
    const [x, y] = toMap(v, 1519 / 2, 480)
    expect(x).toBeCloseTo(560)
    expect(y).toBeCloseTo(720)
  })

  it('knows whether a patch is fully on screen', () => {
    const v = { k: 1, x: 0, y: 0 }
    expect(isInView(v, 560, 720, 40, 1519, 960)).toBe(true)
    expect(isInView(v, 1500, 720, 40, 1519, 960)).toBe(false) // under the side panel
    expect(isInView(v, 3000, 720, 40, 1519, 960)).toBe(false)
  })

  it('finds the sector under a point', () => {
    const sectors = [
      { name: 'A', x: 0, y: 0, width: 1920, height: 960 },
      { name: 'B', x: 1920, y: 0, width: 1920, height: 960 },
    ]
    expect(areaAt(sectors, 100, 100)?.name).toBe('A')
    expect(areaAt(sectors, 1920, 0)?.name).toBe('B')
    expect(areaAt(sectors, 100, 2000)).toBeUndefined()
  })
})
