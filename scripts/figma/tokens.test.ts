import { describe, expect, it } from 'vitest'
import { buildTokens, colorOf, type TokenConfig } from './tokens.ts'
import type { FigmaFile, FigmaNode } from './types.ts'

const green: FigmaNode = {
  id: '1:1',
  name: 'counter',
  type: 'TEXT',
  characters: '887:56',
  fills: [{ type: 'SOLID', color: { r: 0.278, g: 0.698, b: 0.455, a: 1 } }],
  strokes: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }],
  style: {
    fontFamily: 'Inter Display',
    fontWeight: 500,
    fontSize: 40,
    letterSpacing: 1.2,
    lineHeightPx: 48.4,
    textCase: 'UPPER',
  },
}
const index = new Map([[green.id, green]])
const file = { name: 'Test', version: '1', lastModified: '2026-12-20T00:00:00Z' } as FigmaFile

describe('colour tokens', () => {
  it('read a node’s fill or stroke', () => {
    expect(colorOf({ node: '1:1', paint: 'fill' }, index)).toBe('#47b274')
    expect(colorOf({ node: '1:1', paint: 'stroke' }, index)).toBe('#ffffff')
    expect(colorOf({ node: '9:9', paint: 'fill' }, index)).toBeUndefined()
  })

  it('keep a fixed value for a colour the design dropped, with the reason in the CSS', () => {
    const config: TokenConfig = {
      colors: {
        accent: { node: '1:1', paint: 'fill' },
        selected: { value: '#caced2', gone: 'no node has it (V4)' },
      },
      text: { counter: '1:1' },
    }
    expect(colorOf(config.colors.selected, index)).toBe('#caced2')
    const css = buildTokens(config, index, file)
    expect(css).toContain('--figma-color-accent: #47b274;')
    expect(css).toContain(
      '--figma-color-selected: #caced2; /* not in Figma: no node has it (V4) */',
    )
    expect(css).toContain('--figma-text-counter-letter-spacing: 0.03em;')
  })
})
