/*
 * Every page of the site: its URL, its header title and its label on nav tiles.
 * Header titles are checked against the Figma frames (Phase 2).
 */

export const siteTitle = 'Hogweed Paths'

/** Pages inside the atlas show the atlas title in their header, as the Mother's Tales frame does. */
const atlasHeading = 'Hogweed Atlas'

export const pages = {
  home: { path: '/', title: 'Hogweed Paths', tile: 'Hogweed Paths' },
  atlas: { path: '/atlas', title: 'Hogweed Atlas', tile: 'Hogweed\nAtlas' },
  mothersTales: {
    path: '/atlas/mothers-tales',
    title: 'Mother’s Tales',
    heading: atlasHeading,
    parent: 'atlas',
    tile: 'Mother’s Tales',
  },
  leavesStemsFlowers: {
    path: '/atlas/leaves-stems-and-flowers',
    title: 'Leaves, Stems, and Flowers',
    heading: atlasHeading,
    parent: 'atlas',
    tile: 'Leaves, Stems, and Flowers',
  },
  bookOfCircles: {
    path: '/atlas/book-of-circles',
    title: 'Book of Circles',
    heading: atlasHeading,
    parent: 'atlas',
    tile: 'Book of Circles',
  },
  // The 6 chapters of Mother's Tales: "in development" pages for now.
  talesDistribution: {
    path: '/atlas/mothers-tales/geographical-distribution',
    title: 'Geographical Distribution',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Geographical\nDistribution',
  },
  talesMorphology: {
    path: '/atlas/mothers-tales/morphology',
    title: 'Morphology',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Morphology',
  },
  talesBiology: {
    path: '/atlas/mothers-tales/biology-and-ecology',
    title: 'Biology and Ecology',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Biology\nand Ecology',
  },
  talesPathways: {
    path: '/atlas/mothers-tales/pathways-for-movement',
    title: 'Pathways for Movement',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Pathways\nfor Movement',
  },
  talesImpacts: {
    path: '/atlas/mothers-tales/impacts',
    title: 'Impacts',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Impacts',
  },
  talesControl: {
    path: '/atlas/mothers-tales/control',
    title: 'Control',
    heading: atlasHeading,
    parent: 'mothersTales',
    tile: 'Control',
  },
  map: { path: '/map', title: 'Map of Paths', tile: 'Map\nof Paths' },
  artifacts: { path: '/artifacts', title: 'Artifacts', tile: 'Artifacts' },
  cleaning: { path: '/cleaning', title: 'Cleaning', tile: 'Cleaning' },
  answers: { path: '/answers', title: 'Answers', tile: 'Answers' },
  zoneStatus: { path: '/zone-status', title: 'Zone Status', tile: 'Zone\nStatus' },
} as const satisfies Record<string, PageInfo>

export interface PageInfo {
  path: string
  /** The page's name: browser tab, and header title unless `heading` is set. */
  title: string
  /** Header title when it differs from the page's name (pages inside the atlas). */
  heading?: string
  /** The header title links here instead of home. */
  parent?: string
  /** Nav tile label. `\n` marks a line break from the design. */
  tile: string
}

export type PageId = keyof typeof pages

/** Header title, browser tab title and back link of a page. */
export function pageFrame(id: PageId) {
  const page: PageInfo = pages[id]
  const parent = page.parent ? pages[page.parent as PageId] : undefined
  return {
    title: page.title,
    heading: page.heading ?? page.title,
    back: parent ? { to: parent.path, title: `Back to ${parent.title}` } : undefined,
  }
}

/** The 6 nav tiles on the home page, 3 per row, in design order. */
export const homeTiles: PageId[] = [
  'atlas',
  'map',
  'artifacts',
  'cleaning',
  'answers',
  'zoneStatus',
]

/** The 3 tiles on the atlas page, in design order. */
export const atlasTiles: PageId[] = ['mothersTales', 'leavesStemsFlowers', 'bookOfCircles']

/** The 6 tiles on the Mother's Tales page, 3 per row, in design order. */
export const talesTiles: PageId[] = [
  'talesDistribution',
  'talesMorphology',
  'talesBiology',
  'talesPathways',
  'talesImpacts',
  'talesControl',
]

export const inDevelopmentText = 'Page in development'
