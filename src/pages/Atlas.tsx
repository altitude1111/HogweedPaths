import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Accordion } from '../components/Accordion.tsx'
import { Page } from '../components/Page.tsx'
import { atlasSections } from '../content/pages.ts'
import { InDevelopmentText } from './InDevelopment.tsx'

/** Open when the page loads without a section in the URL (as the Figma atlas frame draws it). */
const defaultSection = atlasSections[0].id

function sectionFromHash(hash: string): string {
  const id = decodeURIComponent(hash.replace(/^#/, ''))
  return atlasSections.some((sec) => sec.id === id) ? id : defaultSection
}

/**
 * The atlas: three sections in one accordion (Figma 124:31067). The URL hash opens a section
 * (/#/atlas#book-of-cycles), which is where the v1 section pages now redirect.
 * The sections' content comes in session V3; until then each shows "page in development".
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

  return (
    <Page id="atlas">
      <Accordion
        open={open}
        onOpenChange={setOpen}
        items={atlasSections.map((sec) => ({
          id: sec.id,
          title: sec.title,
          content: <InDevelopmentText />,
        }))}
      />
    </Page>
  )
}
