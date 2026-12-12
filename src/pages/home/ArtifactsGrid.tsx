import { Link } from 'react-router'
import { Illustration } from '../../components/Illustration.tsx'
import { TileGrid } from '../../components/TileGrid.tsx'
import { artifactCells } from '../../content/home.ts'
import { pages } from '../../content/pages.ts'
import s from './ArtifactsGrid.module.css'

/** 4 × 4 artifact patterns, each in a stadium over a label strip. Every cell opens the artifacts page. */
export function ArtifactsGrid() {
  return (
    <TileGrid columns={4} labelSize="small">
      {artifactCells.map((cell) => (
        <Link key={cell.label} className={s.cell} to={pages.artifacts.path}>
          <span className={s.stadium}>
            <Illustration name={cell.illustration} />
          </span>
          <span className={s.label}>
            <span className={s.labelText}>{cell.label}</span>
          </span>
        </Link>
      ))}
    </TileGrid>
  )
}
