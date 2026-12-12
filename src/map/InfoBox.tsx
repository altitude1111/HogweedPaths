import { infoBoxText } from '../content/map.ts'
import s from './MapView.module.css'

interface Props {
  zone: string
  sector: string
  step: string
  onZoomIn: () => void
  onZoomOut: () => void
}

/** Bottom-left box: compass, zone, the sector under the map centre and the zoom step. */
export function InfoBox({ zone, sector, step, onZoomIn, onZoomOut }: Props) {
  return (
    <div className={s.infoBox}>
      <div className={s.info}>
        <svg className={s.compass} viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="29" />
          <line x1="30" y1="30" x2="45" y2="15" />
        </svg>
        <p aria-live="polite">
          {zone}
          <br />
          {sector && infoBoxText.sector(sector)}
          <br />
          {infoBoxText.zoom(step)}
        </p>
      </div>
      <div className={s.zoomButtons}>
        <button type="button" onClick={onZoomIn} aria-label={infoBoxText.zoomIn}>
          +
        </button>
        <button type="button" onClick={onZoomOut} aria-label={infoBoxText.zoomOut}>
          −
        </button>
      </div>
    </div>
  )
}
