import { describe, expect, it } from 'vitest'
import { atlasTiles, homeTiles, pages, type PageId } from './pages.ts'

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
})
