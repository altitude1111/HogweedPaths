import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { atlasTiles, pages } from '../content/pages.ts'

export function Atlas() {
  return (
    <Page title={pages.atlas.title}>
      <PageTiles ids={atlasTiles} />
    </Page>
  )
}
