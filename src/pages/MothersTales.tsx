import { useRef } from 'react'
import { Illustration } from '../components/Illustration.tsx'
import { Page } from '../components/Page.tsx'
import { PageTiles } from '../components/PageTiles.tsx'
import { useEndsBefore } from '../components/useEndsBefore.ts'
import { body, chapter, lead, loopIllustration, note } from '../content/mothersTales.ts'
import { pageFrame, talesTiles } from '../content/pages.ts'
import s from './MothersTales.module.css'

/** Layout follows the Figma "mother's tales" frame (132:33650) at 1920 px. */
export function MothersTales() {
  const leadRef = useRef<HTMLParagraphElement>(null)
  const textRef = useRef<HTMLParagraphElement>(null)
  // The body column moves up beside the last green line only when that line leaves room.
  const beside = useEndsBefore(leadRef, textRef, 24)

  return (
    <Page {...pageFrame('mothersTales')}>
      <section className={s.intro}>
        <p ref={leadRef} className={s.lead}>
          {lead}
        </p>
        <div className={`${s.body} ${beside ? s.beside : ''}`}>
          <div className={s.side}>
            <h2 className={s.chapter}>{chapter}</h2>
            <p className={s.note}>{note}</p>
          </div>
          <p ref={textRef} className={s.text}>
            {body}
          </p>
        </div>
      </section>

      <div className={s.loops}>
        <Illustration name={loopIllustration} className={s.loopArt} />
      </div>

      <PageTiles ids={talesTiles} columns={3} labelSize="small" />
    </Page>
  )
}
