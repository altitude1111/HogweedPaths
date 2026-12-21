/*
 * Turns on the Constrictor settings in theme.css (html.font-constrictor) once the font has loaded.
 * The file is absent from fresh clones, CI and a deploy without the CONSTRICTOR_WOFF2 secret; the
 * page then keeps Roboto Serif with the settings tuned for it, instead of Roboto Serif upright at
 * Constrictor's sizes and tracking.
 */
export function watchDisplayFont(root: HTMLElement = document.documentElement): Promise<void> {
  if (!('fonts' in document)) return Promise.resolve()
  return document.fonts
    .load('300 1em Constrictor')
    .then((faces) => {
      if (faces.some((face) => face.status === 'loaded')) root.classList.add('font-constrictor')
    })
    .catch(() => {
      // missing or blocked file: stay on the fallback
    })
}
