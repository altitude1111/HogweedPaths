/*
 * Map editing as pure functions: the store (src/store/patches.ts) calls these, and the tests
 * check them without a browser.
 */
import { newPatchText } from '../content/map.ts'
import { mapGeometry, type MapGeometry } from './seed.ts'
import type { Memory, Message, Patch, PatchGeneral, PatchKind, PatchSize } from './types.ts'
import { areaAt } from './zoom.ts'

export const PATCH_SIZES = ['1x', '4x', '8x'] as const satisfies readonly PatchSize[]
export const PATCH_KINDS = ['white', 'yellow', 'antimonea'] as const satisfies readonly PatchKind[]

/**
 * Types the palette offered before 2026-12-20 (mint, lavender; beige is now the pale yellow).
 * An exported file that has them still imports, with the nearest type of today.
 */
const OLD_KINDS: Record<string, PatchKind> = { beige: 'yellow', mint: 'white', lavender: 'white' }

/** Diameter of each size in map units, as the "add a patch" palette and the map draw them. */
export const PATCH_DIAMETER: Record<PatchSize, number> = { '1x': 40, '4x': 80, '8x': 160 }

/** Usable map area. The Figma frame is 1 px wider than its three sectors (PLAN.md section 13). */
const sectors = mapGeometry.sectors
const MAP_W = Math.max(...sectors.map((a) => a.x + a.width))
const MAP_H = Math.max(...sectors.map((a) => a.y + a.height))

/** "P182": one more than the highest P-number in use, so ids never repeat. */
export function nextPatchId(patches: Pick<Patch, 'id'>[]) {
  let max = 0
  for (const p of patches) {
    const n = /^P(\d+)$/.exec(p.id)
    if (n) max = Math.max(max, Number(n[1]))
  }
  return `P${max + 1}`
}

/** Keeps a circle of radius r whole inside the map. Positions snap to whole map units. */
export function clampToMap(x: number, y: number, r: number): [number, number] {
  const clamp = (v: number, max: number) => Math.round(Math.min(Math.max(v, r), max - r))
  return [clamp(x, MAP_W), clamp(y, MAP_H)]
}

/** Zone and sector of a map point; the nearest sector edge if it falls outside all of them. */
export function placeOf(x: number, y: number, areas: MapGeometry['sectors'] = sectors) {
  const a =
    areaAt(areas, x, y) ??
    areaAt(areas, Math.min(Math.max(x, 0), MAP_W - 1), Math.min(Math.max(y, 0), MAP_H - 1))
  return { zone: a?.zone ?? '', sector: a?.sector ?? '' }
}

export interface NewPatch {
  x: number
  y: number
  size: PatchSize
  kind: PatchKind
}

/** A patch placed by a visitor: an active hogweed patch with starter details. */
export function createPatch(input: NewPatch, existing: Patch[], now = new Date()): Patch {
  const d = PATCH_DIAMETER[input.size]
  const [x, y] = clampToMap(input.x, input.y, d / 2)
  return {
    id: nextPatchId(existing),
    x,
    y,
    d,
    size: input.size,
    kind: input.kind,
    status: 'active',
    ...placeOf(x, y),
    createdAt: newPatchText.createdAt(now),
    general: { ...newPatchText.general, cover: newPatchText.cover[input.size] },
    participants: [],
    artifacts: [],
    memories: [],
    messages: [],
    source: 'user',
  }
}

/** Moves a patch, keeping it inside the map and updating its sector. */
export function movePatch(p: Patch, x: number, y: number): Patch {
  const [cx, cy] = clampToMap(x, y, p.d / 2)
  return { ...p, x: cx, y: cy, ...placeOf(cx, cy) }
}

let counter = 0
/** An id for a new memory or message, unique within this browser. */
export function itemId(prefix: string) {
  counter = (counter + 1) % 1296
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36).padStart(2, '0')}`
}

const tidy = (s: string) => s.trim()

export function withGeneral(p: Patch, general: PatchGeneral): Patch {
  return {
    ...p,
    general: {
      species: tidy(general.species),
      estimatedAge: tidy(general.estimatedAge),
      cover: tidy(general.cover),
      contamination: tidy(general.contamination),
      status: tidy(general.status),
    },
  }
}

export function withMemory(p: Patch, m: Omit<Memory, 'id'>, now = new Date()): Patch {
  const memory: Memory = {
    id: itemId('m'),
    title: tidy(m.title) || newPatchText.memoryTitle(now),
    author: tidy(m.author),
    text: tidy(m.text),
  }
  return { ...p, memories: [...p.memories, memory] }
}

export function withMessage(p: Patch, m: Omit<Message, 'id'>): Patch {
  const mention = m.mention ? tidy(m.mention).replace(/^@/, '') : ''
  const message: Message = {
    id: itemId('s'),
    author: tidy(m.author),
    ...(mention ? { mention } : {}),
    text: tidy(m.text),
  }
  return { ...p, messages: [...p.messages, message] }
}

/* ---- Export and import of the map data ---- */

export const EXPORT_FORMAT = 'hogweed-paths/map-data'

export interface MapExport {
  format: typeof EXPORT_FORMAT
  version: 1
  exportedAt: string
  patches: Patch[]
}

export function exportData(patches: Patch[], now = new Date()): MapExport {
  return { format: EXPORT_FORMAT, version: 1, exportedAt: now.toISOString(), patches }
}

const isString = (v: unknown): v is string => typeof v === 'string'
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isList = (v: unknown, item: (x: unknown) => boolean) => Array.isArray(v) && v.every(item)
const hasStrings = (v: unknown, keys: string[]) => isObject(v) && keys.every((k) => isString(v[k]))

function isPatch(v: unknown): v is Patch {
  if (!isObject(v)) return false
  return (
    isString(v.id) &&
    v.id.length > 0 &&
    isNumber(v.x) &&
    isNumber(v.y) &&
    isNumber(v.d) &&
    v.d > 0 &&
    (PATCH_SIZES as readonly unknown[]).includes(v.size) &&
    ((PATCH_KINDS as readonly unknown[]).includes(v.kind) ||
      (isString(v.kind) && v.kind in OLD_KINDS)) &&
    (v.status === 'active' || v.status === 'cleaned') &&
    isString(v.zone) &&
    isString(v.sector) &&
    isString(v.createdAt) &&
    hasStrings(v.general, ['species', 'estimatedAge', 'cover', 'contamination', 'status']) &&
    isList(v.participants, isString) &&
    isList(v.artifacts, (a) => hasStrings(a, ['id', 'type', 'label'])) &&
    isList(v.memories, (m) => hasStrings(m, ['id', 'title', 'author', 'text'])) &&
    isList(v.messages, (m) => hasStrings(m, ['id', 'author', 'text'])) &&
    (v.source === 'seed' || v.source === 'user')
  )
}

/** Reads an exported file. Throws an Error with a readable message if it isn't one. */
export function parseExport(text: string): Patch[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The file is not JSON.')
  }
  if (!isObject(data) || data.format !== EXPORT_FORMAT || !Array.isArray(data.patches)) {
    throw new Error('The file is not a Hogweed Paths map export.')
  }
  const bad = data.patches.findIndex((p) => !isPatch(p))
  if (bad >= 0) throw new Error(`Patch number ${bad + 1} in the file is incomplete.`)
  const patches = (data.patches as Patch[]).map((p) =>
    p.kind in OLD_KINDS ? { ...p, kind: OLD_KINDS[p.kind]! } : p,
  )
  if (new Set(patches.map((p) => p.id)).size !== patches.length) {
    throw new Error('The file has two patches with the same id.')
  }
  return patches
}
