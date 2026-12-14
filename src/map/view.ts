/**
 * The two views of the map (PLAN.md, section 14). The view lives in the URL, not in the store:
 * /#/map?view=hogweed, combined with the selection (?patch=P5&view=hogweed). The humans view
 * is the default and has no parameter.
 */

export type MapViewName = 'humans' | 'hogweed'

export const VIEW_PARAM = 'view'
export const PATCH_PARAM = 'patch'

export function viewFrom(params: URLSearchParams): MapViewName {
  return params.get(VIEW_PARAM) === 'hogweed' ? 'hogweed' : 'humans'
}

export function otherView(view: MapViewName): MapViewName {
  return view === 'humans' ? 'hogweed' : 'humans'
}

/** The map's URL parameters for a view and a selection; nothing else is kept. */
export function mapParams(view: MapViewName, patchId: string | null): URLSearchParams {
  const params = new URLSearchParams()
  if (patchId) params.set(PATCH_PARAM, patchId)
  if (view !== 'humans') params.set(VIEW_PARAM, view)
  return params
}
