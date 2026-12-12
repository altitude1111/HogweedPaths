import { useCallback, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { Page } from '../components/Page.tsx'
import { mapActions } from '../content/map.ts'
import { pages } from '../content/pages.ts'
import { MapView } from '../map/MapView.tsx'
import { PANEL_WIDTH, SidePanel } from '../map/SidePanel.tsx'
import { findPatch, usePatchStore } from '../store/patches.ts'
import s from './MapPage.module.css'

/** Map of Paths: action bar, the pannable map and the details panel of the selected patch. */
export function MapPage() {
  const patches = usePatchStore((st) => st.patches)
  const [params, setParams] = useSearchParams()
  // The selection lives in the URL (/#/map?patch=P5), so it can be linked to and survives reloads.
  const selected = findPatch(patches, params.get('patch'))

  const select = useCallback(
    (id: string | null) => {
      setParams(id ? { patch: id } : {}, { replace: true })
    },
    [setParams],
  )

  // The map block fills one screen. Opening a patch scrolls the header away, so the whole map
  // and the side panel are in view and the panel's own scrollbar is the only one that matters.
  const stageRef = useRef<HTMLDivElement>(null)
  const selectedId = selected?.id ?? null
  useEffect(() => {
    if (!selectedId) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    stageRef.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  }, [selectedId])

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, select])

  return (
    <Page title={pages.map.title}>
      <div ref={stageRef} className={s.stage}>
        <div className={s.actions}>
          {[mapActions.addPatch, mapActions.search].map((label) => (
            <button
              key={label}
              type="button"
              className={s.action}
              aria-disabled="true"
              title={mapActions.notInPrototype}
            >
              <span className={s.actionText}>{label}</span>
            </button>
          ))}
        </div>
        <MapView
          patches={patches}
          selectedId={selectedId}
          onSelect={select}
          coveredRight={selected ? PANEL_WIDTH : 0}
          className={s.map}
        >
          {selected && <SidePanel patch={selected} onClose={() => select(null)} />}
        </MapView>
      </div>
    </Page>
  )
}
