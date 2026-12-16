import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { mapActions } from '../content/map.ts'
import s from './NavTile.module.css'

interface Props {
  /** The label. `\n` breaks the line, as in the design. */
  label: string
  /** Where the tile leads. */
  to?: string
  /** Makes the tile a toggle button instead of a link (used by tile switches). */
  onSelect?: () => void
  /** For a toggle button: whether it is the selected one. */
  selected?: boolean
  /** For a toggle button: the id of the element it changes. */
  controls?: string
  /** Extra content inside the stadium, above the label (illustrations). */
  children?: ReactNode
}

/**
 * A stadium-shaped tile with a centred display-font label. Sits in a TileGrid cell.
 * Without `to` or `onSelect` it is visual only.
 */
export function NavTile({ label, to, onSelect, selected = false, controls, children }: Props) {
  const content = (
    <>
      {children}
      <span className={s.label}>
        <span className={s.labelText}>{label}</span>
      </span>
    </>
  )

  if (onSelect) {
    return (
      <button
        type="button"
        aria-pressed={selected}
        aria-controls={controls}
        className={`${s.tile} ${s.link} ${selected ? s.selected : ''}`}
        onClick={onSelect}
      >
        {content}
      </button>
    )
  }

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
