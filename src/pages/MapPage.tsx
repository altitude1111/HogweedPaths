import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Page } from '../components/Page.tsx'
import { mapActions } from '../content/map.ts'
import { pages } from '../content/pages.ts'
import { AddPatchPalette, PALETTE_WIDTH, type PaletteChoice } from '../map/AddPatchPalette.tsx'
import { MapView } from '../map/MapView.tsx'
import { PANEL_WIDTH, SidePanel } from '../map/SidePanel.tsx'
import { findPatch, usePatchStore } from '../store/patches.ts'
import s from './MapPage.module.css'

/** Map of Paths: action bar, the pannable map and the details panel of the selected patch. */
export function MapPage() {
  const patches = usePatchStore((st) => st.patches)
  const addPatch = usePatchStore((st) => st.addPatch)
  const movePatch = usePatchStore((st) => st.movePatch)
  const deletePatch = usePatchStore((st) => st.deletePatch)
  const [params, setParams] = useSearchParams()
  // The selection lives in the URL (/#/map?patch=P5), so it can be linked to and survives reloads.
  const selected = findPatch(patches, params.get('patch'))
  const selectedId = selected?.id ?? null

  // "Add a patch" mode. Any selection (a click, or the header link) ends it.
  const [addMode, setAddMode] = useState(false)
  const [choice, setChoice] = useState<PaletteChoice>({ size: '1x', kind: 'white' })
  if (addMode && selected) setAddMode(false)
  const adding = addMode && !selected

  // Edit mode belongs to one opening of one patch: it ends when the panel closes or changes.
  const [editingId, setEditingId] = useState<string | null>(null)
  if (editingId !== null && editingId !== selectedId) setEditingId(null)
  const editing = selectedId !== null && editingId === selectedId

  const select = useCallback(
    (id: string | null) => {
      if (id) setAddMode(false)
      setParams(id ? { patch: id } : {}, { replace: true })
    },
    [setParams],
  )

  const toggleAddMode = () => {
    if (adding) {
      setAddMode(false)
      return
    }
    select(null)
    setAddMode(true)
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
      if (adding) setAddMode(false)
      else select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, adding, select])

  return (
    <Page title={pages.map.title}>
      <div ref={stageRef} className={s.stage}>
        <div className={s.actions}>
          <button type="button" className={s.action} aria-pressed={adding} onClick={toggleAddMode}>
            <span className={s.actionText}>{mapActions.addPatch}</span>
          </button>
          <button
            type="button"
            className={s.action}
            aria-disabled="true"
            title={mapActions.notInPrototype}
          >
            <span className={s.actionText}>{mapActions.search}</span>
          </button>
        </div>
        <MapView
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
    </Page>
  )
}
