import { describe, expect, it } from 'vitest'
import { mapParams, otherView, viewFrom } from './view.ts'

describe('map view in the URL', () => {
  it('defaults to the humans view, with no parameter', () => {
    expect(viewFrom(new URLSearchParams(''))).toBe('humans')
    expect(viewFrom(new URLSearchParams('view=something'))).toBe('humans')
    expect(mapParams('humans', null).toString()).toBe('')
  })

  it('round-trips the hogweed view together with the selection', () => {
    const params = mapParams('hogweed', 'P5')
    expect(params.toString()).toBe('patch=P5&view=hogweed')
    const back = new URLSearchParams(params.toString())
    expect(viewFrom(back)).toBe('hogweed')
    expect(back.get('patch')).toBe('P5')
  })

  it('keeps the view when the selection changes, and the selection when the view changes', () => {
    const start = new URLSearchParams('patch=P5&view=hogweed')
    const closed = mapParams(viewFrom(start), null)
    expect(closed.toString()).toBe('view=hogweed')
    const switched = mapParams(otherView(viewFrom(start)), start.get('patch'))
    expect(switched.toString()).toBe('patch=P5')
  })
})
