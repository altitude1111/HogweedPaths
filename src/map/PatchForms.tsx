import {
  useId,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
} from 'react'
import { panelText as t } from '../content/map.ts'
import { usePatchStore } from '../store/patches.ts'
import type { Patch, PatchGeneral } from './types.ts'
import s from './SidePanel.module.css'

/** Esc inside a form cancels the form; preventDefault tells the map page not to close the panel. */
const escCancels = (cancel: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    cancel()
  }
}

function Field({
  label,
  multiline,
  ...input
}: { label: string; multiline?: boolean } & InputHTMLAttributes<HTMLInputElement> &
  TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.fieldLabel}>
        {label}
      </label>
      {multiline ? (
        <textarea id={id} className={s.input} rows={5} {...input} />
      ) : (
        <input id={id} className={s.input} {...input} />
      )}
    </div>
  )
}

function Buttons({
  submit,
  onCancel,
  ready = true,
}: {
  submit: string
  onCancel: () => void
  ready?: boolean
}) {
  return (
    <div className={s.buttons}>
      <button type="submit" className={s.action} disabled={!ready}>
        {submit}
      </button>
      <button type="button" className={s.secondary} onClick={onCancel}>
        {t.cancel}
      </button>
    </div>
  )
}

/** The General fields as inputs (edit mode), plus deleting the patch. */
export function GeneralEditor({
  patch,
  onDone,
  onDelete,
}: {
  patch: Patch
  onDone: () => void
  onDelete: () => void
}) {
  const updateGeneral = usePatchStore((st) => st.updateGeneral)
  const [draft, setDraft] = useState<PatchGeneral>(patch.general)
  const [confirming, setConfirming] = useState(false)

  const save = (e: FormEvent) => {
    e.preventDefault()
    updateGeneral(patch.id, draft)
    onDone()
  }

  return (
    <form className={s.form} onSubmit={save} onKeyDown={escCancels(onDone)}>
      {t.generalRows.map(([key, name], i) => (
        <Field
          key={key}
          label={name}
          value={draft[key]}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          // The form opens because the visitor asked to edit: start typing at once.
          autoFocus={i === 0}
        />
      ))}
      <Buttons submit={t.save} onCancel={onDone} />
      <p className={s.note}>{t.editHint}</p>

      {confirming ? (
        <div className={s.confirm} role="alert">
          <p className={s.text}>{t.deleteConfirm}</p>
          <div className={s.buttons}>
            <button type="button" className={s.danger} onClick={onDelete}>
              {t.deleteYes}
            </button>
            <button type="button" className={s.secondary} onClick={() => setConfirming(false)}>
              {t.deleteNo}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={s.danger} onClick={() => setConfirming(true)}>
          {t.deletePatch}
        </button>
      )}
    </form>
  )
}

/** "Add a memory": title (optional), author, text. */
export function MemoryForm({ patchId, onDone }: { patchId: string; onDone: () => void }) {
  const addMemory = usePatchStore((st) => st.addMemory)
  const lastAuthor = usePatchStore((st) => st.lastAuthor)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState(lastAuthor)
  const [text, setText] = useState('')
  const ready = author.trim() !== '' && text.trim() !== ''

  const post = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    addMemory(patchId, { title, author, text })
    onDone()
  }

  return (
    <form className={s.form} onSubmit={post} onKeyDown={escCancels(onDone)}>
      <Field
        label={t.form.memoryTitle}
        value={title}
        placeholder={t.form.memoryTitlePlaceholder}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />
      <Field
        label={t.form.author}
        value={author}
        required
        autoComplete="name"
        onChange={(e) => setAuthor(e.target.value)}
      />
      <Field
        label={t.form.memoryText}
        value={text}
        required
        multiline
        onChange={(e) => setText(e.target.value)}
      />
      <Buttons submit={t.form.post} onCancel={onDone} ready={ready} />
    </form>
  )
}

/** "Add a message": author, an optional mention, text. */
export function MessageForm({ patchId, onDone }: { patchId: string; onDone: () => void }) {
  const addMessage = usePatchStore((st) => st.addMessage)
  const lastAuthor = usePatchStore((st) => st.lastAuthor)
  const [author, setAuthor] = useState(lastAuthor)
  const [mention, setMention] = useState('')
  const [text, setText] = useState('')
  const ready = author.trim() !== '' && text.trim() !== ''

  const post = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    addMessage(patchId, { author, mention, text })
    onDone()
  }

  return (
    <form className={s.form} onSubmit={post} onKeyDown={escCancels(onDone)}>
      <Field
        label={t.form.author}
        value={author}
        required
        autoComplete="name"
        onChange={(e) => setAuthor(e.target.value)}
        autoFocus={!lastAuthor}
      />
      <Field
        label={t.form.mention}
        value={mention}
        placeholder={t.form.mentionPlaceholder}
        onChange={(e) => setMention(e.target.value)}
      />
      <Field
        label={t.form.messageText}
        value={text}
        required
        multiline
        onChange={(e) => setText(e.target.value)}
        autoFocus={!!lastAuthor}
      />
      <Buttons submit={t.form.post} onCancel={onDone} ready={ready} />
    </form>
  )
}
