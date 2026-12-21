import { useLayoutEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { ResetFromUrl } from './components/ResetFromUrl.tsx'
import { atlasRedirects, pages, type PageId } from './content/pages.ts'
import { routeElements } from './routes.tsx'

/**
 * HashRouter keeps the scroll position between pages; start each page at the top.
 * A layout effect, so it runs before the page's own effects, which may scroll further
 * (the map page scrolls to the map when a patch is selected in the URL).
 */
function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    // Hash URLs (/#/map) because GitHub Pages has no fallback for client-side routes.
    <HashRouter>
      <ScrollToTop />
      <ResetFromUrl />
      <Routes>
        {(Object.keys(pages) as PageId[]).map((id) => (
          <Route key={id} path={pages[id].path} element={routeElements[id]} />
        ))}
        {atlasRedirects.map(({ from, section }) => (
          <Route
            key={from}
            path={from}
            element={<Navigate to={{ pathname: pages.atlas.path, hash: section }} replace />}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
