import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  createPatch,
  movePatch,
  withGeneral,
  withMemory,
  withMessage,
  type NewPatch,
} from '../map/edit.ts'
import { buildSeedPatches, seedVersion } from '../map/seed.ts'
import type { Memory, Message, Patch, PatchGeneral } from '../map/types.ts'
import { mapStorage, STORAGE_KEY } from './storage.ts'

const seedPatches = buildSeedPatches()
/** Changes whenever the Figma export or patches.content.json changes. */
export const SEED_VERSION = seedVersion(seedPatches)

interface PatchState {
  patches: Patch[]
  /** The name last written in a memory or message form, offered again in the next one. */
  lastAuthor: string
  /** Places a new patch and returns its id. */
  addPatch: (input: NewPatch) => string
  movePatch: (id: string, x: number, y: number) => void
  deletePatch: (id: string) => void
  updateGeneral: (id: string, general: PatchGeneral) => void
  addMemory: (id: string, memory: Omit<Memory, 'id'>) => void
  addMessage: (id: string, message: Omit<Message, 'id'>) => void
  /** Swaps in a whole map, e.g. from an imported file. */
  replaceAll: (patches: Patch[]) => void
  /** Puts the seed data back (the hidden "Reset demo data" action). */
  reset: () => void
}

export const usePatchStore = create<PatchState>()(
  persist(
    (set, get) => {
      /** Applies fn to one patch; other patches keep their identity, so they don't re-render. */
      const update = (id: string, fn: (p: Patch) => Patch) =>
        set((s) => ({ patches: s.patches.map((p) => (p.id === id ? fn(p) : p)) }))

      return {
        patches: seedPatches,
        lastAuthor: '',
        addPatch: (input) => {
          const patch = createPatch(input, get().patches)
          set((s) => ({ patches: [...s.patches, patch] }))
          return patch.id
        },
        movePatch: (id, x, y) => update(id, (p) => movePatch(p, x, y)),
        deletePatch: (id) => set((s) => ({ patches: s.patches.filter((p) => p.id !== id) })),
        updateGeneral: (id, general) => update(id, (p) => withGeneral(p, general)),
        addMemory: (id, memory) => {
          update(id, (p) => withMemory(p, memory))
          set({ lastAuthor: memory.author.trim() })
        },
        addMessage: (id, message) => {
          update(id, (p) => withMessage(p, message))
          set({ lastAuthor: message.author.trim() })
        },
        replaceAll: (patches) => set({ patches }),
        reset: () => set({ patches: buildSeedPatches(), lastAuthor: '' }),
      }
    },
    {
      name: STORAGE_KEY,
      storage: mapStorage,
      version: SEED_VERSION,
      partialize: (s) => ({ patches: s.patches, lastAuthor: s.lastAuthor }),
      // Saved data from an older seed is replaced, not merged (fine for a demo, PLAN.md section 10).
      migrate: () => ({ patches: buildSeedPatches(), lastAuthor: '' }),
    },
  ),
)

export function findPatch(patches: Patch[], id: string | null) {
  return id ? (patches.find((p) => p.id === id) ?? null) : null
}
