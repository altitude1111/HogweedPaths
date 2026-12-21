import { artifactLabel, artifactSymbol } from '../content/artifacts.ts'
import { Illustration } from './Illustration.tsx'
import s from './ArtifactCell.module.css'

/**
 * One artifact cell (Figma "artifacts" frames): a stadium with "A.NO n" and its number under it.
 * Not a link. On hover or keyboard focus the label gives way to the cell's symbol (376:20998).
 * Goes in a TileGrid rendered as a list.
 */
export function ArtifactCell({ n }: { n: number }) {
  const label = artifactLabel(n)
  return (
    // Focusable so keyboard users can see the symbol too; it has nothing to activate.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <li className={s.cell} tabIndex={0} aria-label={label}>
      <span className={s.label} aria-hidden="true">
        <span className={s.labelText}>{label}</span>
      </span>
      <Illustration name={artifactSymbol(n)} className={s.symbol} />
      <span className={s.number} aria-hidden="true">
        {n}
      </span>
    </li>
  )
}
