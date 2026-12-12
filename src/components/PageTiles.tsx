import { pages, type PageId } from '../content/pages.ts'
import { NavTile } from './NavTile.tsx'
import { TileGrid } from './TileGrid.tsx'

interface Props {
  ids: PageId[]
  columns?: number
}

/** A TileGrid of nav tiles, one per page, labelled and linked from the page list. */
export function PageTiles({ ids, columns }: Props) {
  return (
    <TileGrid columns={columns}>
      {ids.map((id) => (
        <NavTile key={id} label={pages[id].tile} to={pages[id].path} />
      ))}
    </TileGrid>
  )
}
