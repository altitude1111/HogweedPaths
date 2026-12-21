import { describe, expect, it } from 'vitest'
import geometry from '../data/patches.geometry.json'
import { signGroups } from './home.ts'
import { placeLabel } from './map.ts'

/** "Rf-b3", "spc–a3": an abbreviation, a dash, a block. Names like "oak trees alley" aren't. */
const ABBREVIATED = /^([a-z]+)\s*[-–]\s*[a-z]\d+$/i

describe('map place labels', () => {
  it('fix an abbreviation in the design’s letter case and leave the rest', () => {
    expect(placeLabel('Rp-b1')).toBe('Rc-b1')
    expect(placeLabel('rp–b2')).toBe('rc–b2')
    expect(placeLabel('Rf-b3')).toBe('Rf-b3')
    expect(placeLabel('oak trees alley')).toBe('oak trees alley')
  })

  it('use only abbreviations of the Human Facilities signs', () => {
    // Place labels name facilities ("Rf-b3": Residential Facility). After a re-export, a label
    // whose abbreviation no facility sign explains fails here: a new one, or "Rp", which the
    // legend uses for Recovering Patch.
    const facilities = new Set(
      signGroups
        .flatMap((g) => g.sections)
        .filter((sec) => sec.heading.toLowerCase() === 'human facilities')
        .flatMap((sec) =>
          sec.signs.flatMap((sign) => /\(([^)]+)\)$/.exec(sign.caption)?.[1].toUpperCase() ?? []),
        ),
    )
    expect(facilities.size).toBeGreaterThan(0)
    const labels = geometry.labels.map((l) => placeLabel(l.text))
    expect(labels.filter((t) => ABBREVIATED.test(t)).length).toBeGreaterThan(0)
    const unknown = labels.filter((t) => {
      const m = ABBREVIATED.exec(t)
      return m && !facilities.has(m[1].toUpperCase())
    })
    expect(unknown).toEqual([])
  })
})
