import { beforeEach, describe, expect, it } from 'vitest'
import { buildSeedPatches } from '../map/seed.ts'
import { findPatch, SEED_VERSION, usePatchStore } from './patches.ts'
import { mapStorage, STORAGE_KEY } from './storage.ts'

const store = usePatchStore
const seedCount = buildSeedPatches().length

describe('patch store', () => {
  beforeEach(() => store.getState().reset())

  it('adds a patch and returns its id', () => {
    const id = store.getState().addPatch({ x: 500, y: 500, size: '1x', kind: 'yellow' })
    const p = findPatch(store.getState().patches, id)
    expect(store.getState().patches).toHaveLength(seedCount + 1)
    expect(p).toMatchObject({ x: 500, y: 500, kind: 'yellow', source: 'user' })
  })

  it('moves and deletes patches', () => {
    const { movePatch, deletePatch } = store.getState()
    movePatch('P5', 1000, 900)
    expect(findPatch(store.getState().patches, 'P5')).toMatchObject({ x: 1000, y: 900 })
    deletePatch('P5')
    expect(findPatch(store.getState().patches, 'P5')).toBeNull()
  })

  it('edits one patch and leaves the others untouched', () => {
    const before = store.getState().patches
    const p5 = findPatch(before, 'P5')!
    store.getState().updateGeneral('P5', { ...p5.general, status: 'Cleaned' })
    const after = store.getState().patches
    expect(findPatch(after, 'P5')!.general.status).toBe('Cleaned')
    expect(after.filter((p) => p.id !== 'P5')).toEqual(before.filter((p) => p.id !== 'P5'))
    expect(after.find((p) => p.id === 'P1')).toBe(before.find((p) => p.id === 'P1'))
  })

  it('adds memories and messages and remembers the author', () => {
    store.getState().addMemory('P2', { title: 'A', author: 'Nina ', text: 'x' })
    store.getState().addMessage('P2', { author: 'Lida', text: 'y' })
    const p2 = findPatch(store.getState().patches, 'P2')!
    expect(p2.memories.map((m) => m.author)).toEqual(['Nina'])
    expect(p2.messages.map((m) => m.author)).toEqual(['Lida'])
    expect(store.getState().lastAuthor).toBe('Lida')
  })

  it('saves edits to storage under the versioned key', async () => {
    store.getState().addPatch({ x: 300, y: 300, size: '8x', kind: 'antimonea' })
    const saved = await mapStorage!.getItem(STORAGE_KEY)
    expect(saved!.version).toBe(SEED_VERSION)
    expect((saved!.state as { patches: unknown[] }).patches).toHaveLength(seedCount + 1)
  })

  it('reset brings back the seed', () => {
    store.getState().deletePatch('P5')
    store.getState().addPatch({ x: 300, y: 300, size: '1x', kind: 'white' })
    store.getState().reset()
    expect(store.getState().patches).toEqual(buildSeedPatches())
    expect(store.getState().lastAuthor).toBe('')
  })
})
