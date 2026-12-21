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
  /**
   * `stretch` (default): all items in one grid, and the open item's stadium stretches down over
   * its content (the landing's signs). `below`: each title is a tile of its own, which keeps its
   * size when open; the content follows below it, outside the grid lines (the atlas).
   */
  layout?: 'stretch' | 'below'
}

/**
 * Full-width stadium tiles, of which one at a time is open; the open one closes again when its
 * title is clicked. Used by the landing's sign legends (`stretch`) and the atlas sections (`below`).
 */
export function Accordion({
  items,
  open,
  onOpenChange,
  closedHeight = 476,
  titleSize = 'tile',
  layout = 'stretch',
}: Props) {
  const titleClass = titleSize === 'section' ? s.sectionTitles : undefined

  if (layout === 'below') {
    return (
      <div className={titleClass} style={{ '--closed-height': closedHeight } as CSSProperties}>
        {items.map((item) => (
          <TileItem
            key={item.id}
            item={item}
            closedHeight={closedHeight}
            open={open === item.id}
            onToggle={() => onOpenChange(open === item.id ? null : item.id)}
          />
        ))}
      </div>
    )
  }

  return (
    <TileGrid as="div" className={titleClass}>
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

interface ItemProps {
  item: AccordionItem
  closedHeight: number
  open: boolean
  onToggle: () => void
}

function Item({ item, closedHeight, open, onToggle }: ItemProps) {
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
        <Toggle id={id} title={item.title} open={open} onToggle={onToggle} />
      </h2>

      <div id={`${id}-panel`} className={fixed ? s.panelFixed : s.panelFlow} hidden={!open}>
        {open && item.content}
      </div>
    </section>
  )
}

/** An item of the `below` layout: its title tile in a grid of its own, the content after it. */
function TileItem({ item, closedHeight, open, onToggle }: ItemProps) {
  const id = useId()
  return (
    <section id={item.id} className={`${s.tileItem} ${open ? s.open : ''}`} aria-labelledby={id}>
      <TileGrid as="div" rowHeight={closedHeight}>
        <h2 className={`${s.heading} ${s.tile}`}>
          <Toggle id={id} title={item.title} open={open} onToggle={onToggle} />
        </h2>
      </TileGrid>

      <div id={`${id}-panel`} hidden={!open}>
        {open && item.content}
      </div>
    </section>
  )
}

function Toggle({
  id,
  title,
  open,
  onToggle,
}: {
  id: string
  title: string
  open: boolean
  onToggle: () => void
}) {
  return (
    <button
      id={id}
      type="button"
      className={s.toggle}
      aria-expanded={open}
      aria-controls={`${id}-panel`}
      onClick={onToggle}
    >
      <span className={s.title}>{title}</span>
    </button>
  )
}
