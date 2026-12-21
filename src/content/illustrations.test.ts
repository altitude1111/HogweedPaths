import { describe, expect, it } from 'vitest'
import { illustrations } from '../assets/illustrations.ts'
import { artifactSymbol, artifactsPageCount } from './artifacts.ts'
import { gallery, signGroups } from './home.ts'
import { conditionsStrip } from './map.ts'
import { loopIllustration } from './mothersTales.ts'

const used = [
  ...gallery,
  ...signGroups.flatMap((group) =>
    group.sections.flatMap((section) => section.signs.map((sign) => sign.illustration)),
  ),
  ...Array.from({ length: artifactsPageCount }, (_, i) => artifactSymbol(i + 1)),
  loopIllustration,
  ...[...conditionsStrip.humans, ...conditionsStrip.hogweed].map((cell) => cell.sign),
]

describe('illustrations', () => {
  it('exist for every name the content uses (a re-export may rename them)', () => {
    for (const name of used) expect(illustrations, name).toHaveProperty(name)
  })

  it('give artifact cells the 8 symbols in turn, as the Figma cells do', () => {
    expect([1, 4, 8, 9, 12, 24].map(artifactSymbol)).toEqual(
      [1, 4, 8, 1, 4, 8].map((n) => `artifact-symbol-${n}`),
    )
  })

  it('make the gallery from 12 different 613 px symbols', () => {
    expect(new Set(gallery).size).toBe(12)
    for (const name of gallery) expect(illustrations[name]?.width, name).toBe(613)
  })

  it('give both home sign groups their signs, each drawn once', () => {
    expect(signGroups.map((group) => group.id)).toEqual(['humans', 'hogweed'])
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
