import { Illustration } from '../../components/Illustration.tsx'
import { gallery } from '../../content/home.ts'
import s from './Gallery.module.css'

/**
 * The symbols under the header drift slowly left to right as one endless strip (PLAN-v2.md,
 * section 3, "Landing gallery"). The strip is drawn twice side by side and a CSS animation moves
 * it by one strip's width, so the loop has no seam. It stops for visitors who prefer reduced
 * motion, and while the pointer is over it.
 */
export function Gallery() {
  return (
    <div className={s.gallery} aria-hidden="true">
      <div className={s.track}>
        {[0, 1].map((copy) =>
          gallery.map((name) => (
            <Illustration key={`${copy}-${name}`} name={name} className={s.symbol} />
          )),
        )}
      </div>
    </div>
  )
}
