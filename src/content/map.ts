/*
 * Text on the Map of Paths page. Copied from the Figma "map" frame where it exists.
 * Patch details live in src/data/patches.content.json.
 */

export const mapActions = {
  addPatch: 'Add a patch', // Phase 4
  search: 'Search', // stretch goal
  notInPrototype: 'Not in this prototype yet',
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
}

export const infoBoxText = {
  sector: (name: string) => `Patch ${name}`, // the design calls the sector "Patch M34 – A"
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
