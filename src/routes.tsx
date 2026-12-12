import type { ReactElement } from 'react'
import { pageFrame, type PageId } from './content/pages.ts'
import { Artifacts } from './pages/Artifacts.tsx'
import { Atlas } from './pages/Atlas.tsx'
import { Home } from './pages/Home.tsx'
import { InDevelopment } from './pages/InDevelopment.tsx'
import { MapPage } from './pages/MapPage.tsx'
import { MothersTales } from './pages/MothersTales.tsx'

const inDevelopment = (id: PageId) => <InDevelopment {...pageFrame(id)} />

/** One element per page id: TypeScript fails the build if a page has no route. */
export const routeElements: Record<PageId, ReactElement> = {
  home: <Home />,
  atlas: <Atlas />,
  mothersTales: <MothersTales />,
  leavesStemsFlowers: inDevelopment('leavesStemsFlowers'),
  bookOfCircles: inDevelopment('bookOfCircles'),
  talesDistribution: inDevelopment('talesDistribution'),
  talesMorphology: inDevelopment('talesMorphology'),
  talesBiology: inDevelopment('talesBiology'),
  talesPathways: inDevelopment('talesPathways'),
  talesImpacts: inDevelopment('talesImpacts'),
  talesControl: inDevelopment('talesControl'),
  map: <MapPage />,
  artifacts: <Artifacts />,
  cleaning: inDevelopment('cleaning'),
  answers: inDevelopment('answers'),
  zoneStatus: inDevelopment('zoneStatus'),
}
