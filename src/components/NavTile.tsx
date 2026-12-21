import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Link } from 'react-router'
import { mapActions } from '../content/map.ts'
import s from './NavTile.module.css'

interface Props {
  /** The label. `\n` breaks the line, as in the design. */
  label: string
  /** Where the tile leads. */
  to?: string
  /** Called when the link is followed (the menu closes itself). */
  onClick?: () => void
  /** Makes the tile a button instead of a link (the "main menu" band). */
  button?: ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }
  /** Extra content inside the stadium, above the label (illustrations). */
  children?: ReactNode
}

/**
 * A stadium-shaped tile with a centred display-font label. Sits in a TileGrid cell.
 * Without `to` or `button` it is visual only.
 */
export function NavTile({ label, to, onClick, button, children }: Props) {
  const content = (
    <>
      {children}
      <span className={s.label}>
        <span className={s.labelText}>{label}</span>
      </span>
    </>
  )

  if (button) {
    return (
      <button type="button" {...button} className={`${s.tile} ${s.link} ${s.button}`}>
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
    <Link className={`${s.tile} ${s.link}`} to={to} onClick={onClick}>
      {content}
    </Link>
  )
}
