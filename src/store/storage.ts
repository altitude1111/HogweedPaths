import { createJSONStorage, type StateStorage } from 'zustand/middleware'

/**
 * The one place the map data is read from and written to.
 * Today: this browser's localStorage. To share edits later, swap this for a hosted database
 * (e.g. Supabase) behind the same StateStorage interface; the UI doesn't change.
 */
export const STORAGE_KEY = 'hogweed-paths:v1'

const memory = new Map<string, string>()

/** localStorage when it exists (browsers), an in-memory stand-in otherwise (tests, private mode). */
const backend: StateStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return memory.get(key) ?? null
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      memory.set(key, value)
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      memory.delete(key)
    }
  },
}

export const mapStorage = createJSONStorage(() => backend)
