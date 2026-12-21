import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Accordion } from '../components/Accordion.tsx'
import { Illustration } from '../components/Illustration.tsx'
import { Page } from '../components/Page.tsx'
import { drawings } from '../content/atlas.ts'
import { atlasSections } from '../content/pages.ts'
import { MothersTales } from './atlas/MothersTales.tsx'
import { InDevelopmentText } from './InDevelopment.tsx'
import s from './Atlas.module.css'

/** Open when the page loads without a section in the URL (as the Figma atlas frame draws it). */
const defaultSection = atlasSections[0].id

function sectionFromHash(hash: string): string {
  const id = decodeURIComponent(hash.replace(/^#/, ''))
  return atlasSections.some((sec) => sec.id === id) ? id : defaultSection
}

/**
 * The atlas (Figma 124:31067): a band of hogweed drawings above the menu band, then three
 * sections in one accordion. Mother's Tales holds the text; the other two are still in
 * development. The URL hash opens a section (/#/atlas#book-of-cycles), which is where the v1
 * section pages now redirect.
 */
export function Atlas() {
  const { hash } = useLocation()
  const [open, setOpen] = useState<string | null>(() => sectionFromHash(hash))

  // A link to another section while the page is open (e.g. an old URL typed in) opens it too.
  const [seenHash, setSeenHash] = useState(hash)
  if (hash !== seenHash) {
    setSeenHash(hash)
    setOpen(sectionFromHash(hash))
  }

  // A section named in the URL is scrolled into view (after App's scroll to the top).
  useEffect(() => {
    if (hash) document.getElementById(sectionFromHash(hash))?.scrollIntoView({ block: 'start' })
  }, [hash])

  const band = (
    <div className={s.band}>
      <Illustration name={drawings.band} className={s.bandDrawing} />
    </div>
  )

  return (
    <Page id="atlas" beforeMenu={band}>
      <div className={s.sections}>
        <Accordion
          layout="below"
          closedHeight={408}
          open={open}
          onOpenChange={setOpen}
          items={atlasSections.map((sec) => ({
            id: sec.id,
            title: sec.title,
            content: sec.id === 'mothers-tales' ? <MothersTales /> : <InDevelopmentText />,
          }))}
        />
      </div>
    </Page>
  )
}
