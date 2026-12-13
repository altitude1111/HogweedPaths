import { useLayoutEffect } from 'react'
import { useSearchParams } from 'react-router'
import { usePatchStore } from '../store/patches.ts'

/**
 * `?reset=1` puts the demo data back, then drops itself from the URL. It works in the hash
 * part (/#/map?reset=1) and before it (/HogweedPaths/?reset=1).
 */
export function ResetFromUrl() {
  const [params, setParams] = useSearchParams()

  useLayoutEffect(() => {
    const outer = new URLSearchParams(window.location.search)
    const inHash = params.get('reset') === '1'
    const beforeHash = outer.get('reset') === '1'
    if (!inHash && !beforeHash) return
    usePatchStore.getState().reset()
    if (beforeHash) {
      outer.delete('reset')
      const search = outer.size ? `?${outer}` : ''
      const { pathname, hash } = window.location
      window.history.replaceState(window.history.state, '', `${pathname}${search}${hash}`)
    }
    if (inHash) {
      const next = new URLSearchParams(params)
      next.delete('reset')
      setParams(next, { replace: true })
    }
  }, [params, setParams])

  return null
}
