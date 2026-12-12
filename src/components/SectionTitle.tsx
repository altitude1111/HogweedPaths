import type { ReactNode } from 'react'
import { SpreadTitle } from './SpreadTitle.tsx'
import s from './SectionTitle.module.css'

interface Props {
  text: string
  /** Heading level: h2 for a section in the page, `p` for a decorative repeat. */
  as?: 'h2' | 'p'
  /** Wraps the title, e.g. in a link. */
  wrap?: (title: ReactNode) => ReactNode
  className?: string
}

/** A page-title-sized heading inside the page (the home "Artifacts" and closing titles). */
export function SectionTitle({ text, as: Element = 'h2', wrap, className }: Props) {
  const title = <SpreadTitle text={text} />
  return <Element className={`${s.title} ${className ?? ''}`}>{wrap ? wrap(title) : title}</Element>
}
