import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { homeTiles, pages } from '../content/pages.ts'

/** Shell: Phase 2 adds the circle motifs, intro text, symbol column and bottom pattern. */
export function Home() {
  return (
    <Page title={pages.home.title} isHome>
      <PageTiles ids={homeTiles} columns={2} />
    </Page>
  )
}
