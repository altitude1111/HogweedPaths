/**
 * "Add a patch" mode and the selection it depends on, as a pure state machine so the tests can
 * check it without a browser. The selection lives in the URL, so it changes one render after the
 * click that changes it; only a change seen in the URL counts.
 */

export interface AddMode {
  on: boolean
  /** The selection last seen in the URL. */
  seen: string | null
}

export const addModeAt = (selectedId: string | null): AddMode => ({ on: false, seen: selectedId })

/**
 * The URL's selection is `selectedId`. A newly opened patch (a click, a placed patch, the header's
 * "See the memory" link) ends add mode; the panel closing doesn't, and neither does the render in
 * which "add a patch" was clicked but the URL still names the patch it is closing.
 */
export function syncAddMode(mode: AddMode, selectedId: string | null): AddMode {
  if (selectedId === mode.seen) return mode
  return { on: selectedId ? false : mode.on, seen: selectedId }
}

export const setAddMode = (mode: AddMode, on: boolean): AddMode =>
  mode.on === on ? mode : { ...mode, on }
