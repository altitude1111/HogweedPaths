import { describe, expect, it } from 'vitest'
import { drawSvg, type Matrix } from './draw.ts'
import {
  autoLineHeights,
  buildFile,
  compareFiles,
  type ExportMeta,
  FORMAT,
  formatNumber,
  formatPath,
  loadExport,
  type PluginExport,
  type RawNode,
  restTransform,
} from './plugin.ts'
import type { FigmaNode } from './types.ts'

const at = (x: number, y: number): Matrix => [
  [1, 0, x],
  [0, 1, y],
]
const WHITE = {
  type: 'SOLID',
  visible: true,
  opacity: 1,
  blendMode: 'NORMAL',
  color: { r: 1, g: 1, b: 1 },
}

/** A raw (plugin) node at absolute (x, y); `rel` is the plugin's relativeTransform. */
function raw(
  id: string,
  type: string,
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<RawNode> = {},
  rel: Matrix = at(x, y),
): RawNode {
  return {
    id,
    name: type.toLowerCase(),
    type,
    visible: true,
    opacity: 1,
    blendMode: type === 'GROUP' || type === 'FRAME' ? 'PASS_THROUGH' : 'NORMAL',
    isMask: false,
    effects: [],
    relativeTransform: rel,
    absoluteTransform: at(x, y),
    absoluteBoundingBox: { x, y, width: w, height: h },
    absoluteRenderBounds: { x, y, width: w, height: h },
    width: w,
    height: h,
    ...(type === 'GROUP'
      ? {}
      : {
          fills: [],
          strokes: [],
          strokeWeight: 1,
          strokeAlign: 'INSIDE',
          dashPattern: [],
          fillGeometry: [{ windingRule: 'NONZERO', data: `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z` }],
          strokeGeometry: [],
        }),
    ...extra,
  }
}

function meta(nodes: ExportMeta['nodes']): ExportMeta {
  return {
    format: FORMAT,
    formatVersion: 1,
    plugin: '1.0.0',
    exportedAt: '2026-12-21T10:00:00.123Z',
    fileName: 'Hodweed Paths',
    fileKey: null,
    scope: 'page',
    page: { id: '0:1', name: 'Page 1', backgroundColor: { r: 0.9, g: 0.9, b: 0.9 } },
    nodeCount: 0,
    propertyErrors: {},
    nodes,
    screens: [],
    images: [],
    ms: 1000,
  }
}

function pack(tops: { raw: RawNode; rest?: unknown; restError?: string }[]): PluginExport {
  const files = new Map<string, Buffer>()
  const nodes = tops.map((t) => {
    const safe = t.raw.id.replace(/[^0-9A-Za-z]+/g, '-')
    files.set(`raw/${safe}.json`, Buffer.from(JSON.stringify(t.raw)))
    if (t.rest) files.set(`rest/${safe}.json`, Buffer.from(JSON.stringify(t.rest)))
    return {
      id: t.raw.id,
      name: t.raw.name,
      type: t.raw.type,
      raw: `raw/${safe}.json`,
      ...(t.rest ? { rest: `rest/${safe}.json` } : { restError: t.restError }),
    }
  })
  files.set('export.json', Buffer.from(JSON.stringify(meta(nodes))))
  return loadExport(files)
}

describe('formatNumber (printf %g, as REST paths)', () => {
  it.each([
    [0, '0'],
    [-0, '0'],
    [Math.fround(229.1), '229.1'],
    [Math.fround(68.8242), '68.8242'],
    [Math.fround(112.564), '112.564'],
    [123456.7, '123457'],
    [999999.5, '1e+06'],
    [1234567, '1.23457e+06'],
    [-0.00012, '-0.00012'],
    [0.0000064074512, '6.40745e-06'],
    [-1.62307e-5, '-1.62307e-05'],
    [1.8154399e-12, '1.81544e-12'],
    [160, '160'],
  ])('%s -> %s', (x, s) => {
    expect(formatNumber(x)).toBe(s)
  })
})

