import geometry from '../data/patches.geometry.json'
import contentFile from '../data/patches.content.json'
import { ordinal, placeholderNames } from '../content/map.ts'
import type { Patch, PatchContent, PatchKind, PatchSize, PatchStatus } from './types.ts'

/** A patch as exported from Figma (src/data/patches.geometry.json). */
export interface PatchGeometry {
  id: string
  x: number
  y: number
  d: number
  size: string
  status: string
  kind: string
  zone: string
  sector: string
}

export interface MapGeometry {
  map: { width: number; height: number }
  sectors: { sector: string; zone: string; x: number; y: number; width: number; height: number }[]
  patches: PatchGeometry[]
  labels: {
    text: string
    x: number
    y: number
    width: number
    height: number
    box: { x: number; y: number; width: number; height: number }
    /** The box's colour, for a label on a forest or water area (else the map background). */
    fill?: string
    patchId?: string
  }[]
}

export const mapGeometry: MapGeometry = geometry

/** Small deterministic PRNG (mulberry32), so placeholders stay the same across reloads. */
function random(seedText: string) {
  let a = 0
  for (const ch of seedText) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const coverRange: Record<PatchSize, [number, number]> = {
  '1x': [2, 8],
  '4x': [12, 90],
  '8x': [110, 480],
}

/** Generated text for a patch nobody has written content for yet. */
export function placeholderContent(g: PatchGeometry): Required<Omit<PatchContent, 'label'>> {
  const rnd = random(g.id)
  const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const [lo, hi] = coverRange[g.size as PatchSize] ?? coverRange['1x']
  const cover = Math.round(lo + rnd() * (hi - lo))
  const cleaned = g.status === 'cleaned'
  const people = [...placeholderNames]
  for (let i = people.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[people[i], people[j]] = [people[j], people[i]]
  }
  people.length = Math.floor(rnd() * 4)
  return {
    createdAt: `${ordinal(1 + Math.floor(rnd() * 30))} Solar Day of Cycle ${13880 + Math.floor(rnd() * 16)}`,
    general: {
      species: pick(['Heracleum sosnowskyi', 'Heracleum sosnowskyi', 'Heracleum mantegazzianum']),
      estimatedAge: `${(1 + Math.floor(rnd() * 8)) / 2} years`,
      cover: `${cover} – ${cover + Math.max(1, Math.round(cover / 15))} meters`,
      contamination: pick(['low', 'moderated', 'high']),
      status: cleaned
        ? 'Cleaned, needs a follow-up'
        : pick(['Awaiting revisit', 'Under observation', 'Spreading', 'Scheduled for cleaning']),
    },
    participants: people,
    // Placeholders have no artifacts, memories or messages: the panel says so.
    artifacts: [],
    memories: [],
    messages: [],
  }
}

/** Geometry from Figma + hand-written content (or placeholders) = the seed patches. */
export function buildSeedPatches(
  geo: PatchGeometry[] = mapGeometry.patches,
  content: Record<string, PatchContent> = contentFile as unknown as Record<string, PatchContent>,
): Patch[] {
  return geo.map((g) => {
    const written = content[g.id] ?? {}
    return {
      id: g.id,
      x: g.x,
      y: g.y,
      d: g.d,
      size: g.size as PatchSize,
      kind: g.kind as PatchKind,
      status: g.status as PatchStatus,
      zone: g.zone,
      sector: g.sector,
      ...placeholderContent(g),
      ...written,
      source: 'seed',
    }
  })
}

/** A number that changes whenever the seed changes, so stored browser data is replaced. */
export function seedVersion(patches: Patch[]) {
  let h = 5381
  for (const ch of JSON.stringify(patches)) h = (Math.imul(h, 33) ^ ch.charCodeAt(0)) | 0
  return h >>> 0
}
