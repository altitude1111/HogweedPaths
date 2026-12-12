import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { buildSeedPatches, seedVersion } from '../map/seed.ts'
import type { Patch } from '../map/types.ts'
import { mapStorage, STORAGE_KEY } from './storage.ts'

const seedPatches = buildSeedPatches()
/** Changes whenever the Figma export or patches.content.json changes. */
export const SEED_VERSION = seedVersion(seedPatches)

interface PatchState {
  patches: Patch[]
  /** Put the seed data back (the hidden "Reset demo data" action, Phase 4). */
  reset: () => void
}

export const usePatchStore = create<PatchState>()(
  persist(
    (set) => ({
      patches: seedPatches,
      reset: () => set({ patches: buildSeedPatches() }),
    }),
    {
      name: STORAGE_KEY,
      storage: mapStorage,
      version: SEED_VERSION,
      partialize: (s) => ({ patches: s.patches }),
      // Saved data from an older seed is replaced, not merged (fine for a demo, PLAN.md section 10).
      migrate: () => ({ patches: buildSeedPatches() }),
    },
  ),
)

export function findPatch(patches: Patch[], id: string | null) {
  return id ? (patches.find((p) => p.id === id) ?? null) : null
}