describe('formatPath', () => {
  it('writes plugin paths the way the REST API does', () => {
    expect(formatPath('M 0 119.73500061035156 L 112.56398010253906 229.10000610351562 Z')).toBe(
      'M0 119.735L112.564 229.1Z',
    )
    expect(formatPath('M0,0 L-2 3.5e-7 C 1 2 3 4 5 6 Z M 1 1 Z')).toBe(
      'M0 0L-2 3.5e-07C1 2 3 4 5 6ZM1 1Z',
    )
  })
})

describe('restTransform', () => {
  it("keeps the plugin's transform under a frame", () => {
    const frame = raw('1:1', 'FRAME', 100, 50, 500, 500)
    const child = raw('1:2', 'RECTANGLE', 110, 70, 10, 10, {}, at(10, 20))
    expect(restTransform(child, frame)).toEqual(at(10, 20))
  })

  it('makes a transform relative to the group itself, as REST does', () => {
    const group = raw('1:2', 'GROUP', 140, 90, 100, 100, {}, at(40, 40))
    // The plugin gives the rectangle relative to the frame around the group.
    const rect = raw('1:3', 'RECTANGLE', 150, 120, 10, 10, {}, at(50, 70))
    expect(restTransform(rect, group)).toEqual(at(10, 30))
  })

  it('handles a rotated group', () => {
    const turn: Matrix = [
      [0, -1, 100],
      [1, 0, 0],
    ]
    const group = { ...raw('1:2', 'GROUP', 0, 0, 10, 10), absoluteTransform: turn }
    const child = {
      ...raw('1:3', 'VECTOR', 0, 0, 5, 5),
      absoluteTransform: [
        [0, -1, 90],
        [1, 0, 5],
      ] as Matrix,
    }
    const t = restTransform(child, group)!
    expect(t.flat().map((v) => Math.round(v * 1e9) / 1e9 + 0)).toEqual([1, 0, 5, 0, 1, 10])
  })
})

describe('buildFile from JSON_REST_V1', () => {
  const frame = raw('1:1', 'FRAME', 0, 0, 400, 300, {
    children: [
      raw('1:2', 'GROUP', 40, 40, 100, 100, {
        children: [raw('1:3', 'RECTANGLE', 50, 60, 20, 10, {}, at(50, 60))],
      }),
    ],
  })
  const restDoc = {
    id: '1:1',
    name: 'frame',
    type: 'FRAME',
    children: [
      {
        id: '1:2',
        name: 'group',
        type: 'GROUP',
        children: [{ id: '1:3', name: 'rectangle', type: 'RECTANGLE', fills: [] }],
      },
      { id: '1:99', name: 'ghost', type: 'RECTANGLE' },
    ],
  }

  it('adds geometry, transforms and sizes, and reports what it added', () => {
    const exp = pack([
      {
        raw: frame,
        rest: {
          document: restDoc,
          components: { '5:5': { name: 'c' } },
          styles: {},
          schemaVersion: 0,
        },
      },
    ])
    const { file, report } = buildFile(exp)
    const page = file.document.children![0]
    expect(page).toMatchObject({ id: '0:1', type: 'CANVAS', name: 'Page 1' })
    const [group] = page.children![0].children!
    const rect = group.children![0]
    expect(rect.relativeTransform).toEqual(at(10, 20))
    expect(rect.size).toEqual({ x: 20, y: 10 })
    expect(rect.fillGeometry).toEqual([{ path: 'M0 0L20 0L20 10L0 10Z', windingRule: 'NONZERO' }])
    expect(group.fillGeometry).toEqual([])
    expect(group.relativeTransform).toEqual(at(40, 40))
    expect(report.added).toEqual({
      fillGeometry: 3,
      strokeGeometry: 3,
      relativeTransform: 3,
      size: 3,
    })
    expect(report.unmatched).toEqual(['1:99'])
    expect(report.restKeys.fills).toBe(1)
    expect(file.components).toEqual({ '5:5': { name: 'c' } })
    expect(file.version).toBe('plugin')
    expect(file.lastModified).toBe('2026-12-21T10:00:00Z')
    expect(file.$source).toMatchObject({ kind: 'plugin', fromRest: 1, fromRaw: 0 })
  })

  it('accepts the response with the nodes wrapper', () => {
    const exp = pack([{ raw: frame, rest: { nodes: { '1:1': { document: restDoc } } } }])
    expect(buildFile(exp).report.topLevel[0].source).toBe('rest')
  })

  it('keeps geometry JSON_REST_V1 already has', () => {
    const doc = {
      ...restDoc,
      children: [],
      fillGeometry: [{ path: 'M1 1Z', windingRule: 'NONZERO' }],
    }
    const { file, report } = buildFile(pack([{ raw: frame, rest: { document: doc } }]))
    expect(file.document.children![0].children![0].fillGeometry).toEqual(doc.fillGeometry)
    expect(report.kept.fillGeometry).toBe(1)
  })

  it('gives the same document hash for the same export', () => {
    const exp = pack([{ raw: frame, rest: { document: restDoc } }])
    expect(buildFile(exp).file.$source.documentHash).toBe(
      buildFile(pack([{ raw: frame, rest: { document: restDoc } }])).file.$source.documentHash,
    )
  })
})

