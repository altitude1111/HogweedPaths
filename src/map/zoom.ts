/*
 * Zoom levels of the map, as pure functions of the viewport size.
 * "2X" is the design view: one 1920×960 sector fills a 1920 px wide viewport.
 */

/** Width of one sector at 2X, in map units. */
export const DESIGN_WIDTH = 1920

export interface ZoomStep {
  label: string
  k: number
}

/**
 * 1X = zoomed out as far as the map still fills the viewport (no empty bands, whatever the
 * viewport and map proportions), 2X = design view, 4X and 8X = close-ups.
 * 1X is never closer than 2X, e.g. in a tall, narrow window.
 */
export function zoomSteps(vw: number, vh: number, mapW: number, mapH: number): ZoomStep[] {
  const design = vw / DESIGN_WIDTH
  const fill = Math.max(vw / mapW, vh / mapH)
  return [
    { label: '1X', k: Math.min(fill, design) },
    { label: '2X', k: design },
    { label: '4X', k: design * 2 },
    { label: '8X', k: design * 4 },
  ]
}

/** The step closest to scale k, measured on a log scale. */
export function nearestStep(k: number, steps: ZoomStep[]): ZoomStep {
  let best = steps[0]
  for (const s of steps) {
    if (Math.abs(Math.log(k / s.k)) < Math.abs(Math.log(k / best.k))) best = s
  }
  return best
}

/** The next step in a direction from scale k; stays at the end of the list. */
export function stepFrom(k: number, steps: ZoomStep[], dir: 1 | -1): ZoomStep {
  const eps = 1e-3
  if (dir > 0) return steps.find((s) => s.k > k * (1 + eps)) ?? steps[steps.length - 1]
  return [...steps].reverse().find((s) => s.k < k * (1 - eps)) ?? steps[0]
}

export interface View {
  k: number
  x: number
  y: number
}

/** The transform that puts map point (mx, my) at the centre of a width × height area at scale k. */
export function centreOn(k: number, mx: number, my: number, width: number, height: number): View {
  return { k, x: width / 2 - mx * k, y: height / 2 - my * k }
}

/** Map point shown at screen point (sx, sy). */
export function toMap(view: View, sx: number, sy: number): [number, number] {
  return [(sx - view.x) / view.k, (sy - view.y) / view.k]
}

/** Is the map circle (mx, my, r) fully inside the screen rect 0..width × 0..height? */
export function isInView(
  view: View,
  mx: number,
  my: number,
  r: number,
  width: number,
  height: number,
) {
  const sx = mx * view.k + view.x
  const sy = my * view.k + view.y
  const sr = r * view.k
  return sx - sr >= 0 && sy - sr >= 0 && sx + sr <= width && sy + sr <= height
}

/** The named area (sector) containing a map point, if any. */
export function areaAt<T extends { x: number; y: number; width: number; height: number }>(
  areas: T[],
  mx: number,
  my: number,
): T | undefined {
  return areas.find((a) => mx >= a.x && mx < a.x + a.width && my >= a.y && my < a.y + a.height)
}
