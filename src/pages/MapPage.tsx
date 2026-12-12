import { pages } from '../content/pages.ts'
import { InDevelopment } from './InDevelopment.tsx'

/** Shell: Phase 3 replaces this with the map view (src/map/). */
export function MapPage() {
  return <InDevelopment title={pages.map.title} />
}
