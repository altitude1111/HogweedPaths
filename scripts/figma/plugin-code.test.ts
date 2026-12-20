// Runs figma-plugin/code.js as Figma would (a script with a `figma` global), against a small
// mock document, and imports what it sends.

import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { buildFile, loadExport } from './plugin.ts'

const code = readFileSync('figma-plugin/code.js', 'utf8')

const at = (x: number, y: number) => [
  [1, 0, x],
  [0, 1, y],
]

interface MockNode {
  id: string
  name: string
  type: string
  [key: string]: unknown
}

function node(
  id: string,
  type: string,
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Record<string, unknown> = {},
): MockNode {
  return {
    id,
    name: `${type.toLowerCase()} ${id}`,
    type,
    visible: true,
    relativeTransform: at(x, y),
    absoluteTransform: at(x, y),
    absoluteBoundingBox: { x, y, width: w, height: h },
    width: w,
    height: h,
    ...extra,
  }
}

function mockFigma() {
  const mixed = Symbol('mixed')
  const messages: Record<string, unknown>[] = []
  const shape = (id: string, x: number, y: number) =>
    node(id, 'RECTANGLE', x, y, 10, 10, {
      fills: [{ type: 'IMAGE', imageHash: 'cafe', scaleMode: 'FILL', visible: true }],
      strokes: [],
      strokeWeight: 1,
      cornerRadius: mixed,
      fillGeometry: [{ windingRule: 'NONZERO', data: 'M 0 0 L 10 0 L 10 10 L 0 10 Z' }],
      strokeGeometry: [],
    })
  const text = node('1:4', 'TEXT', 20, 20, 50, 22, {
    characters: 'hi',
    fills: [],
    textAutoResize: 'WIDTH_AND_HEIGHT',
    fillGeometry: [{ windingRule: 'NONZERO', data: 'M 0 0 Z' }],
    getStyledTextSegments: () => [
      {
        start: 0,
        end: 2,
        fontName: { family: 'Inter Display', style: 'Regular' },
        fontSize: 18,
        fontWeight: 400,
        letterSpacing: { value: 0, unit: 'PIXELS' },
        lineHeight: { unit: 'AUTO' },
        textCase: 'ORIGINAL',
        textDecoration: 'NONE',
        fills: [],
      },
    ],
  })
  const group = node('1:2', 'GROUP', 100, 100, 10, 10, { children: [shape('1:3', 100, 100)] })
  const instance = node('1:5', 'INSTANCE', 0, 300, 10, 10, {
    children: [],
    getMainComponentAsync: async () => ({ id: '9:9' }),
  })
  const frame = node('1:1', 'FRAME', 0, 0, 400, 400, {
    fills: [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 0.76, g: 0.78, b: 0.8 } }],
    strokes: [],
    clipsContent: true,
    children: [group, text, instance],
    exportAsync: async (settings: { format: string }) => {
      if (settings.format === 'JSON_REST_V1')
        return {
          document: {
            id: '1:1',
            name: 'frame 1:1',
            type: 'FRAME',
            children: [
              {
                id: '1:2',
                name: 'g',
                type: 'GROUP',
                children: [{ id: '1:3', name: 'r', type: 'RECTANGLE' }],
              },
              { id: '1:4', name: 't', type: 'TEXT' },
              { id: '1:5', name: 'i', type: 'INSTANCE', componentId: '9:9', children: [] },
            ],
          },
          components: {},
          styles: {},
          schemaVersion: 0,
        }
      return new Uint8Array([0xff, 0xd8, 0xff, 1])
    },
  })
  const failing = node('2:1', 'FRAME', 1000, 0, 100, 100, {
    fills: [],
    children: [],
    exportAsync: async (settings: { format: string }) => {
      if (settings.format === 'JSON_REST_V1') throw new Error('in exportAsync: not supported')
      return new Uint8Array([0xff, 0xd8, 0xff, 2])
    },
  })
  const label = node('2:2', 'TEXT', 0, 900, 10, 10, {
    characters: 'note',
    fills: [],
    getStyledTextSegments: () => [],
    exportAsync: async () => ({ document: { id: '2:2', name: 'note', type: 'TEXT' } }),
  })
  const page = {
    id: '0:1',
    name: 'Page 1',
    type: 'PAGE',
    children: [frame, failing, label],
    selection: [frame],
    backgrounds: [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }],
    loadAsync: async () => {},
  }
  const figma = {
    mixed,
    root: { name: 'Hodweed Paths', children: [page] },
    currentPage: page,
    skipInvisibleInstanceChildren: true,
    showUI: () => {},
    on: () => {},
    closePlugin: () => {},
    getNodeByIdAsync: async (id: string) => (id === page.id ? page : null),
    getImageByHash: (hash: string) =>
      hash === 'cafe'
        ? { getBytesAsync: async () => new Uint8Array([0x89, 0x50, 0x4e, 0x47]) }
        : null,
    ui: {
      onmessage: undefined as undefined | ((msg: unknown) => Promise<void>),
      postMessage: (msg: Record<string, unknown>) => messages.push(msg),
    },
  }
  return { figma, messages }
}

