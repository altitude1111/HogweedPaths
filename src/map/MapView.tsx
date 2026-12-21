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
  type PointerEvent,
  type ReactNode,
} from 'react'
import '../styles/tokens.css'
import { clampToMap, PATCH_DIAMETER } from './edit.ts'
import { InfoBox } from './InfoBox.tsx'
import { MapLabels } from './MapLabels.tsx'
import { patchColor } from './patchColor.ts'
import { PatchLayer, PatchMark } from './PatchLayer.tsx'
import { mapGeometry } from './seed.ts'
import type { Patch, PatchKind, PatchSize } from './types.ts'
import type { MapViewName } from './view.ts'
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

/**
 * Base layers exported from Figma, one per view, each drawn as an <image> (the fastest option
 * in R2). Both are in the page from the start, so switching views never waits for a download.
 */
const BASE_URL: Record<MapViewName, string> = {
  humans: `${import.meta.env.BASE_URL}map/base.svg`,
  hogweed: `${import.meta.env.BASE_URL}map/hogweed.svg`,
}
const VIEWS = Object.keys(BASE_URL) as MapViewName[]
const { width: MAP_W, height: MAP_H } = mapGeometry.map
const FLY_MS = 750
const STEP_MS = 300

interface Props {
  /**
   * Humans or hogweed view: which base layer is shown, whether labels and cleaned patches are,
   * and whether patches can be opened (only in the humans view).
   */
  view?: MapViewName
  patches: Patch[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Screen pixels covered by an overlay on the right edge (the side panel), 0 if none. */
  coveredRight?: number
  /** Overlays drawn over the map, e.g. the side panel. */
  children?: ReactNode
  /** Sizes the viewport: the map fills whatever height the page gives it. */
  className?: string
  /** "Add a patch" mode: a ghost of this patch follows the pointer, and a click places it. */
  placing?: { size: PatchSize; kind: PatchKind } | null
  /** Called with the map point clicked in "add a patch" mode. */
  onPlace?: (x: number, y: number) => void
  /** The patch that can be dragged (the selected one, in edit mode). */
  movableId?: string | null
  /** Called when a drag of the movable patch ends, with its new centre. */
  onMove?: (id: string, x: number, y: number) => void
}

/** Screen pixels a press must travel before it counts as a drag rather than a click. */
const DRAG_DISTANCE = 4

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
  view = 'humans',
  patches,
  selectedId,
  onSelect,
  coveredRight = 0,
  children,
  className,
  placing = null,
  onPlace,
  movableId = null,
  onMove,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const worldRef = useRef<SVGGElement>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [info, setInfo] = useState({ step: '2X', sector: '' })

  // To the plant, cleaned patches are simply gone (PLAN.md, section 14).
  const shown = useMemo(
    () => (view === 'hogweed' ? patches.filter((p) => p.status !== 'cleaned') : patches),
    [patches, view],
  )

  // Latest values for d3 callbacks, which are set up once per size.
  const latest = useRef({ patches, selectedId, coveredRight, placing })
  useLayoutEffect(() => {
    latest.current = { patches, selectedId, coveredRight, placing }
  })

  /** Map point under a pointer position (client coordinates). */
  const mapPoint = useCallback((clientX: number, clientY: number) => {
    const el = svgRef.current!
    const r = el.getBoundingClientRect()
    return toMap(zoomTransform(el), clientX - r.left, clientY - r.top)
  }, [])

