import { useEffect, useState } from 'react'
import { formatClock, parseClock } from './clock.ts'

/**
 * When the site was opened. Module-level, so the clock keeps counting across page changes
 * instead of starting again with every page's header.
 */
const openedAt = Date.now()

const secondsOpen = () => Math.floor((Date.now() - openedAt) / 1000)

interface Props {
  /** What the clock shows when the site opens, as minutes:seconds ("887:56"). */
  start: string
  className?: string
}

/** A running clock: counts up from `start` and changes every second. */
export function VisitClock({ start, className }: Props) {
  const [elapsed, setElapsed] = useState(secondsOpen)

  useEffect(() => {
    let timer: number
    const tick = () => {
      setElapsed(secondsOpen())
      // Wake just after the next whole second, so the steps stay one second apart.
      timer = window.setTimeout(tick, 1000 - ((Date.now() - openedAt) % 1000) + 5)
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [])

  // role="timer": screen readers don't announce every second.
  return (
    <p className={className} role="timer">
      {formatClock(parseClock(start) + elapsed)}
    </p>
  )
}