async function runPlugin(options: Record<string, unknown>) {
  const { figma, messages } = mockFigma()
  const context = createContext({ figma, __html__: '<html></html>', setTimeout, console })
  runInContext(code, context)
  await figma.ui.onmessage!({ type: 'export', ...options })
  const files = new Map<string, Buffer>()
  for (const m of messages) {
    if (m.type === 'file')
      files.set(
        m.path as string,
        m.bytes ? Buffer.from(m.bytes as Uint8Array) : Buffer.from(m.text as string),
      )
    if (m.type === 'done') files.set('export.json', Buffer.from(JSON.stringify(m.meta)))
  }
  return { figma, messages, files }
}

describe('figma-plugin/code.js', () => {
  it('uses only syntax the plugin sandbox is known to accept', () => {
    const bare = code
      .replace(/\/\/.*$/gm, '')
      .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
      .replace(/`(?:[^`\\]|\\.)*`/g, '``')
    expect(bare).not.toMatch(/\?\.|\?\?|\.\.\./)
  })

  it('announces the pages and the selection when it opens', async () => {
    const { messages } = await runPlugin({ scope: 'page', pageId: '0:1' })
    expect(messages[0]).toEqual({
      type: 'init',
      fileName: 'Hodweed Paths',
      pages: [{ id: '0:1', name: 'Page 1' }],
      currentPageId: '0:1',
      selection: 1,
    })
  })

  it('exports a page that the import turns into a REST file', async () => {
    const { figma, files, messages } = await runPlugin({
      scope: 'page',
      pageId: '0:1',
      screens: true,
      images: true,
    })
    expect(messages.filter((m) => m.type === 'error')).toEqual([])
    expect(figma.skipInvisibleInstanceChildren).toBe(false)
    expect([...files.keys()].sort()).toEqual([
      'export.json',
      'images/cafe.png',
      'raw/1-1.json',
      'raw/2-1.json',
      'raw/2-2.json',
      'rest/1-1.json',
      'rest/2-2.json',
      'screens/1-1.jpg',
      'screens/2-1.png',
    ])
    const exp = loadExport(files)
    expect(exp.meta).toMatchObject({
      scope: 'page',
      page: { id: '0:1', name: 'Page 1', backgroundColor: { r: 0.5, g: 0.5, b: 0.5 } },
      nodeCount: 7,
      images: [{ hash: 'cafe', path: 'images/cafe.png' }],
    })
    expect(exp.meta.nodes[1]).toMatchObject({
      id: '2:1',
      restError: 'in exportAsync: not supported',
    })

    const rawFrame = JSON.parse(files.get('raw/1-1.json')!.toString('utf8'))
    const rawRect = rawFrame.children[0].children[0]
    expect(rawRect.cornerRadius).toBe('MIXED')
    expect(rawFrame.children[1].fillGeometry).toBeUndefined()
    expect(rawFrame.children[1].textSegments).toHaveLength(1)
    expect(rawFrame.children[2].componentId).toBe('9:9')

    const { file, report } = buildFile(exp)
    expect(report.topLevel.map((t) => t.source)).toEqual(['rest', 'raw', 'rest'])
    expect(report.unmatched).toEqual([])
    const [frame, failing] = file.document.children![0].children!
    const rect = frame.children![0].children![0]
    expect(rect.relativeTransform).toEqual(at(0, 0))
    expect(rect.fillGeometry).toEqual([{ path: 'M0 0L10 0L10 10L0 10Z', windingRule: 'NONZERO' }])
    expect(failing).toMatchObject({ id: '2:1', type: 'FRAME', relativeTransform: at(1000, 0) })
  })

  it('exports only the selection in a test run', async () => {
    const { files } = await runPlugin({ scope: 'selection', screens: false, images: false })
    const exp = loadExport(files)
    expect(exp.meta.scope).toBe('selection')
    expect(exp.meta.nodes.map((n) => n.id)).toEqual(['1:1'])
    expect(exp.meta.screens).toEqual([])
  })

  it('reports an error instead of throwing', async () => {
    const { messages } = await runPlugin({ scope: 'page', pageId: '404:1' })
    expect(messages.at(-1)).toEqual({ type: 'error', text: 'Page 404:1 not found.' })
  })
})
