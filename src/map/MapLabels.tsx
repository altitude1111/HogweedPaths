import { memo } from 'react'
import { placeLabel } from '../content/map.ts'
import type { MapGeometry } from './seed.ts'
import s from './MapView.module.css'

/**
 * Place labels drawn on the map ("oak trees alley", "spc-a2", "Rf–A1"...). Static, not clickable. Abbreviations
 * fixed on the site are applied here (placeLabel).
 * Each sits on its box from Figma, in the map's background colour or, on a forest or water area,
 * in the area's colour, which breaks the lines under it. Kept out
 * of the base layer because an <image> can't use the page fonts.
 */
export const MapLabels = memo(function MapLabels({ labels }: { labels: MapGeometry['labels'] }) {
  return (
    <g className={s.labels} aria-hidden="true">
      {labels.map((l, i) => (
        <g key={i}>
          <rect
            x={l.box.x}
            y={l.box.y}
            width={l.box.width}
            height={l.box.height}
            style={l.fill ? { fill: l.fill } : undefined}
          />
          <text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central">
            {placeLabel(l.text)}
          </text>
        </g>
      ))}
    </g>
  )
})
