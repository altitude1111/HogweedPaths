import { Illustration } from '../components/Illustration.tsx'
import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { body, chapter, lead, loopIllustration, note } from '../content/mothersTales.ts'
import { pageFrame, talesTiles } from '../content/pages.ts'
import s from './MothersTales.module.css'

/** Layout follows the Figma "mother's tales" frame (132:33650) at 1920 px. */
export function MothersTales() {
  return (
    <Page {...pageFrame('mothersTales')}>
      <section className={s.intro}>
        <p className={s.lead}>{lead}</p>
        <div className={s.body}>
          <div className={s.side}>
            <h2 className={s.chapter}>{chapter}</h2>
            <p className={s.note}>{note}</p>
          </div>
          <p className={s.text}>{body}</p>
        </div>
      </section>

      <div className={s.loops}>
        <Illustration name={loopIllustration} className={s.loopArt} />
      </div>

      <PageTiles ids={talesTiles} columns={3} labelSize="small" />
    </Page>
  )
}
