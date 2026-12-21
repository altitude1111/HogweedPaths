import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Page } from '../components/Page.tsx'
import { mapActions } from '../content/map.ts'
import { AddPatchPalette, PALETTE_WIDTH, type PaletteChoice } from '../map/AddPatchPalette.tsx'
import { addModeAt, setAddMode, syncAddMode } from '../map/addMode.ts'
import { ConditionsStrip } from '../map/ConditionsStrip.tsx'
import { MapView } from '../map/MapView.tsx'
import { PANEL_WIDTH, SidePanel } from '../map/SidePanel.tsx'
import { mapParams, otherView, viewFrom } from '../map/view.ts'
import { findPatch, usePatchStore } from '../store/patches.ts'
import s from './MapPage.module.css'

/**
 * Map of Paths: action bar, the pannable map with the details panel of the selected patch, and
 * the conditions strip. The map has two views, humans and hogweed (PLAN.md, section 14). The
 * hogweed view only shows: no patch details, no "add a patch" (PLAN-v2.md, section 3).
 */
export function MapPage() {
  const patches = usePatchStore((st) => st.patches)
  const addPatch = usePatchStore((st) => st.addPatch)
  const movePatch = usePatchStore((st) => st.movePatch)
  const deletePatch = usePatchStore((st) => st.deletePatch)
  const [params, setParams] = useSearchParams()
  // The selection and the view live in the URL (/#/map?patch=P5&view=hogweed), so they can be
  // linked to and survive reloads.
  const view = viewFrom(params)
  const hogweed = view === 'hogweed'
  // A patch in the URL of the hogweed view is ignored.
  const selected = hogweed ? null : findPatch(patches, params.get('patch'))
  const selectedId = selected?.id ?? null

  // "Add a patch" mode. A newly opened patch (a click, or the header link) ends it.
  const [addModeState, setAddModeState] = useState(() => addModeAt(selectedId))
  const addMode = syncAddMode(addModeState, selectedId)
  if (addMode !== addModeState) setAddModeState(addMode)
  const [choice, setChoice] = useState<PaletteChoice>({ size: '1x', kind: 'white' })
  const adding = addMode.on && !selected && !hogweed
  const leaveAddMode = useCallback(() => setAddModeState((m) => setAddMode(m, false)), [])

  // Edit mode belongs to one opening of one patch: it ends when the panel closes or changes.
  const [editingId, setEditingId] = useState<string | null>(null)
  if (editingId !== null && editingId !== selectedId) setEditingId(null)
  const editing = selectedId !== null && editingId === selectedId

  const select = useCallback(
    (id: string | null) => setParams((prev) => mapParams(viewFrom(prev), id), { replace: true }),
    [setParams],
  )

  // Switching views keeps the zoom and position. It closes the panel and leaves add-patch mode,
  // and switching back doesn't reopen them.
  const switchView = () => {
    leaveAddMode()
    setParams((prev) => mapParams(otherView(viewFrom(prev)), null), { replace: true })
  }

  // With a patch open, "add a patch" closes the panel and opens the palette in one click.
  const toggleAddMode = () => {
    if (hogweed) return
    setAddModeState((m) => setAddMode(m, !adding))
    if (!adding && selectedId) select(null)
  }

  const place = (x: number, y: number) => select(addPatch({ x, y, ...choice }))

  const remove = () => {
    if (!selectedId) return
    select(null)
    deletePatch(selectedId)
  }

  // The map block fills one screen. Opening a patch scrolls the header away, so the whole map
  // and the side panel are in view and the panel's own scrollbar is the only one that matters.
  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!selectedId && !adding) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    stageRef.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  }, [selectedId, adding])

  // Esc leaves "add a patch" mode or closes the panel. Forms in the panel take Esc themselves
  // (they cancel and call preventDefault).
  useEffect(() => {
    if (!selected && !adding) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (adding) leaveAddMode()
      else select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, adding, select, leaveAddMode])

  return (
    <Page id="map">
      <div ref={stageRef} className={s.stage}>
        <div className={s.actions}>
          <button
            type="button"
            className={s.action}
            aria-pressed={adding}
            aria-disabled={hogweed || undefined}
            title={hogweed ? mapActions.addPatchDisabled : undefined}
            onClick={toggleAddMode}
          >
            <span className={s.actionText}>{mapActions.addPatch}</span>
          </button>
          <button type="button" className={s.action} onClick={switchView}>
            <span className={s.actionText}>{mapActions.toView[otherView(view)]}</span>
          </button>
        </div>
        <MapView
          view={view}
          patches={patches}
          selectedId={selectedId}
          onSelect={select}
          coveredRight={selected ? PANEL_WIDTH : adding ? PALETTE_WIDTH : 0}
          className={s.map}
          placing={adding ? choice : null}
          onPlace={place}
          movableId={editing ? selectedId : null}
          onMove={movePatch}
        >
          {selected && (
            <SidePanel
              key={selected.id}
              patch={selected}
              onClose={() => select(null)}
              editing={editing}
              onEditingChange={(on) => setEditingId(on ? selected.id : null)}
              onDelete={remove}
            />
          )}
          {adding && <AddPatchPalette value={choice} onChange={setChoice} />}
        </MapView>
      </div>
      <ConditionsStrip view={view} />
    </Page>
  )
}