describe('buildFile from the plugin properties (fallback)', () => {
  const textSegments = [
    {
      start: 0,
      end: 10,
      fontName: { family: 'Inter Display', style: 'Regular' },
      fontSize: 18,
      fontWeight: 400,
      letterSpacing: { value: 0, unit: 'PERCENT' },
      lineHeight: { unit: 'AUTO' },
      textCase: 'ORIGINAL',
      textDecoration: 'NONE',
      fills: [WHITE],
    },
    {
      start: 10,
      end: 14,
      fontName: { family: 'Inter Display', style: 'Semi Bold Italic' },
      fontSize: 18,
      fontWeight: 600,
      letterSpacing: { value: 0, unit: 'PERCENT' },
      lineHeight: { unit: 'AUTO' },
      textCase: 'ORIGINAL',
      textDecoration: 'UNDERLINE',
      fills: [{ ...WHITE, color: { r: 0, g: 1, b: 0 } }],
    },
  ]
  const frame = raw('2:1', 'FRAME', 1000, 0, 400, 300, {
    fills: [WHITE],
    clipsContent: true,
    cornerRadius: 'MIXED',
    topLeftRadius: 4,
    topRightRadius: 4,
    bottomRightRadius: 0,
    bottomLeftRadius: 0,
    strokeWeight: 'MIXED',
    strokeTopWeight: 0,
    strokeRightWeight: 0,
    strokeBottomWeight: 2,
    strokeLeftWeight: 0,
    strokes: [{ ...WHITE, visible: false }],
    children: [
      raw(
        '2:2',
        'ELLIPSE',
        1010,
        10,
        40,
        40,
        {
          fills: [{ ...WHITE, opacity: 0.5 }],
          strokes: [WHITE],
          strokeWeight: 2,
          strokeAlign: 'CENTER',
          arcData: { startingAngle: 0, endingAngle: 2 * Math.PI, innerRadius: 0 },
          dashPattern: [4, 2],
        },
        at(10, 10),
      ),
      raw(
        '2:3',
        'TEXT',
        1060,
        10,
        120,
        22,
        {
          characters: 'hello the link',
          fills: 'MIXED',
          textAlignHorizontal: 'LEFT',
          textAlignVertical: 'TOP',
          textAutoResize: 'WIDTH_AND_HEIGHT',
          textSegments,
          fillGeometry: undefined,
        },
        at(60, 10),
      ),
      raw('2:4', 'INSTANCE', 1000, 100, 50, 50, { componentId: '9:9', children: [] }, at(0, 100)),
      raw(
        '2:5',
        'RECTANGLE',
        1000,
        200,
        10,
        10,
        {
          fills: [
            {
              type: 'IMAGE',
              scaleMode: 'FILL',
              imageHash: 'abc',
              visible: true,
              opacity: 1,
              blendMode: 'NORMAL',
            },
          ],
          visible: false,
        },
        at(0, 200),
      ),
    ],
  })

  const { file, report } = buildFile(pack([{ raw: frame, restError: 'not supported' }]))
  const node = file.document.children![0].children![0]
  const [ellipse, text, instance, image] = node.children!

  it('rebuilds frames, corners and strokes', () => {
    expect(report.topLevel).toEqual([
      { id: '2:1', name: 'frame', source: 'raw', restError: 'not supported' },
    ])
    expect(node).toMatchObject({
      type: 'FRAME',
      blendMode: 'PASS_THROUGH',
      clipsContent: true,
      fills: [{ blendMode: 'NORMAL', type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }],
      strokes: [{ visible: false, type: 'SOLID' }],
      rectangleCornerRadii: [4, 4, 0, 0],
      strokeWeight: 2,
      individualStrokeWeights: { top: 0, right: 0, bottom: 2, left: 0 },
      relativeTransform: at(1000, 0),
      size: { x: 400, y: 300 },
    })
    expect(node.cornerRadius).toBeUndefined()
    expect(ellipse).toMatchObject({
      fills: [{ opacity: 0.5, blendMode: 'NORMAL', type: 'SOLID' }],
      strokeAlign: 'CENTER',
      strokeDashes: [4, 2],
      arcData: { startingAngle: 0 },
    })
    expect(Object.keys(ellipse.fills![0])).toEqual(['opacity', 'blendMode', 'type', 'color'])
  })

  it('rebuilds text with its base style and overrides', () => {
    expect(text.characters).toBe('hello the link')
    expect(text.style).toEqual({
      fontFamily: 'Inter Display',
      fontPostScriptName: null,
      fontStyle: 'Regular',
      fontWeight: 400,
      textAutoResize: 'WIDTH_AND_HEIGHT',
      fontSize: 18,
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      letterSpacing: 0,
      lineHeightPx: 18 * 1.2,
      lineHeightPercent: 100,
      lineHeightUnit: 'INTRINSIC_%',
    })
    expect(text.fills).toEqual([
      { blendMode: 'NORMAL', type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } },
    ])
    expect(text.characterStyleOverrides).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1])
    expect(text.styleOverrideTable).toMatchObject({
      '1': {
        fontStyle: 'Semi Bold Italic',
        fontWeight: 600,
        textDecoration: 'UNDERLINE',
        italic: true,
      },
    })
    expect(text.fillGeometry).toEqual([])
    // Two styles, so not measurable, and no REST file to say: 1.2.
    expect(report.estimatedLineHeights).toBe(1)
  })

  it('keeps instances, image paints and hidden nodes', () => {
    expect(instance.componentId).toBe('9:9')
    expect(image.visible).toBe(false)
    expect(image.fills).toEqual([
      { blendMode: 'NORMAL', type: 'IMAGE', scaleMode: 'FILL', imageRef: 'abc' },
    ])
  })

  it('draws like the same node written by hand in the REST shape', () => {
    const rest: FigmaNode = {
      id: '2:2',
      name: 'ellipse',
      type: 'ELLIPSE',
      blendMode: 'NORMAL',
      fills: [
        { blendMode: 'NORMAL', type: 'SOLID', opacity: 0.5, color: { r: 1, g: 1, b: 1, a: 1 } },
      ],
      strokes: [{ blendMode: 'NORMAL', type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }],
      strokeWeight: 2,
      strokeAlign: 'CENTER',
      strokeDashes: [4, 2],
      fillGeometry: [{ path: 'M0 0L40 0L40 40L0 40Z', windingRule: 'NONZERO' }],
      strokeGeometry: [],
      relativeTransform: at(10, 10),
      size: { x: 40, y: 40 },
      effects: [],
      arcData: { startingAngle: 0, endingAngle: 2 * Math.PI, innerRadius: 0 },
    }
    expect(drawSvg(ellipse, { text: 'error' }).svg).toBe(drawSvg(rest, { text: 'error' }).svg)
  })

  it('takes auto line heights from a REST file, else measures the largest line', () => {
    const wrapped = raw('3:2', 'TEXT', 0, 0, 100, 60, {
      characters: 'a long text that wraps',
      fills: [WHITE],
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      textAutoResize: 'HEIGHT',
      textSegments: [{ ...textSegments[0], end: 22 }],
    })
    const single = raw('3:3', 'TEXT', 0, 100, 100, 21.78, {
      characters: 'one line',
      fills: [WHITE],
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      textAutoResize: 'WIDTH_AND_HEIGHT',
      textSegments: [{ ...textSegments[0], end: 8 }],
    })
    const small = raw('3:4', 'TEXT', 0, 200, 100, 15, {
      characters: 'small',
      fills: [WHITE],
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      textAutoResize: 'WIDTH_AND_HEIGHT',
      textSegments: [{ ...textSegments[0], end: 5, fontSize: 12 }],
    })
    const top = raw('3:1', 'FRAME', 0, 0, 500, 500, { children: [wrapped, single, small] })
    const styles = (b: ReturnType<typeof buildFile>) =>
      b.file.document.children![0].children![0].children!.map((n) => n.style!.lineHeightPx)

    // Measured on the 18 px line (21.78 / 18), not the 12 px one (15 / 12, rounded up by Figma).
    const measured = buildFile(pack([{ raw: top }]))
    expect(styles(measured).map((v) => Number(v.toFixed(3)))).toEqual([21.78, 21.78, 14.52])
    expect(measured.report.estimatedLineHeights).toBe(3)

    const rest: FigmaNode = {
      id: '0:0',
      name: 'Document',
      type: 'DOCUMENT',
      children: [
        {
          id: '5:5',
          name: 'text',
          type: 'TEXT',
          style: {
            fontFamily: 'Inter Display',
            fontWeight: 400,
            fontSize: 18,
            letterSpacing: 0,
            lineHeightPx: 21.779296875,
            lineHeightUnit: 'INTRINSIC_%',
          },
        },
      ],
    }
    const known = buildFile(pack([{ raw: top }]), { lineHeights: autoLineHeights(rest) })
    expect(styles(known)).toEqual([21.779296875, 21.779296875, (21.779296875 / 18) * 12])
    expect(known.report.estimatedLineHeights).toBe(0)
  })
})

