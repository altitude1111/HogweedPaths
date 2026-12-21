import { ArtifactCell } from '../components/ArtifactCell.tsx'
import { Page } from '../components/Page.tsx'
import { TileGrid } from '../components/TileGrid.tsx'
import { artifactsPageCount } from '../content/artifacts.ts'

/** 6 rows of 4 artifact cells (Figma "artifacts" frame, 376:29328). Visual only: no artifact pages yet. */
export function Artifacts() {
  return (
    <Page id="artifacts">
      <TileGrid as="ul" columns={4} rowHeight={480} aria-label="Artifacts">
        {Array.from({ length: artifactsPageCount }, (_, i) => (
          <ArtifactCell key={i} n={i + 1} />
        ))}
      </TileGrid>
    </Page>
  )
}
