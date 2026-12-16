import type { CSSProperties } from 'react'
import { illustrations } from '../assets/illustrations.ts'
import s from './Illustration.module.css'

interface Props {
  /** File name in src/assets/svg/illustrations, without `.svg`. */
  name: string
  className?: string
  /** Extra custom properties, e.g. a position for the className to use. */
  style?: CSSProperties
}

/** An exported Figma illustration at its design size, scaled with the page (--u). */
export function Illustration({ name, className, style: extra }: Props) {
  const data = illustrations[name]
  if (!data) throw new Error(`Unknown illustration "${name}": rerun npm run figma:export?`)

  const style = { ...extra, '--w': data.width, '--h': data.height } as CSSProperties
  return (
    <span
      className={`${s.illustration} ${className ?? ''}`}
      style={style}
      aria-hidden="true"
      // Our own generated SVG files, not user content.
      dangerouslySetInnerHTML={{ __html: data.markup }}
    />
  )
}
