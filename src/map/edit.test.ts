import { describe, expect, it } from 'vitest'
import {
  clampToMap,
  createPatch,
  exportData,
  movePatch,
  nextPatchId,
  parseExport,
  placeOf,
  withGeneral,
  withMemory,
  withMessage,
} from './edit.ts'
import { buildSeedPatches } from './seed.ts'

const seed = buildSeedPatches()
const day = new Date(2026, 11, 12) // 12 December: day 346

describe('nextPatchId', () => {
  it('follows the highest P-number', () => {
    expect(nextPatchId([{ id: 'P3' }, { id: 'P12' }, { id: 'P7' }])).toBe('P13')
  })
  it('ignores ids that are not P-numbers', () => {
    expect(nextPatchId([{ id: 'oak' }, { id: 'P2x' }])).toBe('P1')
  })
  it('never reuses the id of a deleted patch in the middle', () => {
    const ids = seed.filter((p) => p.id !== 'P5')
    expect(nextPatchId(ids)).toBe(nextPatchId(seed))
  })
})

describe('createPatch', () => {
  const p = createPatch({ x: 2000.4, y: 100, size: '4x', kind: 'antimonea' }, seed, day)

  it('is an active user patch of the chosen size and type', () => {
    expect(p).toMatchObject({
      size: '4x',
      d: 80,
      kind: 'antimonea',
      status: 'active',
      source: 'user',
    })
    expect(p.id).toBe(nextPatchId(seed))
  })
  it('knows its sector and date', () => {
    expect(p.sector).toBe('M34 – B')
    expect(p.zone).toBe('Ruropolis C21, Zone M34')
    expect(p.createdAt).toBe('346th Solar Day of Cycle 13895')
  })
  it('starts with no people or notes, and a cover that matches its size', () => {
    expect(p.participants).toEqual([])
    expect(p.memories).toEqual([])
    expect(p.general.cover).toBe('Less than 100 meters')
  })
  it('stays inside the map', () => {
    const edge = createPatch({ x: 5759, y: -30, size: '8x', kind: 'white' }, seed, day)
    expect([edge.x, edge.y]).toEqual([5760 - 80, 80])
  })
})

describe('placing and moving', () => {
  it('rounds and clamps positions', () => {
    expect(clampToMap(10.6, 500.2, 20)).toEqual([20, 500])
  })
  it('finds the sector of a point, also just off the map', () => {
    expect(placeOf(100, 1000).sector).toBe('M34 – D')
    expect(placeOf(5800, 10).sector).toBe('M34 – C')
  })
  it('updates the sector when a patch moves', () => {
    const moved = movePatch(seed[0], 4000, 1500)
    expect(moved).toMatchObject({ x: 4000, y: 1500, sector: 'M34 – F' })
    expect(moved.memories).toBe(seed[0].memories)
  })
})

describe('editing details', () => {
  const p5 = seed.find((p) => p.id === 'P5')!

  it('trims edited fields', () => {
    const edited = withGeneral(p5, { ...p5.general, species: '  Heracleum  ' })
    expect(edited.general.species).toBe('Heracleum')
    expect(edited.general.cover).toBe(p5.general.cover)
  })
  it('adds a memory at the end, with a default title', () => {
    const edited = withMemory(p5, { title: ' ', author: 'Vera ', text: 'It was here.' }, day)
    expect(edited.memories).toHaveLength(p5.memories.length + 1)
    expect(edited.memories.at(-1)).toMatchObject({
      title: 'The Memory from Solar Day 346',
      author: 'Vera',
      text: 'It was here.',
    })
  })
  it('adds a message, with or without a mention', () => {
    const a = withMessage(p5, { author: 'Zina', text: 'On my way.', mention: '@Tonia' })
    const b = withMessage(a, { author: 'Zina', text: 'Back again.', mention: '' })
    expect(b.messages.at(-2)!.mention).toBe('Tonia')
    expect(b.messages.at(-1)!).not.toHaveProperty('mention')
    expect(b.messages.at(-1)!.id).not.toBe(b.messages.at(-2)!.id)
  })
})

describe('export and import', () => {
  it('reads back what it wrote', () => {
    const text = JSON.stringify(exportData(seed))
    expect(parseExport(text)).toEqual(seed)
  })
  it('refuses other files with a readable reason', () => {
    expect(() => parseExport('not json')).toThrow('not JSON')
    expect(() => parseExport('{"patches": []}')).toThrow('not a Hogweed Paths map export')
    const broken = exportData(seed)
    broken.patches = [{ ...seed[0], x: 'left' as unknown as number }]
    expect(() => parseExport(JSON.stringify(broken))).toThrow('Patch number 1')
    const twice = exportData([seed[0], seed[0]])
    expect(() => parseExport(JSON.stringify(twice))).toThrow('same id')
  })
  it("imports files with the palette's old types as today's nearest", () => {
    const old = (kind: string) => ({ ...seed[0], kind }) as unknown as (typeof seed)[number]
    const file = exportData([
      old('beige'),
      { ...old('mint'), id: 'X1' },
      { ...old('lavender'), id: 'X2' },
    ])
    expect(parseExport(JSON.stringify(file)).map((p) => p.kind)).toEqual([
      'yellow',
      'white',
      'white',
    ])
    expect(() => parseExport(JSON.stringify(exportData([old('pink')])))).toThrow('Patch number 1')
  })
})
