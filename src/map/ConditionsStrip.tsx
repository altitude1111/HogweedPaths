import { Illustration } from '../components/Illustration.tsx'
import { conditionsStrip } from '../content/map.ts'
import type { MapViewName } from './view.ts'
import s from './ConditionsStrip.module.css'

/**
 * The strip under the map: rows of four square cells, each with one sign of the conditions the
 * view is about (day, wind, sun, pollen for humans; eight signs of growth and strength for hogweed).
 */
export function ConditionsStrip({ view }: { view: MapViewName }) {
  return (
    <ul className={s.strip} aria-label={conditionsStrip.label[view]}>
      {conditionsStrip[view].map((cell) => (
        <li key={cell.sign} className={s.cell} role="img" aria-label={cell.name} title={cell.name}>
          <Illustration name={cell.sign} />
        </li>
      ))}
    </ul>
  )
}
