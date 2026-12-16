import { type CSSProperties, useId, useState } from 'react'
import { Illustration } from '../../components/Illustration.tsx'
import { TileGrid } from '../../components/TileGrid.tsx'
import { defaultSignGroup, type SignGroup, signGroups } from '../../content/home.ts'
import s from './Signs.module.css'

/**
 * "Hogweed signs" / "Humans signs": two full-width tiles in one grid. Opening one stretches its
 * stadium down into a panel with that group's legend (the two Figma home frames show each one
 * open). One group is open at a time; the open one closes again when its title is clicked.
 */
export function Signs() {
  const [open, setOpen] = useState<string | null>(defaultSignGroup)

  return (
    <TileGrid as="div">
      {signGroups.map((group) => (
        <Group
          key={group.id}
          group={group}
          open={open === group.id}
          onToggle={() => setOpen(open === group.id ? null : group.id)}
        />
      ))}
    </TileGrid>
  )
}

function Group({
  group,
  open,
  onToggle,
}: {
  group: SignGroup
  open: boolean
  onToggle: () => void
}) {
  const id = useId()
  const style = {
    '--height': open ? group.panelHeight : group.closedHeight,
    '--closed-height': group.closedHeight,
    '--title-top': group.titleTop,
  } as CSSProperties

  return (
    <section className={`${s.group} ${open ? s.open : ''}`} style={style} aria-labelledby={id}>
      <h2 className={s.heading}>
        <button
          id={id}
          type="button"
          className={s.toggle}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
        >
          <span className={s.title}>{group.title}</span>
        </button>
      </h2>

      <div id={`${id}-panel`} className={s.panel} hidden={!open}>
        {open &&
          group.sections.map((section) => (
            <section key={section.heading} aria-label={section.heading}>
              <h3 className={s.sectionHeading} style={{ '--top': section.top } as CSSProperties}>
                {section.heading}
              </h3>
              <ul className={s.signs}>
                {section.signs.map((sign) => (
                  <li key={sign.illustration}>
                    <Illustration
                      name={sign.illustration}
                      className={s.drawing}
                      style={{ '--x': sign.x, '--y': sign.y } as CSSProperties}
                    />
                    <p
                      className={s.caption}
                      style={{ '--x': sign.captionX, '--y': sign.captionTop } as CSSProperties}
                    >
                      {sign.caption}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </section>
  )
}
