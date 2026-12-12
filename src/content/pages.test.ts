import { describe, expect, it } from 'vitest'
import { atlasTiles, homeTiles, pageFrame, pages, talesTiles, type PageId } from './pages.ts'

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

  it('has the 3 atlas tiles under /atlas', () => {
    expect(atlasTiles).toHaveLength(3)
    for (const id of atlasTiles) expect(pages[id].path.startsWith('/atlas/')).toBe(true)
  })

  it('has the 6 Mother’s Tales tiles under its path, each leading back to it', () => {
    expect(talesTiles).toHaveLength(6)
    for (const id of talesTiles) {
      expect(pages[id].path.startsWith(`${pages.mothersTales.path}/`)).toBe(true)
      expect(pageFrame(id).back?.to).toBe(pages.mothersTales.path)
    }
  })

  it('gives every parent an existing page', () => {
    for (const id of ids) {
      const parent = (pages[id] as { parent?: string }).parent
      if (parent) expect(ids).toContain(parent)
    }
  })

  it('links header titles home unless a parent is set', () => {
    expect(pageFrame('cleaning').back).toBeUndefined()
    expect(pageFrame('mothersTales')).toMatchObject({
      title: 'Mother’s Tales',
      heading: 'Hogweed Atlas',
      back: { to: '/atlas' },
    })
  })
})
