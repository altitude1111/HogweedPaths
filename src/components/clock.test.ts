import { describe, expect, it } from 'vitest'
import { formatClock, parseClock } from './clock.ts'

describe('clock text', () => {
  it('reads minutes and seconds', () => {
    expect(parseClock('887:56')).toBe(887 * 60 + 56)
    expect(parseClock('0:05')).toBe(5)
  })

  it('rejects text that is not minutes:seconds', () => {
    expect(() => parseClock('887:60')).toThrow()
    expect(() => parseClock('887')).toThrow()
  })

  it('writes seconds with two digits and rolls over to the next minute', () => {
    expect(formatClock(887 * 60 + 56)).toBe('887:56')
    expect(formatClock(887 * 60 + 59 + 1)).toBe('888:00')
    expect(formatClock(5)).toBe('0:05')
  })

  it('round-trips', () => {
    expect(formatClock(parseClock('1000:09'))).toBe('1000:09')
  })
})
