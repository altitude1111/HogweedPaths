import { Link } from 'react-router'
import { Illustration } from '../../components/Illustration.tsx'
import { TileGrid } from '../../components/TileGrid.tsx'
import { artifactCells } from '../../content/home.ts'
import { pages } from '../../content/pages.ts'
import s from './ArtifactsGrid.module.css'

/**
 * 4 × 4 stadiums labelled "A.NO 1" … "A.NO 16". A cell with a pattern shows it, with its number
 * under it, in place of the label (only cell 6 in the design). Every cell opens the artifacts page.
 */
export function ArtifactsGrid() {
  return (
    <TileGrid columns={4} rowHeight={480}>
      {artifactCells.map((cell) => (
        <Link key={cell.label} className={s.cell} to={pages.artifacts.path}>
          {cell.illustration ? (
            <>
              <Illustration name={cell.illustration} className={s.pattern} />
              <span className="visually-hidden">{cell.label}</span>
              <span className={s.number} aria-hidden="true">
                {cell.number}
              </span>
            </>
          ) : (
            <span className={s.label}>
              <span className={s.labelText}>{cell.label}</span>
            </span>
          )}
        </Link>
      ))}
    </TileGrid>
  )
}
