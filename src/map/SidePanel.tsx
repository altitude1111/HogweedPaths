import { useState, type ReactNode } from 'react'
import { mapActions, panelText as t } from '../content/map.ts'
import { AntimoneaSign } from './AntimoneaSign.tsx'
import { GeneralEditor, MemoryForm, MessageForm } from './PatchForms.tsx'
import { patchColor } from './patchColor.ts'
import type { Patch } from './types.ts'
import s from './SidePanel.module.css'

/** Width of the panel in the design, in px. */
export const PANEL_WIDTH = 401

function Section({
  title,
  action,
  children,
}: {
  title: string
  /** A link on the right of the section label ("Edit"). */
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <h3 className={s.label}>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

/** An action link that does nothing in this prototype ("Start following", "Add an artifact"). */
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

function Action({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={s.action} onClick={onClick}>
      {children}
    </button>
  )
}

interface Props {
  patch: Patch
  onClose: () => void
  /** Edit mode: General fields become inputs and the patch can be dragged on the map. */
  editing: boolean
  onEditingChange: (editing: boolean) => void
  onDelete: () => void
}

/**
 * Details of the selected patch, over the right edge of the map. Scrolls on its own.
 * MapPage keys it by patch id, so each patch opens at the top with no form open.
 */
export function SidePanel({ patch, onClose, editing, onEditingChange, onDelete }: Props) {
  const [form, setForm] = useState<'memory' | 'message' | null>(null)

  return (
    <aside className={s.panel} aria-label={t.heading(patch.id)}>
      <header className={s.header}>
        <svg
          className={s.icon}
          viewBox="0 0 40 40"
          aria-hidden="true"
          style={patchColor(patch.kind)}
        >
          {patch.status === 'active' && patch.kind === 'antimonea' ? (
            <AntimoneaSign x={20} y={20} d={40} />
          ) : patch.status === 'active' ? (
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

      <Section
        title={t.general}
        action={
          !editing && (
            <button type="button" className={s.edit} onClick={() => onEditingChange(true)}>
              {t.edit}
            </button>
          )
        }
      >
        {editing ? (
          <GeneralEditor patch={patch} onDone={() => onEditingChange(false)} onDelete={onDelete} />
        ) : (
          <p className={s.text}>
            {t.generalRows.map(([key, name]) => (
              <span key={key} className={s.row}>
                {name}: {patch.general[key]}
              </span>
            ))}
          </p>
        )}
      </Section>

      <Section title={t.participants}>
        <p className={s.text}>{t.followedBy(patch.participants.length)}</p>
        {patch.participants.length > 0 && (
          <ul className={s.names}>
            {patch.participants.map((name, i) => (
              <li key={name}>
                <span className={s.name}>{name}</span>
                {i === 0 && ` ${t.creator}`}
              </li>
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
        {form === 'memory' ? (
          <MemoryForm patchId={patch.id} onDone={() => setForm(null)} />
        ) : (
          <Action onClick={() => setForm('memory')}>{t.addMemory}</Action>
        )}
      </Section>

      <Section title={t.messages}>
        {patch.messages.length > 0 ? (
          patch.messages.map((m) => (
            <article key={m.id} className={s.item}>
              <h4 className={s.author}>{t.from(m.author)}</h4>
              <p className={`${s.text} ${s.prose}`}>
                {m.mention && <span className={s.mention}>@{m.mention} </span>}
                {m.text}
              </p>
            </article>
          ))
        ) : (
          <p className={s.text}>{t.noMessages}</p>
        )}
        {form === 'message' ? (
          <MessageForm patchId={patch.id} onDone={() => setForm(null)} />
        ) : (
          <Action onClick={() => setForm('message')}>{t.addMessage}</Action>
        )}
      </Section>
    </aside>
  )
}
