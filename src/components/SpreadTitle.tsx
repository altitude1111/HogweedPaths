import s from './SpreadTitle.module.css'

interface Props {
  text: string
}

/**
 * The huge page title, its letters spread evenly across the full page width.
 * Each letter is its own flex item; a space becomes an empty item, so a word gap is two letter gaps.
 */
export function SpreadTitle({ text }: Props) {
  return (
    <span className={s.title}>
      <span className="visually-hidden">{text}</span>
      {Array.from(text, (char, i) =>
        char === ' ' ? (
          <span key={i} className={s.space} aria-hidden="true" />
        ) : (
          <span key={i} className={s.letter} aria-hidden="true">
            {char}
          </span>
        ),
      )}
    </span>
  )
}
