/*
 * Text on the Map of Paths page. Copied from the Figma "map" frame where it exists.
 * Patch details live in src/data/patches.content.json.
 */

export const mapActions = {
  addPatch: 'Add a patch',
  addPatchDisabled: 'Patches are added in the humans view',
  /** The view switch names the view it leads to. */
  toView: { hogweed: 'To hogweed view', humans: 'To humans view' },
  notInPrototype: 'Not in this prototype yet',
}

/**
 * The conditions strip under the map, a set of signs per view: one row of four for humans, two
 * rows for hogweed (Figma map frames, 2026-12-20: 366:30216, 366:30217), in reading order.
 * The design shows the signs without captions; the names (from the home sign legends) are used
 * as accessible labels and as a tooltip. `sign` is the exported illustration's file name.
 */
export const conditionsStrip = {
  label: { humans: 'Conditions for humans', hogweed: 'Conditions for hogweed' },
  humans: [
    { sign: 'strip-day-of-cycle', name: 'Day of Cycle' },
    { sign: 'strip-wind-direction', name: 'Wind Direction' },
    { sign: 'strip-strong-sun', name: 'Strong Sun' },
    { sign: 'strip-pollen-release', name: 'Pollen Release' },
  ],
  hogweed: [
    { sign: 'strip-cycle-timeline', name: 'Cycle Timeline' },
    { sign: 'strip-growth-status', name: 'Growth Status' },
    { sign: 'strip-droughts', name: 'Droughts' },
    { sign: 'strip-carbon-dioxide', name: 'Carbon Dioxide (CO₂)' },
    { sign: 'strip-strong-connection', name: 'Strong Connection' },
    { sign: 'strip-strong-photosynthesis', name: 'Strong Photosynthesis' },
    { sign: 'strip-strong-roots', name: 'Strong Roots' },
    { sign: 'strip-strong-stems-and-leaves', name: 'Strong Stems & Leaves' },
  ],
} as const

/** "21th": the design writes "21th Solar Day", so only 1st, 2nd and 3rd follow English. */
export function ordinal(n: number) {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
}

/** The cycle the design's dates are in ("21th Solar Day of Cycle 13895"). */
const CURRENT_CYCLE = 13895

/** Today's day of the year (1–366) stands in for the Solar Day. */
export function solarDay(date: Date) {
  const start = Date.UTC(date.getFullYear(), 0, 1)
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((today - start) / 86_400_000) + 1
}

/** Starter details of a patch placed on the map; visitors edit them in the panel. */
export const newPatchText = {
  createdAt: (date: Date) => `${ordinal(solarDay(date))} Solar Day of Cycle ${CURRENT_CYCLE}`,
  general: {
    species: 'Heracleum sosnowskyi',
    estimatedAge: 'Not recorded yet',
    contamination: 'Not recorded yet',
    status: 'New, awaiting a first visit',
  },
  cover: {
    '1x': 'Less than 10 meters',
    '4x': 'Less than 100 meters',
    '8x': 'Less than 500 meters',
  },
  /** Title of a memory added without one. */
  memoryTitle: (date: Date) => `The Memory from Solar Day ${solarDay(date)}`,
}

/** The "add a patch" palette (Figma frame "add a patch"). */
export const paletteText = {
  label: 'New patch',
  sizes: 'Size',
  kinds: 'Type',
  size: { '1x': '1x <10m', '4x': '4x <100m', '8x': '8x <500m' },
  /** The design labels only the sign, "Antimonea"; the colours are named for screen readers. */
  kind: { white: 'White', yellow: 'Pale yellow', antimonea: 'Antimonea' },
  hint: 'Click on the map to place the patch. Esc cancels.',
}

