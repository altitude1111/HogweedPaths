import { useEffect, useRef, type ReactNode } from 'react'
import { mapActions, panelText as t } from '../content/map.ts'
import type { Patch } from './types.ts'
import s from './SidePanel.module.css'

/** Width of the panel in the design, in px. */
export const PANEL_WIDTH = 401

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.section}>
      <h3 className={s.label}>{title}</h3>
      {children}
    </section>
  )
}

/** A green action link that does nothing yet (Phase 4 or a stretch goal). */
function Pending({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className={s.action}
      aria-disabled="true"
      title={mapActions.notInPrototype}
    >
      {children}
    </button>
  )
}

interface Props {
  patch: Patch
  onClose: () => void
}

/** Details of the selected patch, over the right edge of the map. Scrolls on its own. */
export function SidePanel({ patch, onClose }: Props) {
  const ref = useRef<HTMLElement>(null)

  // Each patch opens at the top of the panel.
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [patch.id])

  return (
    <aside ref={ref} className={s.panel} aria-label={t.heading(patch.id)}>
      <header className={s.header}>
        <svg className={s.icon} viewBox="0 0 40 40" aria-hidden="true">
          {patch.status === 'active' ? (
            <>
              <circle cx="20" cy="20" r="19" className={s.iconRing} />
              <circle cx="20" cy="20" r="4" />
            </>
          ) : (
            <circle cx="20" cy="20" r="8" />
          )}
        </svg>
        <h2 className={s.heading}>{t.heading(patch.id)}</h2>
        <button type="button" className={s.close} onClick={onClose} aria-label={t.close}>
          ×
        </button>
      </header>

      <p className={`${s.label} ${s.date}`}>{t.createdAt(patch.createdAt)}</p>

      <Section title={t.general}>
        <p className={s.text}>
          {t.generalRows.map(([key, name]) => (
            <span key={key} className={s.row}>
              {name}: {patch.general[key]}
            </span>
          ))}
        </p>
      </Section>

      <Section title={t.participants}>
        <p className={s.text}>{t.followedBy(patch.participants.length)}</p>
        {patch.participants.length > 0 && (
          <ul className={s.names}>
            {patch.participants.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
        <Pending>{t.startFollowing}</Pending>
      </Section>

      <Section title={t.artifacts}>
        {patch.artifacts.length > 0 ? (
          <ul className={s.artifacts}>
            {patch.artifacts.map((a) => (
              <li key={a.id}>{a.label}</li>
            ))}
          </ul>
        ) : (
          <p className={s.text}>{t.noArtifacts}</p>
        )}
        <Pending>{t.addArtifact}</Pending>
      </Section>

      <Section title={t.memories}>
        {patch.memories.length > 0 ? (
          patch.memories.map((m) => (
            <article key={m.id} className={s.item}>
              <h4 className={s.memoryTitle}>
                {m.title}
                <br />
                {t.by(m.author)}
              </h4>
              <p className={`${s.text} ${s.prose}`}>{m.text}</p>
            </article>
          ))
        ) : (
          <p className={s.text}>{t.noMemories}</p>
        )}
        <Pending>{t.addMemory}</Pending>
      </Section>

      <Section title={t.messages}>
        {patch.messages.length > 0 ? (
          patch.messages.map((m) => (
            <article key={m.id} className={s.item}>
              <h4 className={s.author}>{t.from(m.author)}</h4>
              <p className={s.text}>
                {m.mention && <span className={s.mention}>@{m.mention} </span>}
                {m.text}
              </p>
            </article>
          ))
        ) : (
          <p className={s.text}>{t.noMessages}</p>
        )}
        <Pending>{t.addMessage}</Pending>
      </Section>
    </aside>
  )
}
