import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { siteTitle } from '../content/pages.ts'
import { Footer } from './Footer.tsx'
import { PageHeader, type BackLink } from './PageHeader.tsx'

interface Props {
  /** The page's name, used for the browser tab and, without `heading`, the header title. */
  title: string
  /** Header title when it differs from the page's name. */
  heading?: string
  /** Where the header title leads. Default: home. */
  back?: BackLink
  children?: ReactNode
  /** The home page doesn't link its own title back to itself. */
  isHome?: boolean
}

/** Page frame shared by every page: header with title and info strip, content, footer. */
export function Page({ title, heading, back, children, isHome = false }: Props) {
  useEffect(() => {
    document.title = isHome ? siteTitle : `${title} · ${siteTitle}`
  }, [title, isHome])

  return (
    <>
      <PageHeader title={heading ?? title} back={isHome ? null : back} />
      <main>{children}</main>
      <Footer />
    </>
  )
}
