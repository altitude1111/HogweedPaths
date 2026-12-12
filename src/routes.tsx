import type { ReactElement } from 'react'
import { pages, type PageId } from './content/pages.ts'
import { Artifacts } from './pages/Artifacts.tsx'
import { Atlas } from './pages/Atlas.tsx'
import { Home } from './pages/Home.tsx'
import { InDevelopment } from './pages/InDevelopment.tsx'
import { MapPage } from './pages/MapPage.tsx'
import { MothersTales } from './pages/MothersTales.tsx'

/** One element per page id: TypeScript fails the build if a page has no route. */
export const routeElements: Record<PageId, ReactElement> = {
  home: <Home />,
  atlas: <Atlas />,
  mothersTales: <MothersTales />,
  leavesStemsFlowers: <InDevelopment title={pages.leavesStemsFlowers.title} />,
  bookOfCircles: <InDevelopment title={pages.bookOfCircles.title} />,
  map: <MapPage />,
  artifacts: <Artifacts />,
  cleaning: <InDevelopment title={pages.cleaning.title} />,
  answers: <InDevelopment title={pages.answers.title} />,
  zoneStatus: <InDevelopment title={pages.zoneStatus.title} />,
}
