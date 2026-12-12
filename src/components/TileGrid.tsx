import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import s from './TileGrid.module.css'

interface Props extends Pick<HTMLAttributes<HTMLElement>, 'role' | 'aria-label' | 'className'> {
  children: ReactNode
  /** Number of columns. Default 1 (full-width rows, as on the atlas page). */
  columns?: number
  /** Row height in design pixels (at 1920 wide). Default 475, the atlas row. */
  rowHeight?: number
  /** Label size: `large` (60 px in Figma, nav tiles) or `small` (40 px, content tiles). */
  labelSize?: 'large' | 'small'
  /** Grid line colour: the green accent, or its darker shade (home page nav tiles). */
  lines?: 'accent' | 'dark'
  /** `nav` for navigation tiles, `div` for anything else. */
  as?: 'nav' | 'div'
}

/** Grid of tiles separated by thin green lines. */
export function TileGrid({
  children,
  columns = 1,
  rowHeight = 475,
  labelSize = 'large',
  lines = 'accent',
  as: Element = 'nav',
  className,
  ...rest
}: Props) {
  // Cells are 1918 / columns design pixels wide.
  const style = {
    '--tile-columns': columns,
    '--tile-aspect': `${1918 / columns} / ${rowHeight}`,
    ...(labelSize === 'small' && { '--tile-label-size': 'var(--text-tile-small)' }),
    ...(lines === 'dark' && { '--color-grid': 'var(--color-accent-dark)' }),
  } as CSSProperties

  return (
    <Element className={`${s.grid} ${className ?? ''}`} style={style} {...rest}>
      {children}
    </Element>
  )
}
