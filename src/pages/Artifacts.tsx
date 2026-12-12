import { NavTile } from '../components/NavTile.tsx'
import { Page } from '../components/Page.tsx'
import { TileGrid } from '../components/TileGrid.tsx'
import { artifactLabels } from '../content/artifacts.ts'
import { pageFrame } from '../content/pages.ts'
import s from './Artifacts.module.css'

/** 4 × 4 artifact tiles (Figma "artifacts" frame, 132:34713). Visual only: no artifact pages yet. */
export function Artifacts() {
  return (
    <Page {...pageFrame('artifacts')}>
      <TileGrid as="div" className={s.grid} columns={4} rowHeight={363} labelSize="small">
        {artifactLabels.map((label) => (
          <NavTile key={label} label={label} />
        ))}
      </TileGrid>
    </Page>
  )
}
