/** Clock text "M:SS" (minutes can run past 59, as in "887:56") to a number of seconds. */
export function parseClock(text: string): number {
  const match = /^(\d+):([0-5]\d)$/.exec(text)
  if (!match) throw new Error(`Clock text "${text}" is not minutes:seconds, e.g. 887:56`)
  return Number(match[1]) * 60 + Number(match[2])
}

/** Seconds back to "M:SS". */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
