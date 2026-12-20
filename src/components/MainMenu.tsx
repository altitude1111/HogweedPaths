import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import { menu, menuItems } from '../content/menu.ts'
import { pages, type PageId } from '../content/pages.ts'
import { NavTile } from './NavTile.tsx'
import { TileGrid } from './TileGrid.tsx'
import s from './MainMenu.module.css'

interface Props {
  /** The page the band is on: the menu leaves it out. */
  current: PageId
}

/** The links' stadiums, in design pixels: 6 rows share the 730 px under the band. */
const ITEM_HEIGHT = 730 / 6

/**
 * The "main menu" band under the header (every page but the landing) and the menu it opens
 * (Figma "open menu", 376:40329): the band turns into "close" and the links drop down below it,
 * over the page, as full-width stadiums in one green frame. A disclosure, not a dialog: Esc, a
 * click outside, tabbing out of it and following a link close it; Esc gives focus back to the band.
 */
export function MainMenu({ current }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const bandRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      bandRef.current?.focus()
    }
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className={s.menu}
      onBlur={(e) => {
        // Focus moved somewhere outside (Tab past the last link). A click on nothing focusable
        // has no relatedTarget: the pointerdown handler covers that.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <TileGrid as="div" rowHeight={400}>
        <NavTile
          label={open ? menu.close : menu.title}
          button={{
            ref: bandRef,
            onClick: () => setOpen((o) => !o),
            'aria-expanded': open,
            'aria-controls': id,
            'aria-label': open ? menu.closeLabel : undefined,
          }}
        />
      </TileGrid>

      <nav
        id={id}
        className={s.panel}
        aria-label={menu.title}
        hidden={!open}
        style={
          {
            '--tile-aspect': `1918 / ${ITEM_HEIGHT}`,
            '--tile-label-size': 'var(--text-tile-small)',
          } as CSSProperties
        }
      >
        <ul className={s.list}>
          {menuItems(current).map((item) => (
            <li key={item.id}>
              <NavTile label={item.label} to={pages[item.id].path} onClick={() => setOpen(false)} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
