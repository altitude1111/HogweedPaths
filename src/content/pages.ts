/*
 * Every page of the site: its URL, its header title and its label on nav tiles.
 * Header titles are checked against the Figma frames.
 */

export const siteTitle = 'Hogweed Paths'

export const pages = {
  home: { path: '/', title: 'Hogweed Paths', tile: 'Hogweed Paths' },
  atlas: { path: '/atlas', title: 'Hogweed Atlas', tile: 'Hogweed\nAtlas' },
  map: { path: '/map', title: 'Map of Paths', tile: 'Map\nof Paths' },
  artifacts: { path: '/artifacts', title: 'Artifacts', tile: 'Artifacts' },
  cleaning: { path: '/cleaning', title: 'Cleaning', tile: 'Cleaning' },
  answers: { path: '/answers', title: 'Answers', tile: 'Answers' },
  zoneStatus: { path: '/zone-status', title: 'Zone Status', tile: 'Zone\nStatus' },
} as const satisfies Record<string, PageInfo>

export interface PageInfo {
  path: string
  /** The page's name: browser tab and header title. */
  title: string
  /** Nav tile label. `\n` marks a line break from the design. */
  tile: string
}

export type PageId = keyof typeof pages

/** The 6 nav tiles on the home page, 3 per row, in design order. */
export const homeTiles: PageId[] = [
  'atlas',
  'map',
  'artifacts',
  'cleaning',
  'answers',
  'zoneStatus',
]

/**
 * The three sections of the atlas page, an accordion. The id is the URL hash that opens the
 * section (/#/atlas#book-of-cycles).
 */
export const atlasSections = [
  { id: 'mothers-tales', title: 'Mother’s Tales' },
  { id: 'leaves-stems-and-flowers', title: 'Leaves, Stems, and Flowers' },
  { id: 'book-of-cycles', title: 'Book of Cycles' }, // "Book of Circles" until v2
] as const

export type AtlasSectionId = (typeof atlasSections)[number]['id']

/**
 * The atlas sections were separate pages in v1. Their old URLs (and those of the six Mother's
 * Tales chapters) open the atlas with that section open. `*` matches any deeper path.
 */
export const atlasRedirects: { from: string; section: AtlasSectionId }[] = [
  { from: '/atlas/mothers-tales/*', section: 'mothers-tales' },
  { from: '/atlas/leaves-stems-and-flowers', section: 'leaves-stems-and-flowers' },
  { from: '/atlas/book-of-circles', section: 'book-of-cycles' },
  { from: '/atlas/book-of-cycles', section: 'book-of-cycles' },
]

export const inDevelopmentText = 'Page in development'
