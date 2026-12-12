import { NavTile } from '../components/NavTile.tsx'
import { Page } from '../components/Page.tsx'
import { TileGrid } from '../components/TileGrid.tsx'
import { inDevelopmentText } from '../content/pages.ts'

interface Props {
  title: string
}

/**
 * Template for pages that aren't built yet (cleaning, answers, zone status, and shells
 * for later phases). The Figma frames are 914 px tall: header, one tile row, footer.
 */
export function InDevelopment({ title }: Props) {
  return (
    <Page title={title}>
      <TileGrid>
        <NavTile label={inDevelopmentText} />
      </TileGrid>
    </Page>
  )
}
