import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { siteTitle } from '../content/pages.ts'
import { Footer } from './Footer.tsx'
import { PageHeader } from './PageHeader.tsx'

interface Props {
  title: string
  children?: ReactNode
  /** The home page doesn't link its own title back to itself. */
  isHome?: boolean
}

/** Page frame shared by every page: header with title and info strip, content, footer. */
export function Page({ title, children, isHome = false }: Props) {
  useEffect(() => {
    document.title = isHome ? siteTitle : `${title} · ${siteTitle}`
  }, [title, isHome])

  return (
    <>
      <PageHeader title={title} linkHome={!isHome} />
      <main>{children}</main>
      <Footer />
    </>
  )
}
