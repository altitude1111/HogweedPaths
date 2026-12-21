import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { pages, siteTitle, type PageId } from '../content/pages.ts'
import { Footer } from './Footer.tsx'
import { MainMenu } from './MainMenu.tsx'
import { PageHeader } from './PageHeader.tsx'

interface Props {
  /** Which page this is: its title, and the menu leaves it out. */
  id: PageId
  children?: ReactNode
  /** Drawn between the header and the menu band (the atlas's band of hogweed drawings). */
  beforeMenu?: ReactNode
}

/**
 * Page frame shared by every page: header with title and info strip, the "main menu" band
 * (except on the landing, whose nav tiles do that job), content, footer.
 */
export function Page({ id, children, beforeMenu }: Props) {
  const { title } = pages[id]
  const isHome = id === 'home'

  useEffect(() => {
    document.title = isHome ? siteTitle : `${title} · ${siteTitle}`
  }, [title, isHome])

  return (
    <>
      <PageHeader title={title} linkHome={!isHome} />
      {beforeMenu}
      {!isHome && <MainMenu current={id} />}
      <main>{children}</main>
      <Footer />
    </>
  )
}
