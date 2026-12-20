/*
 * The "main menu" band under the header and the menu overlay it opens (Figma "open menu",
 * 376:40329). The landing has no band: its six nav tiles do the job.
 */
import type { PageId } from './pages.ts'

export const menu = {
  /** The band's label. */
  title: 'Main menu',
  close: 'Close the menu',
  /** Every page in design order; the overlay leaves out the page it is opened on. */
  items: [
    { id: 'home', label: 'Back home' },
    { id: 'atlas', label: 'Hogweed Atlas' },
    { id: 'map', label: 'Map of Paths' },
    { id: 'artifacts', label: 'Artifacts' },
    { id: 'cleaning', label: 'Cleaning' },
    { id: 'answers', label: 'Answers' },
    { id: 'zoneStatus', label: 'Zone Status' },
  ] satisfies { id: PageId; label: string }[],
}

/** The overlay's links on a page: every page but that one. */
export function menuItems(current: PageId) {
  return menu.items.filter((item) => item.id !== current)
}
