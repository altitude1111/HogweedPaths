/*
 * Every page of the site: its URL, its header title and its label on nav tiles.
 * Titles and labels marked "guess" are not confirmed by a Figma frame yet; Phase 2 checks them.
 */

export const siteTitle = 'Hogweed Paths'

export const pages = {
  home: { path: '/', title: 'Hogweed Paths', tile: 'Hogweed Paths' }, // title: guess
  atlas: { path: '/atlas', title: 'Hogweed Atlas', tile: 'Hogweed Atlas' },
  mothersTales: {
    path: '/atlas/mothers-tales',
    title: 'Mother’s Tales', // guess
    tile: 'Mother’s Tales',
  },
  leavesStemsFlowers: {
    path: '/atlas/leaves-stems-and-flowers',
    title: 'Leaves, Stems, and Flowers', // guess
    tile: 'Leaves, Stems, and Flowers',
  },
  bookOfCircles: {
    path: '/atlas/book-of-circles',
    title: 'Book of Circles', // guess
    tile: 'Book of Circles',
  },
  map: { path: '/map', title: 'Map of Paths', tile: 'Map of Paths' }, // guess
  artifacts: { path: '/artifacts', title: 'Artifacts', tile: 'Artifacts' }, // guess
  cleaning: { path: '/cleaning', title: 'Cleaning', tile: 'Cleaning' }, // guess
  answers: { path: '/answers', title: 'Answers', tile: 'Answers' }, // guess
  zoneStatus: { path: '/zone-status', title: 'Zone Status', tile: 'Zone Status' }, // guess
} as const satisfies Record<string, PageInfo>

export interface PageInfo {
  path: string
  title: string
  tile: string
}

export type PageId = keyof typeof pages

/** The 6 nav tiles on the home page (order and layout: guess, Phase 2 matches the design). */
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

export const inDevelopmentText = 'Page in development'
