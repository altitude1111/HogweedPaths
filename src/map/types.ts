/** Data model of the Map of Paths (PLAN.md, section 7). */

export type PatchSize = '1x' | '4x' | '8x' // <10 m², <100 m², <500 m²
/** Patch type (Figma "add a patch" palette, 366:31571): two colours and the Antimonea sign. */
export type PatchKind = 'white' | 'yellow' | 'antimonea'
export type PatchStatus = 'active' | 'cleaned' // ring with a dot vs solid dot

export interface PatchGeneral {
  species: string
  estimatedAge: string
  cover: string
  contamination: string
  status: string
}

export interface Artifact {
  id: string
  type: 'image' | 'recording'
  label: string
}

export interface Memory {
  id: string
  title: string
  author: string
  text: string
}

export interface Message {
  id: string
  author: string
  mention?: string
  text: string
}

export interface Patch {
  id: string
  /** Centre in map coordinates (0..5760, 0..2880: 3 × 3 sectors). */
  x: number
  y: number
  /** Diameter in map units, as drawn in Figma. */
  d: number
  size: PatchSize
  kind: PatchKind
  status: PatchStatus
  label?: string
  zone: string
  sector: string
  createdAt: string
  general: PatchGeneral
  participants: string[]
  artifacts: Artifact[]
  memories: Memory[]
  messages: Message[]
  source: 'seed' | 'user'
}

/** Hand-written part of a seed patch, from src/data/patches.content.json. */
export type PatchContent = Partial<
  Pick<
    Patch,
    'label' | 'createdAt' | 'general' | 'participants' | 'artifacts' | 'memories' | 'messages'
  >
>
