import { Link } from 'react-router'
import { headerStrip } from '../content/header.ts'
import { SpreadTitle } from './SpreadTitle.tsx'
import { VisitClock } from './VisitClock.tsx'
import s from './PageHeader.module.css'

interface Props {
  title: string
  /** The title links home, except on the home page itself. */
  linkHome?: boolean
}

function ArrowLink({ to, text }: { to: string; text: string }) {
  return (
    <Link className={s.link} to={to}>
      {text} →
    </Link>
  )
}

/** The header of every page: the spread title and the info strip (Figma component 364:26368). */
export function PageHeader({ title, linkHome = true }: Props) {
  const { zone, memory, growth, counter } = headerStrip

  return (
    <header className={s.header}>
      <h1 className={s.heading}>
        {linkHome ? (
          <Link className={s.homeLink} to="/" title="Back to the home page">
            <SpreadTitle text={title} />
          </Link>
        ) : (
          <SpreadTitle text={title} />
        )}
      </h1>

      <div className={s.strip}>
        <section>
          <h2 className={s.label}>{zone.label}</h2>
          <p className={s.zone}>{zone.value}</p>
          <ArrowLink {...zone.link} />
        </section>

        <section>
          <h2 className={s.label}>{memory.label}</h2>
          <p className={s.text}>{memory.text}</p>
          <ArrowLink {...memory.link} />
        </section>

        <section>
          <h2 className={s.label}>{growth.label}</h2>
          <p className={s.growth}>
            <span className={s.value}>{growth.value}</span>
            <br />
            {growth.text}
          </p>
        </section>

        <section className={s.counter}>
          <h2 className={s.label}>{counter.label}</h2>
          <VisitClock className={s.counterValue} start={counter.start} />
        </section>
      </div>
    </header>
  )
}
