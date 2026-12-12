import type { ComponentProps } from 'react'
import { pages, type PageId } from '../content/pages.ts'
import { NavTile } from './NavTile.tsx'
import { TileGrid } from './TileGrid.tsx'

interface Props extends Omit<ComponentProps<typeof TileGrid>, 'children'> {
  ids: PageId[]
}

/** A TileGrid of nav tiles, one per page, labelled and linked from the page list. */
export function PageTiles({ ids, ...grid }: Props) {
  return (
    <TileGrid {...grid}>
      {ids.map((id) => (
        <NavTile key={id} label={pages[id].tile} to={pages[id].path} />
      ))}
    </TileGrid>
  )
}
