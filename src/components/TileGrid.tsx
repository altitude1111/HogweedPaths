import type { CSSProperties, ReactNode } from 'react'
import s from './TileGrid.module.css'

interface Props {
  children: ReactNode
  /** Number of columns. Default 1 (full-width rows, as on the atlas page). */
  columns?: number
}

/** Grid of nav tiles separated by thin green lines. */
export function TileGrid({ children, columns = 1 }: Props) {
  // A cell keeps the row height of the full-width atlas tiles, whatever the column count.
  const style = {
    '--tile-columns': columns,
    '--tile-aspect': `${1918 / columns} / 475`,
  } as CSSProperties

  return (
    <nav className={s.grid} style={style}>
      {children}
    </nav>
  )
}
