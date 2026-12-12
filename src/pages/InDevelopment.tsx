import type { ComponentProps } from 'react'
import { NavTile } from '../components/NavTile.tsx'
import { Page } from '../components/Page.tsx'
import { TileGrid } from '../components/TileGrid.tsx'
import { inDevelopmentText } from '../content/pages.ts'

type Props = Pick<ComponentProps<typeof Page>, 'title' | 'heading' | 'back'>

/**
 * Template for pages that aren't built yet (cleaning, answers, zone status, the atlas chapters,
 * and the map until Phase 3). The Figma frames are 914 px tall: header, one tile row, footer.
 */
export function InDevelopment(props: Props) {
  return (
    <Page {...props}>
      <TileGrid as="div">
        <NavTile label={inDevelopmentText} />
      </TileGrid>
    </Page>
  )
}
