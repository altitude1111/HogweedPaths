import { Link } from 'react-router'
import s from './NavTile.module.css'

interface Props {
  label: string
  /** Where the tile leads. Without it the tile is visual only. */
  to?: string
}

/** A stadium-shaped tile with a centred display-font label. Sits in a TileGrid cell. */
export function NavTile({ label, to }: Props) {
  const content = (
    <span className={s.label}>
      <span className={s.labelText}>{label}</span>
    </span>
  )

  if (!to) {
    return (
      <div className={s.tile} aria-disabled="true">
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
