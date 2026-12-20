import type { ReactElement } from 'react'
import type { PageId } from './content/pages.ts'
import { Artifacts } from './pages/Artifacts.tsx'
import { Atlas } from './pages/Atlas.tsx'
import { Home } from './pages/Home.tsx'
import { InDevelopment } from './pages/InDevelopment.tsx'
import { MapPage } from './pages/MapPage.tsx'

/** One element per page id: TypeScript fails the build if a page has no route. */
export const routeElements: Record<PageId, ReactElement> = {
  home: <Home />,
  atlas: <Atlas />,
  map: <MapPage />,
  artifacts: <Artifacts />,
  cleaning: <InDevelopment id="cleaning" />,
  answers: <InDevelopment id="answers" />,
  zoneStatus: <InDevelopment id="zoneStatus" />,
}
