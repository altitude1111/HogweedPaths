import { Link } from 'react-router'
import { footer } from '../content/footer.ts'
import { DemoData } from './DemoData.tsx'
import s from './Footer.module.css'

export function Footer() {
  return (
    <footer className={s.footer}>
      <Link className={s.home} to="/">
        {footer.copyright}
      </Link>
      <span>{footer.series}</span>
      <DemoData />
      <span className={s.credit}>{footer.credit}</span>
    </footer>
  )
}