export const panelText = {
  heading: (id: string) => `Patch ${id}`,
  close: 'Close',
  createdAt: (date: string) => `Date of the patch creation: ${date}`,
  general: 'General',
  generalRows: [
    ['species', 'Specie'],
    ['estimatedAge', 'Estimated age at first record'],
    ['cover', 'Cover'],
    ['contamination', 'Contamination degree'],
    ['status', 'Status'],
  ] as const,
  participants: 'Participants',
  followedBy: (n: number) =>
    n === 0 ? 'No participants follow this patch yet.' : `Followed by ${n} participants:`,
  /** After the first participant, who made the patch. */
  creator: '(patch creator)',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  editHint: 'Drag the patch on the map to move it.',
  deletePatch: 'Delete this patch',
  deleteConfirm: 'Delete this patch and everything written about it?',
  deleteYes: 'Delete',
  deleteNo: 'Keep it',
  startFollowing: 'Start following',
  artifacts: 'Artifacts',
  noArtifacts: 'No artifacts yet.',
  addArtifact: 'Add an artifact',
  memories: 'Memories',
  noMemories: 'No memories yet.',
  addMemory: 'Add a memory',
  messages: 'Messages',
  noMessages: 'No messages yet.',
  addMessage: 'Add a message',
  by: (author: string) => `By ${author}`,
  from: (author: string) => `From ${author}`,
  form: {
    author: 'Your name',
    memoryTitle: 'Title',
    memoryTitlePlaceholder: 'The Memory from Solar Day …',
    memoryText: 'Memory',
    mention: 'To',
    mentionPlaceholder: 'A name or a sector (optional)',
    messageText: 'Message',
    post: 'Post',
    cancel: 'Cancel',
  },
}

/** Hidden demo controls in the footer of the map page (PLAN.md, Phase 4). */
export const demoDataText = {
  label: 'Demo data',
  export: 'Export',
  import: 'Import',
  reset: 'Reset',
  resetConfirm:
    'Put the map back as it was? Every patch, edit, memory and message added in this browser will be lost.',
  importConfirm: (n: number) =>
    `Replace the map in this browser with the ${n} patches in this file?`,
  importFailed: (reason: string) => `This file can't be imported. ${reason}`,
  fileName: (date: Date) => `hogweed-paths-map-${date.toISOString().slice(0, 10)}.json`,
}

export const infoBoxText = {
  /**
   * "Ruropolis C21, Zone M34" and "M34 – A" become "Ruropolis C21," and "Sector M34, Zone A",
   * as the map frames write it (the header calls M34 a zone: PLAN-v2.md, section 7).
   */
  place: (zone: string, sector: string) => {
    const city = zone.split(',')[0]!
    const [area, letter] = sector.split(' – ')
    return [`${city},`, letter ? `Sector ${area}, Zone ${letter}` : sector].filter(Boolean)
  },
  zoom: (step: string) => `Zoom ${step}`,
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
}

/** Names for generated placeholder participants (the design's four, plus a few more). */
export const placeholderNames = [
  'Tonia',
  'Zoia',
  'Clavdia',
  'Zina',
  'Agafia',
  'Nina',
  'Vera',
  'Fekla',
  'Ulyana',
  'Marfa',
  'Lida',
  'Dusia',
] as const

/**
 * Abbreviations in the map's place labels ("Rf-b3", "spc-a1") that the site shows differently
 * from the design, lower case: "Rp" (Recycling Point) collides with Recovering Patch (RP), so the
 * labels read "Rc" as the legend does (PLAN-v2.md, section 7). Figma stays as it is for v2;
 * delete an entry once the design is fixed.
 */
const labelAbbreviationFixes: Record<string, string> = { rp: 'rc' }

/** A place label as shown: its abbreviation fixed, in the design's letter case. */
export function placeLabel(text: string): string {
  const m = /^([a-z]+)(\s*[-–].*)$/i.exec(text)
  const fix = m && labelAbbreviationFixes[m[1].toLowerCase()]
  if (!m || !fix) return text
  const cased = [...fix].map((c, i) => (m[1][i] === m[1][i]?.toUpperCase() ? c.toUpperCase() : c))
  return cased.join('') + m[2]
}
