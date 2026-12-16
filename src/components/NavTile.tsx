import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { mapActions } from '../content/map.ts'
import s from './NavTile.module.css'

interface Props {
  /** The label. `\n` breaks the line, as in the design. */
  label: string
  /** Where the tile leads. */
  to?: string
  /** Extra content inside the stadium, above the label (illustrations). */
  children?: ReactNode
}

/**
 * A stadium-shaped tile with a centred display-font label. Sits in a TileGrid cell.
 * Without `to` it is visual only.
 */
export function NavTile({ label, to, children }: Props) {
  const content = (
    <>
      {children}
      <span className={s.label}>
        <span className={s.labelText}>{label}</span>
      </span>
    </>
  )

  if (!to) {
    return (
      <div className={s.tile} aria-disabled="true" title={mapActions.notInPrototype}>
        {content}
      </div>
    )
  }

  return (
    <Link className={`${s.tile} ${s.link}`} to={to}>
      {content}
    </Link>
  )
}
