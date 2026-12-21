/*
 * The "main menu" band under the header and the menu it opens (Figma "open menu", 376:40329).
 * The landing has no band: its six nav tiles do the job.
 */
import type { PageId } from './pages.ts'

export const menu = {
  /** The band's label. */
  title: 'Main menu',
  /** The band's label while the menu is open, and its name for screen readers. */
  close: 'Close',
  closeLabel: 'Close the main menu',
  /** Every page in design order; the menu leaves out the page it is opened on. */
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

/** The menu's links on a page: every page but that one. */
export function menuItems(current: PageId) {
  return menu.items.filter((item) => item.id !== current)
}
