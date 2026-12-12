import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * Whether the last line of `text` ends at least `gap` px left of `target`'s left edge.
 *
 * Home and Mother's Tales pull their white text up beside the last line of the large green text,
 * as in the design. That only works while the last line is short, and where the green text wraps
 * depends on the page width and the font, so it is measured, not assumed. Checked again whenever
 * either element changes size (window resize, fonts loading).
 */
export function useEndsBefore(
  text: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  gap: number,
): boolean {
  const [endsBefore, setEndsBefore] = useState(true)

  useLayoutEffect(() => {
    const textEl = text.current
    const targetEl = target.current
    if (!textEl || !targetEl) return

    let active = true
    const check = () => {
      if (!active) return
      const range = document.createRange()
      range.selectNodeContents(textEl)
      const lines = range.getClientRects()
      const last = lines[lines.length - 1]
      if (!last) return
      setEndsBefore(last.right + gap <= targetEl.getBoundingClientRect().left)
    }

    check()
    const observer = new ResizeObserver(check)
    observer.observe(textEl)
    observer.observe(targetEl)
    void document.fonts.ready.then(check)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [text, target, gap])

  return endsBefore
}
