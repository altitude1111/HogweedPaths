import { useId, useState } from 'react'
import { Illustration } from '../../components/Illustration.tsx'
import { NavTile } from '../../components/NavTile.tsx'
import { TileGrid } from '../../components/TileGrid.tsx'
import {
  defaultSignGroup,
  signGroups,
  signsInDevelopment,
  type SignGroup,
} from '../../content/home.ts'
import s from './SignsSwitch.module.css'

const groups = Object.keys(signGroups) as SignGroup[]

/**
 * "Hogweed signs" / "Humans signs": two full-width tiles that switch the symbol column below.
 * Tiles and column share one grid, so the green lines match the design.
 */
export function SignsSwitch() {
  const [selected, setSelected] = useState<SignGroup>(defaultSignGroup)
  const panelId = useId()
  const { label, signs } = signGroups[selected]

  return (
    <TileGrid as="div" role="group" aria-label="Signs">
      {groups.map((group) => (
        <NavTile
          key={group}
          label={signGroups[group].label}
          selected={group === selected}
          controls={panelId}
          onSelect={() => setSelected(group)}
        />
      ))}

      <section id={panelId} aria-label={label} className={s.panel}>
        {signs.length > 0 ? (
          <ul className={s.signs}>
            {signs.map((sign, i) => (
              <li key={i} className={s.sign}>
                <Illustration name={sign.illustration} />
                <p className={s.caption}>{sign.caption}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.empty}>
            <span>{signsInDevelopment}</span>
          </p>
        )}
      </section>
    </TileGrid>
  )
}
