import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { pages, type PageId } from './content/pages.ts'
import { routeElements } from './routes.tsx'

/** HashRouter keeps the scroll position between pages; start each page at the top. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    // Hash URLs (/#/map) because GitHub Pages has no fallback for client-side routes.
    <HashRouter>
      <ScrollToTop />
      <Routes>
        {(Object.keys(pages) as PageId[]).map((id) => (
          <Route key={id} path={pages[id].path} element={routeElements[id]} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
