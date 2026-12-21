import { type CSSProperties, useState } from 'react'
import { Accordion } from '../../components/Accordion.tsx'
import { Illustration } from '../../components/Illustration.tsx'
import { defaultSignGroup, type SignGroup, signGroups } from '../../content/home.ts'
import s from './Signs.module.css'

/**
 * "Humans signs" / "Hogweed signs": two full-width tiles in one accordion. Opening one stretches
 * its stadium down into a panel with that group's legend (the two Figma home frames show each one
 * open). One group is open at a time; the open one closes again when its title is clicked.
 */
export function Signs() {
  const [open, setOpen] = useState<string | null>(`signs-${defaultSignGroup}`)

  return (
    <Accordion
      open={open}
      onOpenChange={setOpen}
      closedHeight={signGroups[0].closedHeight}
      titleSize="section"
      items={signGroups.map((group) => ({
        id: `signs-${group.id}`,
        title: group.title,
        openHeight: group.panelHeight,
        content: <Legend group={group} />,
      }))}
    />
  )
}

/** The legend of one sign group, placed where the export found each sign in the open panel. */
function Legend({ group }: { group: SignGroup }) {
  return group.sections.map((section) => (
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
  ))
}
