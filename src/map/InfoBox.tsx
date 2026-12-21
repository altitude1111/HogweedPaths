import { infoBoxText } from '../content/map.ts'
import s from './MapView.module.css'

interface Props {
  zone: string
  sector: string
  step: string
  onZoomIn: () => void
  onZoomOut: () => void
}

/**
 * Bottom left of the map (Figma sector component, group "zoom" 294:73020): a box with the
 * compass, the place under the map centre and the zoom step, then two square zoom cells.
 */
export function InfoBox({ zone, sector, step, onZoomIn, onZoomOut }: Props) {
  return (
    <div className={s.infoBox}>
      <div className={s.info}>
        <svg className={s.compass} viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="19" />
          <line x1="21" y1="19" x2="32" y2="8" />
        </svg>
        <p aria-live="polite">
          {infoBoxText.place(zone, sector).map((line) => (
            <span key={line} className={s.infoLine}>
              {line}
            </span>
          ))}
          <span className={s.infoLine}>{infoBoxText.zoom(step)}</span>
        </p>
      </div>
      <button
        type="button"
        className={s.zoomButton}
        onClick={onZoomIn}
        aria-label={infoBoxText.zoomIn}
      >
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 0V40M0 20H40" />
        </svg>
      </button>
      <button
        type="button"
        className={s.zoomButton}
        onClick={onZoomOut}
        aria-label={infoBoxText.zoomOut}
      >
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M0 20H40" />
        </svg>
      </button>
    </div>
  )
}
