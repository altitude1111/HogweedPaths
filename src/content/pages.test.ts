import { describe, expect, it } from 'vitest'
import { menu, menuItems } from './menu.ts'
import { atlasRedirects, atlasSections, homeTiles, pages, type PageId } from './pages.ts'

const ids = Object.keys(pages) as PageId[]

describe('page list', () => {
  it('gives every page a unique path', () => {
    const paths = ids.map((id) => pages[id].path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('uses absolute paths without a trailing slash', () => {
    for (const id of ids) expect(pages[id].path).toMatch(/^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/)
  })

  it('has 6 home tiles leading to distinct pages other than home', () => {
    expect(homeTiles).toHaveLength(6)
    expect(new Set(homeTiles).size).toBe(6)
    expect(homeTiles).not.toContain('home')
  })
})

describe('atlas', () => {
  it('has 3 sections with unique ids usable as URL hashes', () => {
    expect(atlasSections).toHaveLength(3)
    const sectionIds = atlasSections.map((s) => s.id)
    expect(new Set(sectionIds).size).toBe(3)
    for (const id of sectionIds) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('redirects the v1 section pages to atlas sections that exist, not to other pages', () => {
    const paths = new Set<string>(ids.map((id) => pages[id].path))
    for (const r of atlasRedirects) {
      expect(r.from.startsWith(`${pages.atlas.path}/`)).toBe(true)
      expect(paths.has(r.from)).toBe(false)
      expect(atlasSections.map((s) => s.id)).toContain(r.section)
    }
  })
})

describe('menu', () => {
  it('lists every page once', () => {
    expect(menu.items.map((i) => i.id).sort()).toEqual([...ids].sort())
  })

  it('leaves out the page it is opened on', () => {
    for (const id of ids) {
      const items = menuItems(id).map((i) => i.id)
      expect(items).not.toContain(id)
      expect(items).toHaveLength(ids.length - 1)
    }
  })
})
