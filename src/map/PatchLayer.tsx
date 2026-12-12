import { memo, type CSSProperties } from 'react'
import { panelText } from '../content/map.ts'
import type { Patch } from './types.ts'
import s from './MapView.module.css'

interface Props {
  patches: Patch[]
  selectedId: string | null
}

/** Smallest clickable radius in map units, so 16 px cleaned dots are easy to hit. */
const MIN_HIT_RADIUS = 14

/**
 * The clickable patches, drawn in map coordinates. Clicks are handled by MapView (one listener).
 * Memoised: zooming moves the parent <g>, so this only re-renders when patches or selection change.
 */
export const PatchLayer = memo(function PatchLayer({ patches, selectedId }: Props) {
  return (
    <g>
      {patches.map((p) => {
        const r = p.d / 2
        return (
          <g
            key={p.id}
            className={`${s.patch} ${p.id === selectedId ? s.selected : ''}`}
            data-patch-id={p.id}
            data-status={p.status}
            style={{ '--patch-color': `var(--figma-color-patch-${p.kind})` } as CSSProperties}
            role="button"
            tabIndex={0}
            aria-label={panelText.heading(p.id)}
            aria-pressed={p.id === selectedId}
          >
            <circle className={s.hit} cx={p.x} cy={p.y} r={Math.max(r, MIN_HIT_RADIUS)} />
            {p.status === 'active' ? (
              <>
                {/* Figma draws the 2 px stroke inside the frame. */}
                <circle className={s.ring} cx={p.x} cy={p.y} r={r - 1} />
                <circle className={s.dot} cx={p.x} cy={p.y} r={p.d / 10} />
              </>
            ) : (
              <>
                <circle className={s.halo} cx={p.x} cy={p.y} r={r + 8} />
                <circle className={s.dot} cx={p.x} cy={p.y} r={r} />
              </>
            )}
          </g>
        )
      })}
    </g>
  )
})
