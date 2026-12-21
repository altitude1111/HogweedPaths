import { useRef } from 'react'
import { ArtifactCell } from '../components/ArtifactCell.tsx'
import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { TileGrid } from '../components/TileGrid.tsx'
import { useEndsBefore } from '../components/useEndsBefore.ts'
import { homeArtifactCount, lead, story, storyNote } from '../content/home.ts'
import { homeTiles } from '../content/pages.ts'
import { Gallery } from './home/Gallery.tsx'
import { Signs } from './home/Signs.tsx'
import s from './Home.module.css'

/** Layout follows the Figma "home" frames (364:12562 and 364:16492) at 1920 px. */
export function Home() {
  const leadRef = useRef<HTMLParagraphElement>(null)
  const columnsRef = useRef<HTMLParagraphElement>(null)
  // The white columns move up beside the last green line only when that line leaves room.
  const beside = useEndsBefore(leadRef, columnsRef, 24)

  return (
    <Page id="home">
      <Gallery />

      <section className={s.intro}>
        <p ref={leadRef} className={s.lead}>
          {lead}
        </p>
        <div className={`${s.story} ${beside ? s.beside : ''}`}>
          <aside className={s.note}>
            <svg className={s.noteSign} viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="19" />
              <circle cx="20" cy="20" r="4" />
            </svg>
            <p className={s.noteTitle}>{storyNote.title}</p>
            <p>{storyNote.text}</p>
          </aside>
          <p ref={columnsRef} className={s.columns}>
            {story}
          </p>
        </div>
      </section>

      <PageTiles ids={homeTiles} columns={3} />

      <Signs />

      <TileGrid as="ul" columns={4} rowHeight={480} aria-label="Artifacts">
        {Array.from({ length: homeArtifactCount }, (_, i) => (
          <ArtifactCell key={i} n={i + 1} />
        ))}
      </TileGrid>
    </Page>
  )
}
