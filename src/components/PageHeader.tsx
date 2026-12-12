import { Link } from 'react-router'
import { headerStrip } from '../content/header.ts'
import { SpreadTitle } from './SpreadTitle.tsx'
import { VisitClock } from './VisitClock.tsx'
import s from './PageHeader.module.css'

export interface BackLink {
  to: string
  title: string
}

const homeLink: BackLink = { to: '/', title: 'Back to the home page' }

interface Props {
  title: string
  /** Where the title leads: home by default, `null` for no link (the home page itself). */
  back?: BackLink | null
}

function ArrowLink({ to, text }: { to: string; text: string }) {
  return (
    <Link className={s.link} to={to}>
      {text} →
    </Link>
  )
}

export function PageHeader({ title, back = homeLink }: Props) {
  const { zone, memory, growth, counter } = headerStrip

  return (
    <header className={s.header}>
      <h1 className={s.heading}>
        {back ? (
          <Link className={s.homeLink} to={back.to} title={back.title}>
            <SpreadTitle text={title} />
          </Link>
        ) : (
          <SpreadTitle text={title} />
        )}
      </h1>

      <div className={s.strip}>
        <section>
          <h2 className={s.label}>{zone.label}</h2>
          <p className={s.value}>{zone.value}</p>
          <ArrowLink {...zone.link} />
        </section>

        <section>
          <h2 className={s.label}>{memory.label}</h2>
          <p className={s.text}>{memory.text}</p>
          <ArrowLink {...memory.link} />
        </section>

        <section>
          <h2 className={s.label}>{growth.label}</h2>
          <p className={s.value}>{growth.value}</p>
          <p className={`${s.text} ${s.narrow}`}>{growth.text}</p>
        </section>

        <section className={s.counter}>
          <VisitClock className={s.counterValue} start={counter.start} />
          <p className={s.counterText}>{counter.text}</p>
        </section>
      </div>
    </header>
  )
}
