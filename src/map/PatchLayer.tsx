import { memo } from 'react'
import { panelText } from '../content/map.ts'
import { patchColor } from './patchColor.ts'
import type { Patch, PatchStatus } from './types.ts'
import s from './MapView.module.css'

/** The look of one patch: a ring with a dot (active) or a solid dot (cleaned). */
export function PatchMark({
  x,
  y,
  d,
  status,
}: {
  x: number
  y: number
  d: number
  status: PatchStatus
}) {
  const r = d / 2
  return status === 'active' ? (
    <>
      {/* Figma draws the 2 px stroke inside the frame. */}
      <circle className={s.ring} cx={x} cy={y} r={r - 1} />
      <circle className={s.dot} cx={x} cy={y} r={d / 10} />
    </>
  ) : (
    <>
      <circle className={s.halo} cx={x} cy={y} r={r + 8} />
      <circle className={s.dot} cx={x} cy={y} r={r} />
    </>
  )
}

interface Props {
  patches: Patch[]
  selectedId: string | null
  /** The patch that can be dragged to a new place (the selected one, in edit mode). */
  movableId?: string | null
}

/** Smallest clickable radius in map units, so 16 px cleaned dots are easy to hit. */
const MIN_HIT_RADIUS = 14

/**
 * The clickable patches, drawn in map coordinates. Clicks are handled by MapView (one listener).
 * Memoised: zooming moves the parent <g>, so this only re-renders when patches or selection change.
 */
export const PatchLayer = memo(function PatchLayer({ patches, selectedId, movableId }: Props) {
  return (
    <g>
      {patches.map((p) => (
        <g
          key={p.id}
          className={`${s.patch} ${p.id === selectedId ? s.selected : ''}`}
          data-patch-id={p.id}
          data-status={p.status}
          data-movable={p.id === movableId || undefined}
          style={patchColor(p.kind)}
          role="button"
          tabIndex={0}
          aria-label={panelText.heading(p.id)}
          aria-pressed={p.id === selectedId}
        >
          <circle className={s.hit} cx={p.x} cy={p.y} r={Math.max(p.d / 2, MIN_HIT_RADIUS)} />
          <PatchMark x={p.x} y={p.y} d={p.d} status={p.status} />
        </g>
      ))}
    </g>
  )
})
