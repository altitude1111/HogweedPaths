import { describe, expect, it } from 'vitest'
import { illustrations } from '../assets/illustrations.ts'
import { artifactCells, motifs, signGroups } from './home.ts'
import { conditionsStrip } from './map.ts'
import { loopIllustration } from './mothersTales.ts'

const used = [
  ...motifs,
  ...Object.values(signGroups).flatMap((group) => group.signs.map((sign) => sign.illustration)),
  ...artifactCells.map((cell) => cell.illustration),
  loopIllustration,
  ...[...conditionsStrip.humans, ...conditionsStrip.hogweed].map((cell) => cell.sign),
]

describe('illustrations', () => {
  it('exist for every name the content uses (a re-export may rename them)', () => {
    for (const name of used) expect(illustrations, name).toHaveProperty(name)
  })

  it('fill the home artifacts grid with 16 different patterns', () => {
    const names = artifactCells.map((cell) => cell.illustration)
    expect(names).toHaveLength(16)
    expect(new Set(names).size).toBe(16)
  })

  it('have a design size', () => {
    for (const [name, data] of Object.entries(illustrations)) {
      expect(data.width, name).toBeGreaterThan(0)
      expect(data.height, name).toBeGreaterThan(0)
    }
  })

  it('get ids unique to their file', () => {
    const ids = Object.values(illustrations).flatMap((data) =>
      [...data.markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    )
    expect(new Set(ids).size).toBe(ids.length)
    for (const { markup } of Object.values(illustrations)) {
      for (const [, ref] of markup.matchAll(/url\(#([^)]+)\)/g)) {
        expect(markup).toContain(`id="${ref}"`)
      }
    }
  })
})
