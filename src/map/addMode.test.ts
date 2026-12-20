import { describe, expect, it } from 'vitest'
import { addModeAt, setAddMode, syncAddMode } from './addMode.ts'

describe('"add a patch" mode', () => {
  it('stays on while the open patch closes (the v1 bug: it closed the panel and opened nothing)', () => {
    // P5 is open; "add a patch" turns the mode on and asks the URL to drop the patch.
    let mode = setAddMode(addModeAt('P5'), true)
    // The render before the URL change lands still sees P5: the mode must survive it.
    mode = syncAddMode(mode, 'P5')
    expect(mode.on).toBe(true)
    // Then the URL has no patch: the palette shows.
    mode = syncAddMode(mode, null)
    expect(mode.on).toBe(true)
  })

  it('ends when a patch opens, by a click, a placed patch or the header link', () => {
    const mode = syncAddMode(setAddMode(addModeAt(null), true), 'P12')
    expect(mode).toEqual({ on: false, seen: 'P12' })
  })

  it('changes nothing while the selection stays the same', () => {
    const mode = setAddMode(addModeAt(null), true)
    expect(syncAddMode(mode, null)).toBe(mode)
    expect(setAddMode(mode, true)).toBe(mode)
  })
})
