import { type CSSProperties, type ReactNode, useId } from 'react'
import { TileGrid } from './TileGrid.tsx'
import s from './Accordion.module.css'

export interface AccordionItem {
  id: string
  title: string
  /** What the open item shows. Rendered only while open. */
  content: ReactNode
  /**
   * Height of the open item in design pixels. With it, the content is laid out against the
   * item's top edge (absolute positions, as the landing's sign legends are); without it, the
   * content flows below the title area and the item grows to fit.
   */
  openHeight?: number
}

interface Props {
  items: AccordionItem[]
  /** The open item's id, or null when all are closed. */
  open: string | null
  onOpenChange: (id: string | null) => void
  /** Height of a closed item, in design pixels. The title stays centred in this area when open. */
  closedHeight?: number
  /** Title size: `tile` (60 px in Figma, as the nav tiles) or `section` (80 px, the landing's signs). */
  titleSize?: 'tile' | 'section'
}

/**
 * Full-width stadium tiles in one grid, of which one at a time is open: opening one stretches its
 * stadium down over its content. The open one closes again when its title is clicked.
 * Used by the landing's sign legends and the atlas sections.
 */
export function Accordion({
  items,
  open,
  onOpenChange,
  closedHeight = 476,
  titleSize = 'tile',
}: Props) {
  return (
    <TileGrid as="div" className={titleSize === 'section' ? s.sectionTitles : undefined}>
      {items.map((item) => (
        <Item
          key={item.id}
          item={item}
          closedHeight={closedHeight}
          open={open === item.id}
          onToggle={() => onOpenChange(open === item.id ? null : item.id)}
        />
      ))}
    </TileGrid>
  )
}

function Item({
  item,
  closedHeight,
  open,
  onToggle,
}: {
  item: AccordionItem
  closedHeight: number
  open: boolean
  onToggle: () => void
}) {
  const id = useId()
  const fixed = item.openHeight !== undefined
  // No --height when an open item flows: its height is then its content's.
  const height = open ? item.openHeight : closedHeight
  const style = {
    '--closed-height': closedHeight,
    ...(height !== undefined && { '--height': height }),
  } as CSSProperties

  return (
    <section
      id={item.id}
      className={`${s.item} ${open ? s.open : ''}`}
      style={style}
      aria-labelledby={id}
    >
      <h2 className={s.heading}>
        <button
          id={id}
          type="button"
          className={s.toggle}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
        >
          <span className={s.title}>{item.title}</span>
        </button>
      </h2>

      <div id={`${id}-panel`} className={fixed ? s.panelFixed : s.panelFlow} hidden={!open}>
        {open && item.content}
      </div>
    </section>
  )
}
