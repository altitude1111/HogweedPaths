import { Link } from 'react-router'
import { footer } from '../content/footer.ts'
import { DemoData } from './DemoData.tsx'
import { SpreadTitle } from './SpreadTitle.tsx'
import s from './Footer.module.css'

/** The footer of every page: the large site title, then one line of small print (Figma 376:40314). */
export function Footer() {
  return (
    <footer className={s.footer}>
      <p className={s.title}>
        <SpreadTitle text={footer.title} />
      </p>
      <div className={s.line}>
        <Link className={s.home} to="/">
          {footer.copyright}
        </Link>
        <span>{footer.series}</span>
        <DemoData />
        <span className={s.credit}>{footer.credit}</span>
      </div>
    </footer>
  )
}
