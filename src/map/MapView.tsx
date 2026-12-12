import { select } from 'd3-selection'
import 'd3-transition'
import { zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from 'd3-zoom'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import '../styles/tokens.css'
import { InfoBox } from './InfoBox.tsx'
import { MapLabels } from './MapLabels.tsx'
import { PatchLayer } from './PatchLayer.tsx'
import { mapGeometry } from './seed.ts'
import type { Patch } from './types.ts'
import {
  areaAt,
  centreOn,
  isInView,
  nearestStep,
  stepFrom,
  toMap,
  zoomSteps,
  type View,
} from './zoom.ts'
import s from './MapView.module.css'

/** Base layer exported from Figma (R1). Drawn as an <image>: the fastest option in R2. */
const BASE_URL = `${import.meta.env.BASE_URL}map/base.svg`
const { width: MAP_W, height: MAP_H } = mapGeometry.map
const FLY_MS = 750
const STEP_MS = 300

interface Props {
  patches: Patch[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Screen pixels covered by an overlay on the right edge (the side panel), 0 if none. */
  coveredRight?: number
  /** Overlays drawn over the map, e.g. the side panel. */
  children?: ReactNode
  /** Sizes the viewport: the map fills whatever height the page gives it. */
  className?: string
}

const asTransform = (v: View) => zoomIdentity.translate(v.x, v.y).scale(v.k)

/** zoom.transform skips the pan limits (only gestures apply them), so views set in code are clamped here. */
function clamped(z: ZoomBehavior<SVGSVGElement, unknown>, v: View, w: number, h: number) {
  return z.constrain()(
    asTransform(v),
    [
      [0, 0],
      [w, h],
    ],
    z.translateExtent(),
  )
}

/**
 * The pannable, zoomable Map of Paths. d3-zoom owns the transform and writes it straight to the
 * <g> through a ref, so React never re-renders during a drag or zoom (R2).
 */
export function MapView({
  patches,
  selectedId,
  onSelect,
  coveredRight = 0,
  children,
  className,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const worldRef = useRef<SVGGElement>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [info, setInfo] = useState({ step: '2X', sector: '' })

  // Latest values for d3 callbacks, which are set up once per size.
  const latest = useRef({ patches, selectedId, coveredRight })
  useLayoutEffect(() => {
    latest.current = { patches, selectedId, coveredRight }
  })

  useLayoutEffect(() => {
    const el = svgRef.current!
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const steps = useMemo(() => (size ? zoomSteps(size.w, size.h, MAP_W, MAP_H) : null), [size])

  // Set up d3-zoom, and redo its limits whenever the viewport size changes.
  const prevSize = useRef<{ w: number; h: number } | null>(null)
  useEffect(() => {
    if (!size || !steps) return
    const el = svgRef.current!
    const sel = select(el)
    const design = steps[1].k
    const z = zoomRef.current ?? zoom<SVGSVGElement, unknown>().clickDistance(4)
    z.extent([
      [0, 0],
      [size.w, size.h],
    ])
      .scaleExtent([steps[0].k, steps[steps.length - 1].k])
      .on('zoom', (e: { transform: View }) => {
        const t = e.transform
        worldRef.current!.setAttribute('transform', `translate(${t.x},${t.y}) scale(${t.k})`)
        const visibleW = size.w - latest.current.coveredRight
        const [cx, cy] = toMap(t, visibleW / 2, size.h / 2)
        const step = nearestStep(t.k, steps).label
        const sector = areaAt(mapGeometry.sectors, cx, cy)?.sector ?? ''
        setInfo((prev) => (prev.step === step && prev.sector === sector ? prev : { step, sector }))
      })

    if (!zoomRef.current) {
      // First run: start in the design view (sector A at 2X), or on the patch in the URL.
      zoomRef.current = z
      sel.call(z)
      const { patches: all, selectedId: id, coveredRight: covered } = latest.current
      const p = id ? all.find((q) => q.id === id) : undefined
      setExtent(z, covered / design)
      const designView = { k: design, x: 0, y: 0 }
      const visible = !p || isInView(designView, p.x, p.y, p.d / 2, size.w - covered, size.h)
      const view = visible ? designView : centreOn(design, p.x, p.y, size.w - covered, size.h)
      sel.call(z.transform, clamped(z, view, size.w, size.h))
    } else if (prevSize.current) {
      // Resize: keep the same map point in the middle and the same zoom step.
      const old = zoomTransform(el)
      const ratio = size.w / prevSize.current.w
      const [cx, cy] = toMap(old, prevSize.current.w / 2, prevSize.current.h / 2)
      setExtent(z, latest.current.coveredRight / design)
      sel.call(
        z.transform,
        clamped(z, centreOn(old.k * ratio, cx, cy, size.w, size.h), size.w, size.h),
      )
    }
    prevSize.current = size
  }, [size, steps])

  // While the panel is open, the map may pan a little further right, out from under it.
  useEffect(() => {
    if (zoomRef.current && steps) setExtent(zoomRef.current, coveredRight / steps[1].k)
  }, [coveredRight, steps])

  // A newly selected patch that is off screen (or under the panel) glides into view.
  // Only a change of selection moves the map, not a resize or a panel change.
  const shownId = useRef<string | null>(null)
  useEffect(() => {
    const z = zoomRef.current
    if (!z || !size || !steps || selectedId === shownId.current) return
    shownId.current = selectedId
    const p = selectedId ? patches.find((q) => q.id === selectedId) : undefined
    if (!p) return
    const el = svgRef.current!
    const t = zoomTransform(el)
    const visibleW = size.w - coveredRight
    if (isInView(t, p.x, p.y, p.d / 2, visibleW, size.h)) return
    const view = centreOn(Math.max(t.k, steps[1].k), p.x, p.y, visibleW, size.h)
    select(el)
      .transition()
      .duration(FLY_MS)
      .call(z.transform, clamped(z, view, size.w, size.h))
  }, [selectedId, patches, size, steps, coveredRight])

  const zoomBy = useCallback(
    (dir: 1 | -1) => {
      const z = zoomRef.current
      if (!z || !size || !steps) return
      const el = svgRef.current!
      const next = stepFrom(zoomTransform(el).k, steps, dir)
      const centre: [number, number] = [(size.w - coveredRight) / 2, size.h / 2]
      select(el).transition().duration(STEP_MS).call(z.scaleTo, next.k, centre)
    },
    [size, steps, coveredRight],
  )

  const patchIdOf = (target: EventTarget) =>
    (target as Element).closest('[data-patch-id]')?.getAttribute('data-patch-id') ?? null

  const onClick = (e: MouseEvent) => onSelect(patchIdOf(e.target))
  const onKeyDown = (e: KeyboardEvent) => {
    const id = patchIdOf(e.target)
    if (id && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      onSelect(id)
    }
  }

  return (
    <div className={className ? `${s.viewport} ${className}` : s.viewport}>
      {/* Keyboard users reach each patch with Tab; the map itself pans with the mouse. */}
      <svg ref={svgRef} className={s.svg} onClick={onClick} onKeyDown={onKeyDown}>
        <g ref={worldRef}>
          <image href={BASE_URL} width={MAP_W} height={MAP_H} />
          <MapLabels labels={mapGeometry.labels} />
          <PatchLayer patches={patches} selectedId={selectedId} />
        </g>
      </svg>
      <InfoBox
        zone={mapGeometry.sectors[0]?.zone ?? ''}
        sector={info.sector}
        step={info.step}
        onZoomIn={() => zoomBy(1)}
        onZoomOut={() => zoomBy(-1)}
      />
      {children}
    </div>
  )
}

/** Pan limits: the whole map, plus extra room on the right (in map units) for the panel. */
function setExtent(z: ZoomBehavior<SVGSVGElement, unknown>, extraRight: number) {
  z.translateExtent([
    [0, 0],
    [MAP_W + extraRight, MAP_H],
  ])
}