describe('compareFiles', () => {
  const node = (path: string, x = 0): FigmaNode => ({
    id: '1:1',
    name: 'n',
    type: 'VECTOR',
    absoluteBoundingBox: { x, y: 0, width: 1, height: 1 },
    fillGeometry: [{ path, windingRule: 'NONZERO' }],
  })
  const doc = (child: FigmaNode, extra: FigmaNode[] = []): FigmaNode => ({
    id: '0:0',
    name: 'Document',
    type: 'DOCUMENT',
    children: [{ id: '0:1', name: 'Page 1', type: 'CANVAS', children: [child, ...extra] }],
  })

  it('finds nothing between equal files, and treats missing defaults as equal', () => {
    const a = doc({ ...node('M0 0Z'), visible: true, opacity: 1 })
    const c = compareFiles(a, doc(node('M0 0Z')))
    expect(c.common).toBe(1)
    expect(Object.values(c.keys).every((d) => d.differ === 0)).toBe(true)
  })

  it('tells rounding from real differences', () => {
    const c = compareFiles(
      doc(node('M0 0L1.00001 2Z', 0.0000001)),
      doc(node('M0 0L1 2Z'), [{ id: '7:7', name: 'x', type: 'TEXT' }]),
    )
    expect(c.keys.fillGeometry).toMatchObject({ differ: 1, differBeyondRounding: 0 })
    expect(c.keys.absoluteBoundingBox.differ).toBe(0)
    expect(c.onlyB).toBe(1)
    const d = compareFiles(doc(node('M0 0L1 2Z')), doc(node('M0 0L3 2Z')))
    expect(d.keys.fillGeometry).toMatchObject({ differ: 1, differBeyondRounding: 1 })
    expect(d.keys.fillGeometry.examples[0].id).toBe('1:1')
  })
})
