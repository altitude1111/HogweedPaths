import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchDisplayFont } from './displayFont.ts'

function fakeRoot() {
  const classes = new Set<string>()
  return {
    classes,
    root: { classList: { add: (name: string) => classes.add(name) } } as unknown as HTMLElement,
  }
}

function stubFonts(load: () => Promise<{ status: string }[]>) {
  vi.stubGlobal('document', { fonts: { load: vi.fn(load) } })
}

describe('watchDisplayFont', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('switches to Constrictor once its file has loaded', async () => {
    stubFonts(() => Promise.resolve([{ status: 'loaded' }]))
    const { root, classes } = fakeRoot()
    await watchDisplayFont(root)
    expect(document.fonts.load).toHaveBeenCalledWith('300 1em Constrictor')
    expect(classes.has('font-constrictor')).toBe(true)
  })

  it('keeps the fallback when the file is missing', async () => {
    stubFonts(() => Promise.resolve([{ status: 'error' }]))
    const { root, classes } = fakeRoot()
    await watchDisplayFont(root)
    expect(classes.size).toBe(0)
  })

  it('keeps the fallback when no face matches or loading fails', async () => {
    const { root, classes } = fakeRoot()
    stubFonts(() => Promise.resolve([]))
    await watchDisplayFont(root)
    stubFonts(() => Promise.reject(new Error('NetworkError')))
    await watchDisplayFont(root)
    expect(classes.size).toBe(0)
  })
})
