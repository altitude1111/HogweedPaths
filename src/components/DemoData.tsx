import { useRef, type ChangeEvent } from 'react'
import { demoDataText as t } from '../content/map.ts'
import { exportData, parseExport } from '../map/edit.ts'
import { usePatchStore } from '../store/patches.ts'
import s from './Footer.module.css'

/**
 * Hidden demo controls in the footer: they show only while the footer is hovered or focused.
 * Export saves the map of this browser as a JSON file; import puts one back; reset restores
 * the seed. The same reset runs from any URL with ?reset=1 (useResetFromUrl).
 */
export function DemoData() {
  const fileRef = useRef<HTMLInputElement>(null)

  const download = () => {
    const now = new Date()
    const json = JSON.stringify(exportData(usePatchStore.getState().patches, now), null, 2)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = t.fileName(now)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url))
  }

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // the same file can be chosen again
    if (!file) return
    try {
      const patches = parseExport(await file.text())
      if (window.confirm(t.importConfirm(patches.length))) {
        usePatchStore.getState().replaceAll(patches)
      }
    } catch (err) {
      window.alert(t.importFailed(err instanceof Error ? err.message : ''))
    }
  }

  const reset = () => {
    if (window.confirm(t.resetConfirm)) usePatchStore.getState().reset()
  }

  return (
    <span className={s.demo}>
      <span>{t.label}:</span>
      <button type="button" onClick={download}>
        {t.export}
      </button>
      <button type="button" onClick={() => fileRef.current?.click()}>
        {t.import}
      </button>
      <button type="button" onClick={reset}>
        {t.reset}
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={load} />
    </span>
  )
}
