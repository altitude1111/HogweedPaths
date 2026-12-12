import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { atlasTiles, pageFrame } from '../content/pages.ts'

export function Atlas() {
  return (
    <Page {...pageFrame('atlas')}>
      <PageTiles ids={atlasTiles} />
    </Page>
  )
}
