import { Page } from '../components/Page.tsx'
import { inDevelopmentText } from '../content/pages.ts'
import type { PageId } from '../content/pages.ts'
import s from './InDevelopment.module.css'

/**
 * Template for pages that aren't built yet (cleaning, answers, zone status): header, menu band,
 * "page in development" as plain text, footer (Figma 376:40300 and its two siblings).
 */
export function InDevelopment({ id }: { id: PageId }) {
  return (
    <Page id={id}>
      <InDevelopmentText />
    </Page>
  )
}

/** The "page in development" line, also used inside sections that aren't written yet. */
export function InDevelopmentText() {
  return (
    <p className={s.text}>
      <span className={s.inner}>{inDevelopmentText}</span>
    </p>
  )
}
