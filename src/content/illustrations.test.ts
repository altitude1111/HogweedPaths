import { describe, expect, it } from 'vitest'
import { illustrations } from '../assets/illustrations.ts'
import { artifactSymbol, artifactsPageCount } from './artifacts.ts'
import { gallery, signGroups } from './home.ts'
import { conditionsStrip } from './map.ts'

const used = [
  ...gallery,
  ...signGroups.flatMap((group) =>
    group.sections.flatMap((section) => section.signs.map((sign) => sign.illustration)),
  ),
  ...Array.from({ length: artifactsPageCount }, (_, i) => artifactSymbol(i + 1)),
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

  it('give each sign in a group its own caption', () => {
    // The design once captioned the observation point "Detour Recommended", like the sign
    // before it; a caption repeated within a group is a copy-paste slip to fix in home.ts.
    for (const group of signGroups) {
      const captions = group.sections.flatMap((sec) => sec.signs.map((sign) => sign.caption))
      const repeated = captions.filter((c, i) => captions.indexOf(c) !== i)
      expect(repeated, group.id).toEqual([])
    }
  })

  it('give each abbreviation one meaning across both sign groups', () => {
    // "Recycling Point (RP)" once collided with "Recovering Patch (RP)". The same sign in both
    // groups (P, Hogweed Patch) is fine; two names for one abbreviation are not.
    const meanings = new Map<string, Set<string>>()
    for (const sign of signGroups.flatMap((g) => g.sections.flatMap((sec) => sec.signs))) {
      const m = /^(.*?)\s*\(([^)]+)\)$/.exec(sign.caption)
      if (!m) continue
      const abbr = m[2].toUpperCase()
      meanings.set(abbr, (meanings.get(abbr) ?? new Set()).add(m[1].toLowerCase()))
    }
    const collisions = [...meanings].filter(([, names]) => names.size > 1)
    expect(collisions.map(([abbr, names]) => `${abbr}: ${[...names].join(', ')}`)).toEqual([])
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
