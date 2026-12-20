import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { menu, menuItems } from '../content/menu.ts'
import { pages, type PageId } from '../content/pages.ts'
import { NavTile } from './NavTile.tsx'
import { TileGrid } from './TileGrid.tsx'
import s from './MainMenu.module.css'

interface Props {
  /** The page the band is on: the overlay leaves it out. */
  current: PageId
}

/**
 * The "main menu" band under the header (every page but the landing), and the menu overlay it
 * opens (Figma 376:40329). The overlay is a modal <dialog>: focus moves into it and is trapped
 * there, Esc closes it (the browser does that), and so do a click outside it and following a
 * link. Focus then goes back to the band.
 */
export function MainMenu({ current }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const bandRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const id = useId()

  const show = () => {
    dialogRef.current?.showModal()
    setOpen(true)
  }
  const close = () => dialogRef.current?.close()

  return (
    <>
      <TileGrid as="div" rowHeight={400}>
        <NavTile
          label={menu.title}
          button={{
            ref: bandRef,
            onClick: show,
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-controls': id,
          }}
        />
      </TileGrid>

      <dialog
        ref={dialogRef}
        id={id}
        className={s.dialog}
        aria-label={menu.title}
        onClose={() => {
          setOpen(false)
          bandRef.current?.focus()
        }}
        // A click on the backdrop lands on the dialog element itself; its content covers the rest.
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <div className={s.panel}>
          <button type="button" className={s.close} onClick={close}>
            <span className={s.closeText}>{menu.close}</span>
          </button>
          <nav>
            <ul className={s.list}>
              {menuItems(current).map((item) => (
                <li key={item.id}>
                  <Link className={s.item} to={pages[item.id].path} onClick={close}>
                    <span className={s.itemText}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  )
}