  // The ghost patch of "add a patch" mode, moved through its DOM node like the map itself.
  const ghostRef = useRef<SVGGElement>(null)
  const pointer = useRef<[number, number] | null>(null)
  const drawGhost = useCallback(() => {
    const g = ghostRef.current
    const place = latest.current.placing
    if (!g || !place) return
    if (!pointer.current) {
      g.setAttribute('visibility', 'hidden')
      return
    }
    const [mx, my] = mapPoint(...pointer.current)
    const [x, y] = clampToMap(mx, my, PATCH_DIAMETER[place.size] / 2)
    g.setAttribute('transform', `translate(${x},${y})`)
    g.removeAttribute('visibility')
  }, [mapPoint])
  useLayoutEffect(drawGhost, [placing, drawGhost])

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
      // A press on the movable patch drags the patch, not the map. The wheel still zooms.
      .filter(
        (e: MouseEvent) =>
          (!e.ctrlKey || e.type === 'wheel') &&
          !e.button &&
          (e.type === 'wheel' || !(e.target as Element).closest?.('[data-movable]')),
      )
      .on('zoom', (e: { transform: View }) => {
        const t = e.transform
        worldRef.current!.setAttribute('transform', `translate(${t.x},${t.y}) scale(${t.k})`)
        drawGhost()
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
  }, [size, steps, drawGhost])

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

  // Dragging the movable patch. The patch's <g> is moved through the DOM during the drag;
  // the store gets the new position once, when the pointer is let go.
  const drag = useRef<{
    id: string
    el: SVGGElement
    pointerId: number
    start: [number, number] // client px
    from: [number, number] // patch centre, map units
    to: [number, number]
    r: number
    moved: boolean
  } | null>(null)
  const swallowClick = useRef(false)

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    const el = (e.target as Element).closest<SVGGElement>('[data-movable]')
    const id = el?.getAttribute('data-patch-id')
    const p = id ? patches.find((q) => q.id === id) : undefined
    if (!el || !p) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      id: p.id,
      el,
      pointerId: e.pointerId,
      start: [e.clientX, e.clientY],
      from: [p.x, p.y],
      to: [p.x, p.y],
      r: p.d / 2,
      moved: false,
    }
  }

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    pointer.current = [e.clientX, e.clientY]
    drawGhost()
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) < DRAG_DISTANCE)
      return
    d.moved = true
    const [sx, sy] = mapPoint(...d.start)
    const [mx, my] = mapPoint(e.clientX, e.clientY)
    d.to = clampToMap(d.from[0] + mx - sx, d.from[1] + my - sy, d.r)
    d.el.setAttribute('transform', `translate(${d.to[0] - d.from[0]},${d.to[1] - d.from[1]})`)
  }

  const endDrag = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    drag.current = null
    d.el.removeAttribute('transform')
    // The pointer was captured by the <svg>, so the click that follows lands on the <svg> and
    // would close the panel. Swallow it, whether or not the patch moved.
    swallowClick.current = true
    setTimeout(() => (swallowClick.current = false))
    if (d.moved && e.type === 'pointerup') onMove?.(d.id, d.to[0], d.to[1])
  }

  const onPointerLeave = () => {
    pointer.current = null
    drawGhost()
  }

  const onClick = (e: MouseEvent) => {
    if (swallowClick.current) {
      swallowClick.current = false
      return
    }
    if (placing) {
      onPlace?.(...mapPoint(e.clientX, e.clientY))
      return
    }
    onSelect(patchIdOf(e.target))
  }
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
      <svg
        ref={svgRef}
        className={placing ? `${s.svg} ${s.placing}` : s.svg}
        data-view={view}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={onPointerLeave}
      >
        <g ref={worldRef}>
          {VIEWS.map((v) => (
            <image
              key={v}
              href={BASE_URL[v]}
              width={MAP_W}
              height={MAP_H}
              visibility={v === view ? undefined : 'hidden'}
            />
          ))}
          {view === 'humans' && <MapLabels labels={mapGeometry.labels} />}
          <PatchLayer
            patches={shown}
            selectedId={selectedId}
            movableId={movableId}
            interactive={view === 'humans'}
          />
          {placing && (
            <g
              ref={ghostRef}
              className={s.ghost}
              style={patchColor(placing.kind)}
              visibility="hidden"
              aria-hidden="true"
            >
              <PatchMark
                x={0}
                y={0}
                d={PATCH_DIAMETER[placing.size]}
                status="active"
                kind={placing.kind}
              />
            </g>
          )}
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
