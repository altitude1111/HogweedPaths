import { describe, expect, it } from 'vitest'
import { illustrations } from '../assets/illustrations.ts'
import {
  biology,
  distribution,
  drawings,
  habitats,
  identity,
  impact,
  pathways,
  photoSymbols,
  socialImpact,
  succession,
  taxonomySign,
} from './atlas.ts'

/** Every text of Mother's Tales, in reading order. */
const texts = [
  identity,
  ...distribution.flatMap((p) => [p.heading ?? '', p.text]),
  ...biology,
  ...habitats.flatMap((p) => [p.heading ?? '', p.text]),
  pathways,
  ...impact.flatMap((p) => [p.heading ?? '', p.text]),
  succession,
  ...socialImpact.flatMap((p) => [p.heading ?? '', p.text]),
].filter(Boolean)

describe('atlas content', () => {
  it('has every drawing it names (a re-export may rename them)', () => {
    for (const name of [...Object.values(drawings), ...photoSymbols, taxonomySign]) {
      expect(illustrations, name).toHaveProperty(name)
    }
  })

  it('numbers the parts [1] to [10] once each, in reading order', () => {
    const numbers = texts.join(' ').match(/\[\d+\]/g)
    expect(numbers).toEqual(Array.from({ length: 10 }, (_, i) => `[${i + 1}]`))
    for (const text of texts) {
      for (const [, after] of text.matchAll(/\[\d+\](.)/g)) expect(after).toBe(' ')
    }
  })

  it('keeps none of the words Figma repeats where it splits the text across boxes', () => {
    // e.g. "…in the Caucasus where" / "where it grows…" must read "where" once. Within a
    // sentence only: "…and cold winters. Cold winters are required…" is the text.
    for (const text of texts.flatMap((t) => t.split(/(?<=\.) /))) {
      const words = text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []
      for (let n = 1; n <= 4; n++) {
        for (let i = 0; i + 2 * n <= words.length; i++) {
          const a = words.slice(i, i + n).join(' ')
          const b = words.slice(i + n, i + 2 * n).join(' ')
          expect(a === b, `"${a} ${b}" in "${text.slice(0, 40)}…"`).toBe(false)
        }
      }
    }
  })

  it('has no stray spaces', () => {
    for (const text of texts) {
      expect(text).toBe(text.trim())
      expect(text).not.toMatch(/\s{2}/)
    }
  })
})
