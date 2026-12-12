import { describe, expect, it } from 'vitest'
import { buildSeedPatches, mapGeometry, placeholderContent, seedVersion } from './seed.ts'

describe('seed patches', () => {
  const patches = buildSeedPatches()

  it('has one patch per exported geometry, with unique ids', () => {
    expect(patches).toHaveLength(mapGeometry.patches.length)
    expect(new Set(patches.map((p) => p.id)).size).toBe(patches.length)
  })

  it('uses the hand-written content for P5', () => {
    const p5 = patches.find((p) => p.id === 'P5')!
    expect(p5.participants).toEqual(['Tonia', 'Zoia', 'Clavdia', 'Zina'])
    expect(p5.general.species).toBe('Heracleum sphondylium')
    expect(p5.memories).toHaveLength(1)
    expect(p5.messages).toHaveLength(3)
    expect(p5.source).toBe('seed')
  })

  it('fills patches without content with placeholders', () => {
    const other = patches.find((p) => p.id !== 'P5')!
    expect(other.general.species).toMatch(/^Heracleum /)
    expect(other.createdAt).toMatch(/Solar Day of Cicle \d+$/)
    expect(other.memories).toEqual([])
  })

  it('keeps hand-written content when geometry moves (re-export)', () => {
    const geo = mapGeometry.patches.map((g) => (g.id === 'P5' ? { ...g, x: g.x + 40 } : g))
    const p5 = buildSeedPatches(geo).find((p) => p.id === 'P5')!
    expect(p5.x).toBe(mapGeometry.patches.find((g) => g.id === 'P5')!.x + 40)
    expect(p5.participants).toHaveLength(4)
  })

  it('generates the same placeholders every time', () => {
    const g = mapGeometry.patches[0]
    expect(placeholderContent(g)).toEqual(placeholderContent(g))
  })

  it('gives cleaned patches a cleaned status text', () => {
    const cleaned = mapGeometry.patches.find((g) => g.status === 'cleaned')!
    expect(placeholderContent(cleaned).general.status).toMatch(/^Cleaned/)
  })

  it('changes the seed version when the seed changes', () => {
    const moved = patches.map((p, i) => (i === 0 ? { ...p, x: p.x + 1 } : p))
    expect(seedVersion(patches)).toBe(seedVersion(buildSeedPatches()))
    expect(seedVersion(moved)).not.toBe(seedVersion(patches))
  })
})
