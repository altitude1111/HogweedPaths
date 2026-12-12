import { Link } from 'react-router'
import { Illustration } from '../components/Illustration.tsx'
import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { SectionTitle } from '../components/SectionTitle.tsx'
import { artifactsTitle, closingTitle, lead, motifs, story, storyNote } from '../content/home.ts'
import { homeTiles, pages } from '../content/pages.ts'
import { ArtifactsGrid } from './home/ArtifactsGrid.tsx'
import { SignsSwitch } from './home/SignsSwitch.tsx'
import s from './Home.module.css'

/** Layout follows the Figma "home" frame (214:14255) at 1920 px. */
export function Home() {
  return (
    <Page title={pages.home.title} isHome>
      <div className={s.motifs}>
        {motifs.map((name) => (
          <Illustration key={name} name={name} />
        ))}
      </div>

      <section className={s.intro}>
        <p className={s.lead}>{lead}</p>
        <div className={s.story}>
          <aside className={s.note}>
            <p className={s.noteTitle}>{storyNote.title}</p>
            <p>{storyNote.text}</p>
          </aside>
          <p className={s.columns}>{story}</p>
        </div>
      </section>

      <PageTiles ids={homeTiles} columns={3} lines="dark" />

      <SignsSwitch />

      <SectionTitle
        className={s.artifactsTitle}
        text={artifactsTitle}
        wrap={(title) => (
          <Link className={s.titleLink} to={pages.artifacts.path}>
            {title}
          </Link>
        )}
      />
      <ArtifactsGrid />

      <SectionTitle className={s.closingTitle} as="p" text={closingTitle} />
    </Page>
  )
}
