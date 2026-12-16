import { describe, expect, it } from 'vitest'
import { illustrations } from '../assets/illustrations.ts'
import { artifactCells, motifs, signGroups } from './home.ts'
import { conditionsStrip } from './map.ts'
import { loopIllustration } from './mothersTales.ts'

const used = [
  ...motifs,
  ...signGroups.flatMap((group) =>
    group.sections.flatMap((section) => section.signs.map((sign) => sign.illustration)),
  ),
  ...artifactCells.flatMap((cell) => (cell.illustration ? [cell.illustration] : [])),
  loopIllustration,
  ...[...conditionsStrip.humans, ...conditionsStrip.hogweed].map((cell) => cell.sign),
]

describe('illustrations', () => {
  it('exist for every name the content uses (a re-export may rename them)', () => {
    for (const name of used) expect(illustrations, name).toHaveProperty(name)
  })

  it('label the home artifacts grid a.no 1 to 16', () => {
    expect(artifactCells.map((cell) => cell.label)).toEqual(
      Array.from({ length: 16 }, (_, i) => `a.no ${i + 1}`),
    )
  })

  it('give both home sign groups their signs, each drawn once', () => {
    expect(signGroups.map((group) => group.id)).toEqual(['hogweed', 'humans'])
    const names = signGroups.flatMap((g) => g.sections.flatMap((sec) => sec.signs))
    expect(names.length).toBeGreaterThan(0)
    expect(new Set(names.map((sign) => sign.illustration)).size).toBe(names.length)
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
