import { pages } from '../content/pages.ts'
import { InDevelopment } from './InDevelopment.tsx'

/** Shell: Phase 2 adds the intro text, loop illustration and 6 tiles. */
export function MothersTales() {
  return <InDevelopment title={pages.mothersTales.title} />
}
