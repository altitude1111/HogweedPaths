import { memo } from 'react'
import type { MapGeometry } from './seed.ts'
import s from './MapView.module.css'

/** Horizontal gap, in map units, cut out of the artwork around each label. */
const PAD = 8

/**
 * Place labels from the map page design ("oak trees alley", "spc-a1", "p5"...). Static, not
 * clickable. Each sits on a background-coloured box that breaks the lines under it, as in Figma.
 */
export const MapLabels = memo(function MapLabels({ labels }: { labels: MapGeometry['labels'] }) {
  return (
    <g className={s.labels} aria-hidden="true">
      {labels.map((l, i) => (
        <g key={i}>
          <rect
            x={l.x - l.width / 2 - PAD}
            y={l.y - l.height / 2}
            width={l.width + PAD * 2}
            height={l.height}
          />
          <text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central">
            {l.text}
          </text>
        </g>
      ))}
    </g>
  )
})
