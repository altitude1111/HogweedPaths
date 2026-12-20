// Turns the Figma plugin's export (figma-plugin/) into the file JSON of the REST API's
// `GET /v1/files/:key?geometry=paths`, the shape the export reads (.figma-cache/file.json).
//
// The plugin saves, per top-level node of the page:
// - rest/<id>.json: exportAsync({ format: 'JSON_REST_V1' }), the REST `GET file nodes` response.
//   It is fetched without `geometry=paths`, so it lacks fillGeometry, strokeGeometry,
//   relativeTransform and size: those are added here from the plugin's own properties.
// - raw/<id>.json: the plugin's properties of every node. If JSON_REST_V1 failed (or with
//   `source: 'raw'`), the REST node is rebuilt from these, for the fields the export reads.
//
// Differences between the plugin API and the REST API handled here:
// - relativeTransform: REST is relative to the direct parent, groups included; the plugin's is
//   relative to the nearest parent that is not a group or boolean operation. Under a group it is
//   recomputed from the two absolute transforms.
// - Paths: REST writes numbers like C's %g (6 significant digits) with no space after a
//   command letter ("M0 119.735L112.564 229.1Z"). Plugin paths are reformatted to match.
// - As in REST, text has no fill geometry (only its stroke outlines), groups none at all.
// - The plugin can't read the file's version or last-modified time: `version` is "plugin" and
//   `lastModified` the export time (kept from the previous import if nothing changed).

import { createHash } from 'node:crypto'
import { type Matrix, multiply } from './draw.ts'
import type { FigmaFile, FigmaNode, Paint } from './types.ts'

export const FORMAT = 'hogweed-figma-plugin-export'
export const FORMAT_VERSION = 1

export interface ExportMeta {
  format: string
  formatVersion: number
  plugin: string
  exportedAt: string
  fileName: string
  fileKey: string | null
  scope: 'page' | 'selection'
  page: { id: string; name: string; backgroundColor: { r: number; g: number; b: number } | null }
  nodeCount: number
  /** Plugin properties that couldn't be read: how often, and the first error. */
  propertyErrors: Record<string, { count: number; message: string }>
  nodes: {
    id: string
    name: string
    type: string
    rest?: string
    restError?: string
    raw: string
    nodes?: number
    restMs?: number
    rawMs?: number
  }[]
  screens: { id: string; name: string; path?: string; error?: string }[]
  images: { hash: string; path?: string; error?: string }[]
  ms: number
}

export interface PluginExport {
  meta: ExportMeta
  files: Map<string, Buffer>
}

/** A node as the plugin saved it: plugin API property names and values. */
export interface RawNode {
  id: string
  name: string
  type: string
  children?: RawNode[]
  [key: string]: unknown
}

interface VectorPath {
  windingRule: string
  data: string
}

interface RawPaint {
  type: string
  visible?: boolean
  opacity?: number
  blendMode?: string
  color?: { r: number; g: number; b: number }
  imageHash?: string | null
  [key: string]: unknown
}

interface RawSegment {
  start: number
  end: number
  fontName: { family: string; style: string }
  fontSize: number
  fontWeight: number
  letterSpacing: { value: number; unit: 'PIXELS' | 'PERCENT' }
  lineHeight: { value?: number; unit: 'PIXELS' | 'PERCENT' | 'AUTO' }
  textCase: string
  textDecoration: string
  fills: RawPaint[]
}

export interface PluginFile extends FigmaFile {
  components: Record<string, unknown>
  componentSets: Record<string, unknown>
  styles: Record<string, unknown>
  schemaVersion: number
  $source: {
    kind: 'plugin'
    plugin: string
    exportedAt: string
    scope: 'page' | 'selection'
    /** sha256 of the document JSON: an unchanged design keeps its lastModified on re-import. */
    documentHash: string
    fromRest: number
    fromRaw: number
  }
}

export interface ConversionReport {
  topLevel: { id: string; name: string; source: 'rest' | 'raw'; restError?: string }[]
  /** Keys JSON_REST_V1 gave, counted over all its nodes. */
  restKeys: Record<string, number>
  /** Keys added to JSON_REST_V1 nodes from the plugin's properties. */
  added: Record<string, number>
  /** Geometry keys JSON_REST_V1 already had (kept as given). */
  kept: Record<string, number>
  /** JSON_REST_V1 nodes with no plugin twin, so nothing could be added to them. */
  unmatched: string[]
  /** Text nodes rebuilt from raw whose auto line height had to be estimated. */
  estimatedLineHeights: number
}

// --- Loading -------------------------------------------------------------------------------

export function loadExport(files: Map<string, Buffer>): PluginExport {
  const metaFile = files.get('export.json')
  if (!metaFile) throw new Error('export.json is missing: is this a Hogweed Paths export zip?')
  const meta = JSON.parse(metaFile.toString('utf8')) as ExportMeta
  if (meta.format !== FORMAT)
    throw new Error(`export.json has format "${meta.format}", expected "${FORMAT}"`)
  if (meta.formatVersion !== FORMAT_VERSION)
    throw new Error(
      `export.json is format version ${meta.formatVersion}; this import reads version ${FORMAT_VERSION}. Update the plugin or the import.`,
    )
  for (const n of meta.nodes) {
    if (!files.has(n.raw)) throw new Error(`${n.raw} is missing from the zip`)
    if (n.rest && !files.has(n.rest)) throw new Error(`${n.rest} is missing from the zip`)
  }
  return { meta, files }
}

function json<T>(files: Map<string, Buffer>, path: string): T {
  return JSON.parse(files.get(path)!.toString('utf8')) as T
}

// --- Numbers, paths, transforms ------------------------------------------------------------

/** A number as C's printf("%g") writes it: 6 significant digits, as in REST paths. */
export function formatNumber(x: number): string {
  if (x === 0 || !Number.isFinite(x)) return x === 0 ? '0' : String(x)
  const [mantissa, e] = x.toExponential(5).split('e')
  const exp = Number(e)
  if (exp < -4 || exp >= 6) {
    const m = mantissa.replace(/\.?0+$/, '')
    return `${m}e${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`
  }
  const fixed = x.toFixed(5 - exp)
  const s = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed
  return s === '-0' ? '0' : s
}

/** An SVG path in the REST API's spelling: "M0 119.735L112.564 229.1Z". */
export function formatPath(data: string): string {
  const tokens = data.match(/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
  let out = ''
  let afterNumber = false
  for (const t of tokens) {
    if (/^[A-Za-z]$/.test(t)) {
      out += t
      afterNumber = false
    } else {
      out += (afterNumber ? ' ' : '') + formatNumber(Number(t))
      afterNumber = true
    }
  }
  return out
}

function geometry(paths: unknown): { path: string; windingRule: string }[] {
  if (!Array.isArray(paths)) return []
  return (paths as VectorPath[]).map((p) => ({
    path: formatPath(p.data),
    windingRule: p.windingRule === 'EVENODD' ? 'EVENODD' : 'NONZERO',
  }))
}

export function invert(m: Matrix): Matrix {
  const [[a, c, e], [b, d, f]] = m
  const det = a * d - b * c
  if (Math.abs(det) < 1e-12) throw new Error('Singular transform')
  return [
    [d / det, -c / det, (c * f - d * e) / det],
    [-b / det, a / det, (b * e - a * f) / det],
  ]
}

const GROUPING = new Set(['GROUP', 'BOOLEAN_OPERATION'])

/** The REST relativeTransform: relative to the direct parent, groups included. */
export function restTransform(raw: RawNode, parent: RawNode | undefined): Matrix | undefined {
  const own = raw.relativeTransform as Matrix | undefined
  if (!parent || !GROUPING.has(parent.type)) return own
  const abs = raw.absoluteTransform as Matrix | undefined
  const parentAbs = parent.absoluteTransform as Matrix | undefined
  if (!abs || !parentAbs) return own
  return multiply(invert(parentAbs), abs)
}

/** The four geometry keys `geometry=paths` adds, from a node's plugin properties. */
function geometryKeys(raw: RawNode, parent: RawNode | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if ('width' in raw) {
    // REST gives text its stroke outlines but no fill outlines (no glyphs), and groups neither.
    out.fillGeometry = raw.type === 'TEXT' ? [] : geometry(raw.fillGeometry)
    out.strokeGeometry = geometry(raw.strokeGeometry)
  }
  const t = restTransform(raw, parent)
  if (t) out.relativeTransform = t
  if (typeof raw.width === 'number' && typeof raw.height === 'number')
    out.size = { x: raw.width, y: raw.height }
  return out
}

// --- Rebuilding a node from the plugin's properties -----------------------------------------

function restPaint(p: RawPaint): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (p.visible === false) out.visible = false
  if (typeof p.opacity === 'number' && p.opacity < 1) out.opacity = p.opacity
  out.blendMode = p.blendMode ?? 'NORMAL'
  out.type = p.type
  if (p.type === 'SOLID' && p.color) {
    out.color = { r: p.color.r, g: p.color.g, b: p.color.b, a: 1 }
  } else if (p.type === 'IMAGE') {
    out.scaleMode = p.scaleMode
    out.imageRef = p.imageHash
    if (p.imageTransform) out.imageTransform = p.imageTransform
    if (p.filters) out.filters = p.filters
  } else {
    // Gradients and others: the export refuses them anyway; keep what there is.
    for (const [k, v] of Object.entries(p))
      if (!['type', 'visible', 'opacity', 'blendMode', 'boundVariables'].includes(k)) out[k] = v
  }
  return out
}

function restPaints(paints: unknown): Paint[] {
  return Array.isArray(paints) ? ((paints as RawPaint[]).map(restPaint) as unknown as Paint[]) : []
}

/**
 * "Auto" line height is a property of the font family (Inter Display 1.21, Constrictor 1.2),
 * which the plugin API doesn't give. A rebuilt text takes it from, in order:
 * - `known`: exact ratios read from a REST file (autoLineHeights());
 * - `measured`: per family, the text box of the largest single-line text that doesn't wrap
 *   (Figma rounds box heights to whole pixels, so larger text is more exact);
 * - 1.2.
 */
interface TextContext {
  known: Map<string, number>
  measured: Map<string, number>
  /** Texts whose line height didn't come from `known`. */
  estimated: Set<string>
}

function lineCount(raw: RawNode): number {
  return String(raw.characters ?? '').split('\n').length
}

/** The exact auto line height ratio of each font family used in a REST file. */
export function autoLineHeights(root: FigmaNode): Map<string, number> {
  const ratios = new Map<string, number>()
  const visit = (n: FigmaNode) => {
    const s = n.style
    if (n.type === 'TEXT' && s && s.lineHeightUnit === 'INTRINSIC_%' && !ratios.has(s.fontFamily))
      ratios.set(s.fontFamily, s.lineHeightPx / s.fontSize)
    for (const c of n.children ?? []) visit(c)
  }
  visit(root)
  return ratios
}

function measureAutoRatios(roots: RawNode[]): Map<string, number> {
  const best = new Map<string, { size: number; ratio: number }>()
  const visit = (n: RawNode) => {
    const segs = n.textSegments as RawSegment[] | undefined
    if (
      n.type === 'TEXT' &&
      n.textAutoResize === 'WIDTH_AND_HEIGHT' &&
      lineCount(n) === 1 &&
      segs?.length === 1 &&
      segs[0].lineHeight.unit === 'AUTO' &&
      typeof n.height === 'number'
    ) {
      const { family } = segs[0].fontName
      const size = segs[0].fontSize
      if (size > (best.get(family)?.size ?? 0)) best.set(family, { size, ratio: n.height / size })
    }
    for (const c of n.children ?? []) visit(c)
  }
  for (const r of roots) visit(r)
  return new Map([...best].map(([family, b]) => [family, b.ratio]))
}

function segmentStyle(raw: RawNode, seg: RawSegment, ctx: TextContext): Record<string, unknown> {
  const style: Record<string, unknown> = {
    fontFamily: seg.fontName.family,
    fontPostScriptName: null,
    fontStyle: seg.fontName.style,
    fontWeight: seg.fontWeight,
  }
  if (raw.textAutoResize && raw.textAutoResize !== 'NONE') style.textAutoResize = raw.textAutoResize
  style.fontSize = seg.fontSize
  style.textAlignHorizontal = raw.textAlignHorizontal
  style.textAlignVertical = raw.textAlignVertical
  style.letterSpacing =
    seg.letterSpacing.unit === 'PERCENT'
      ? (seg.letterSpacing.value / 100) * seg.fontSize
      : seg.letterSpacing.value
  const lh = seg.lineHeight
  if (lh.unit === 'PIXELS') {
    style.lineHeightPx = lh.value
    style.lineHeightPercent = ((lh.value ?? 0) / seg.fontSize) * 100
    style.lineHeightUnit = 'PIXELS'
  } else if (lh.unit === 'PERCENT') {
    style.lineHeightPx = ((lh.value ?? 0) / 100) * seg.fontSize
    style.lineHeightPercentFontSize = lh.value
    style.lineHeightUnit = 'FONT_SIZE_%'
  } else {
    const family = seg.fontName.family
    const known = ctx.known.get(family)
    if (known === undefined) ctx.estimated.add(raw.id)
    style.lineHeightPx = (known ?? ctx.measured.get(family) ?? 1.2) * seg.fontSize
    style.lineHeightPercent = 100
    style.lineHeightUnit = 'INTRINSIC_%'
  }
  if (seg.textCase && seg.textCase !== 'ORIGINAL') style.textCase = seg.textCase
  if (seg.textDecoration && seg.textDecoration !== 'NONE') style.textDecoration = seg.textDecoration
  if (/italic/i.test(seg.fontName.style)) style.italic = true
  return style
}

/** characters, style (the most used segment's), and overrides for the other segments. */
function textKeys(raw: RawNode, ctx: TextContext): Record<string, unknown> {
  const segs = (raw.textSegments as RawSegment[] | undefined) ?? []
  const out: Record<string, unknown> = { characters: raw.characters ?? '' }
  if (segs.length === 0) return out
  const styled = segs.map((s) => {
    const style = segmentStyle(raw, s, ctx)
    const fills = restPaints(s.fills)
    return { seg: s, style, fills, key: JSON.stringify([style, fills]) }
  })
  const length = new Map<string, number>()
  for (const s of styled) length.set(s.key, (length.get(s.key) ?? 0) + s.seg.end - s.seg.start)
  const base = styled.reduce((a, b) => (length.get(b.key)! > length.get(a.key)! ? b : a))
  // Each style used by only some of the text becomes an override with the fields that differ.
  const table: Record<string, Record<string, unknown>> = {}
  const ids = new Map<string, number>()
  const overrides: number[] = []
  for (const s of styled) {
    if (s.key === base.key) continue
    let id = ids.get(s.key)
    if (id === undefined) {
      id = ids.size + 1
      ids.set(s.key, id)
      const diff: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(s.style))
        if (JSON.stringify(base.style[k]) !== JSON.stringify(v)) diff[k] = v
      if (JSON.stringify(s.fills) !== JSON.stringify(base.fills)) diff.fills = s.fills
      table[String(id)] = diff
    }
    for (let i = s.seg.start; i < s.seg.end; i++) overrides[i] = id
  }
  out.characterStyleOverrides = Array.from(overrides, (v) => v ?? 0)
  out.styleOverrideTable = table
  out.style = base.style
  out.$fills = base.fills
  return out
}

/** A REST node rebuilt from the plugin's properties (fields the export reads, in REST order). */
export function rawToRest(raw: RawNode, parent: RawNode | undefined, ctx: TextContext): FigmaNode {
  const out: FigmaNode = { id: raw.id, name: raw.name, type: raw.type }
  if (raw.visible === false) out.visible = false
  if (raw.type === 'INSTANCE') out.componentId = raw.componentId
  if (raw.children) out.children = raw.children.map((c) => rawToRest(c, raw, ctx))
  out.blendMode = raw.blendMode ?? 'PASS_THROUGH'
  if (typeof raw.opacity === 'number' && raw.opacity < 1) out.opacity = raw.opacity
  if (typeof raw.clipsContent === 'boolean') out.clipsContent = raw.clipsContent
  const text = raw.type === 'TEXT' ? textKeys(raw, ctx) : undefined
  if (raw.fills === 'MIXED' && text) out.fills = text.$fills as FigmaNode['fills']
  else out.fills = restPaints(raw.fills)
  out.strokes = restPaints(raw.strokes)
  if (typeof raw.cornerRadius === 'number' && raw.cornerRadius > 0)
    out.cornerRadius = raw.cornerRadius
  else if (raw.cornerRadius === 'MIXED')
    out.rectangleCornerRadii = [
      raw.topLeftRadius,
      raw.topRightRadius,
      raw.bottomRightRadius,
      raw.bottomLeftRadius,
    ]
  if (typeof raw.cornerSmoothing === 'number' && raw.cornerSmoothing > 0)
    out.cornerSmoothing = raw.cornerSmoothing
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => raw[`stroke${s}Weight`])
  if (raw.strokeWeight === 'MIXED' && sides.every((v) => typeof v === 'number')) {
    const [top, right, bottom, left] = sides as number[]
    out.strokeWeight = Math.max(top, right, bottom, left)
    out.individualStrokeWeights = { top, right, bottom, left }
  } else if (typeof raw.strokeWeight === 'number') {
    out.strokeWeight = raw.strokeWeight
  }
  if (raw.strokeAlign) out.strokeAlign = raw.strokeAlign
  if (Array.isArray(raw.dashPattern) && raw.dashPattern.length) out.strokeDashes = raw.dashPattern
  const geo = geometryKeys(raw, parent)
  if ('fillGeometry' in geo) {
    out.fillGeometry = geo.fillGeometry
    out.strokeGeometry = geo.strokeGeometry
  }
  if (raw.absoluteBoundingBox !== undefined)
    out.absoluteBoundingBox = raw.absoluteBoundingBox as FigmaNode['absoluteBoundingBox']
  if (raw.absoluteRenderBounds !== undefined) out.absoluteRenderBounds = raw.absoluteRenderBounds
  if (raw.constraints) out.constraints = raw.constraints
  if (geo.relativeTransform) out.relativeTransform = geo.relativeTransform
  if (geo.size) out.size = geo.size
  if (text) {
    out.characters = text.characters as string
    if (text.style) {
      out.characterStyleOverrides = text.characterStyleOverrides
      out.styleOverrideTable = text.styleOverrideTable
      out.style = text.style as FigmaNode['style']
    }
  }
  if (raw.isMask === true) out.isMask = true
  if (Array.isArray(raw.effects)) out.effects = raw.effects
  if (raw.arcData) out.arcData = raw.arcData
  return out
}

// --- The whole file ----------------------------------------------------------------------

function count(map: Record<string, number>, key: string): void {
  map[key] = (map[key] ?? 0) + 1
}

/** Adds the geometry keys to a JSON_REST_V1 tree, matching nodes to the plugin's by id. */
function augment(
  rest: FigmaNode,
  rawIndex: Map<string, { raw: RawNode; parent?: RawNode }>,
  report: ConversionReport,
): void {
  for (const k of Object.keys(rest)) count(report.restKeys, k)
  const twin = rawIndex.get(rest.id)
  if (!twin) {
    report.unmatched.push(rest.id)
  } else {
    for (const [k, v] of Object.entries(geometryKeys(twin.raw, twin.parent))) {
      if (k in rest) count(report.kept, k)
      else {
        rest[k] = v
        count(report.added, k)
      }
    }
  }
  for (const c of rest.children ?? []) augment(c, rawIndex, report)
}

function indexRaw(root: RawNode): Map<string, { raw: RawNode; parent?: RawNode }> {
  const index = new Map<string, { raw: RawNode; parent?: RawNode }>()
  const visit = (raw: RawNode, parent?: RawNode) => {
    index.set(raw.id, { raw, parent })
    for (const c of raw.children ?? []) visit(c, raw)
  }
  visit(root)
  return index
}

/** The node's entry of a JSON_REST_V1 response (with or without the `nodes` wrapper). */
function restEntry(response: Record<string, unknown>, id: string): Record<string, unknown> {
  const nodes = response.nodes as Record<string, Record<string, unknown>> | undefined
  const entry = nodes ? nodes[id] : response
  if (!entry || typeof entry.document !== 'object')
    throw new Error(`JSON_REST_V1 for ${id} has no document`)
  return entry
}

export function documentHash(document: FigmaNode): string {
  return createHash('sha256').update(JSON.stringify(document)).digest('hex')
}

export interface BuildOptions {
  /** 'raw' rebuilds every node from the plugin's properties, ignoring JSON_REST_V1. */
  source?: 'auto' | 'raw'
  lastModified?: string
  /** Exact auto line heights per font family, for rebuilt text (autoLineHeights()). */
  lineHeights?: Map<string, number>
}

export function buildFile(
  exp: PluginExport,
  opts: BuildOptions = {},
): { file: PluginFile; report: ConversionReport } {
  const { meta, files } = exp
  const report: ConversionReport = {
    topLevel: [],
    restKeys: {},
    added: {},
    kept: {},
    unmatched: [],
    estimatedLineHeights: 0,
  }
  const raws = meta.nodes.map((n) => json<RawNode>(files, n.raw))
  const ctx: TextContext = {
    known: opts.lineHeights ?? new Map(),
    measured: measureAutoRatios(raws),
    estimated: new Set(),
  }
  const components: Record<string, unknown> = {}
  const componentSets: Record<string, unknown> = {}
  const styles: Record<string, unknown> = {}
  let schemaVersion = 0
  const children = meta.nodes.map((n, i) => {
    const raw = raws[i]
    if (n.rest && opts.source !== 'raw') {
      const entry = restEntry(json(files, n.rest), n.id)
      Object.assign(components, entry.components)
      Object.assign(componentSets, entry.componentSets)
      Object.assign(styles, entry.styles)
      if (typeof entry.schemaVersion === 'number') schemaVersion = entry.schemaVersion
      const doc = entry.document as FigmaNode
      augment(doc, indexRaw(raw), report)
      report.topLevel.push({ id: n.id, name: n.name, source: 'rest' })
      return doc
    }
    report.topLevel.push({ id: n.id, name: n.name, source: 'raw', restError: n.restError })
    const node = rawToRest(raw, undefined, ctx)
    const visit = (r: RawNode) => {
      if (r.type === 'COMPONENT') components[r.id] = { key: '', name: r.name, description: '' }
      for (const c of r.children ?? []) visit(c)
    }
    visit(raw)
    return node
  })
  report.estimatedLineHeights = ctx.estimated.size
  const bg = meta.page.backgroundColor
  const document: FigmaNode = {
    id: '0:0',
    name: 'Document',
    type: 'DOCUMENT',
    scrollBehavior: 'SCROLLS',
    children: [
      {
        id: meta.page.id,
        name: meta.page.name,
        type: 'CANVAS',
        scrollBehavior: 'SCROLLS',
        children,
        ...(bg ? { backgroundColor: { r: bg.r, g: bg.g, b: bg.b, a: 1 } } : {}),
      },
    ],
  }
  const file: PluginFile = {
    document,
    components,
    componentSets,
    schemaVersion,
    styles,
    name: meta.fileName,
    lastModified: opts.lastModified ?? meta.exportedAt.replace(/\.\d+Z$/, 'Z'),
    version: 'plugin',
    $source: {
      kind: 'plugin',
      plugin: meta.plugin,
      exportedAt: meta.exportedAt,
      scope: meta.scope,
      documentHash: documentHash(document),
      fromRest: report.topLevel.filter((t) => t.source === 'rest').length,
      fromRaw: report.topLevel.filter((t) => t.source === 'raw').length,
    },
  }
  return { file, report }
}

export function formatReport(meta: ExportMeta, report: ConversionReport): string[] {
  const lines: string[] = []
  const rest = report.topLevel.filter((t) => t.source === 'rest')
  const raw = report.topLevel.filter((t) => t.source === 'raw')
  lines.push(
    `Plugin export ${meta.exportedAt} (plugin ${meta.plugin}): page "${meta.page.name}" (${meta.page.id}), ` +
      `${meta.nodes.length} top-level nodes, ${meta.nodeCount} nodes, ${Math.round(meta.ms / 1000)} s in Figma`,
  )
  lines.push(
    `  ${rest.length} from JSON_REST_V1, ${raw.length} rebuilt from the plugin's properties`,
  )
  for (const t of raw)
    lines.push(`    rebuilt ${t.id} "${t.name}"${t.restError ? `: ${t.restError}` : ''}`)
  const list = (m: Record<string, number>) =>
    Object.entries(m)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ') || 'none'
  if (rest.length) {
    lines.push(`  Added to JSON_REST_V1 nodes from the plugin: ${list(report.added)}`)
    if (Object.keys(report.kept).length)
      lines.push(`  Already in JSON_REST_V1 (kept): ${list(report.kept)}`)
    if (report.unmatched.length)
      lines.push(
        `  ! ${report.unmatched.length} JSON_REST_V1 nodes have no plugin twin (no geometry): ${report.unmatched.slice(0, 8).join(', ')}`,
      )
  }
  if (report.estimatedLineHeights)
    lines.push(
      `  ! ${report.estimatedLineHeights} rebuilt texts in a font family no REST file knows: auto line height measured or 1.2`,
    )
  for (const [prop, e] of Object.entries(meta.propertyErrors))
    lines.push(`  ! the plugin couldn't read ${prop} on ${e.count} nodes: ${e.message}`)
  const shots = meta.screens.filter((s) => s.path).length
  lines.push(
    `  Screenshots: ${shots} of ${meta.screens.length}; images: ${meta.images.filter((i) => i.path).length} of ${meta.images.length}`,
  )
  for (const s of meta.screens.filter((s) => s.error))
    lines.push(`    ! screenshot ${s.id} "${s.name}": ${s.error}`)
  for (const i of meta.images.filter((i) => i.error))
    lines.push(`    ! image ${i.hash}: ${i.error}`)
  return lines
}

// --- Comparing two file JSONs (the REST/plugin cross-check) ---------------------------------

/** The node fields the export reads (scripts/figma/*.ts), compared by compareFiles. */
export const COMPARED_KEYS = [
  'type',
  'name',
  'visible',
  'absoluteBoundingBox',
  'relativeTransform',
  'size',
  'fills',
  'strokes',
  'strokeWeight',
  'strokeAlign',
  'strokeDashes',
  'individualStrokeWeights',
  'cornerRadius',
  'rectangleCornerRadii',
  'clipsContent',
  'opacity',
  'blendMode',
  'isMask',
  'effects',
  'arcData',
  'componentId',
  'characters',
  'style',
  'fillGeometry',
  'strokeGeometry',
] as const

export interface KeyDiff {
  compared: number
  differ: number
  /** Differ only by more than rounding (numbers within 0.01, paths with numbers at 2 decimals). */
  differBeyondRounding: number
  examples: { id: string; a: string; b: string }[]
}

export interface Comparison {
  common: number
  onlyA: number
  onlyB: number
  keys: Record<string, KeyDiff>
}

function roundNumber(n: number, digits: number): number {
  return Number(n.toFixed(digits)) || 0
}

/** Rounds every number, including those inside geometry paths, for a tolerant comparison. */
function roundDeep(v: unknown, digits: number, key = ''): unknown {
  if (typeof v === 'number') return roundNumber(v, digits)
  if (typeof v === 'string' && key === 'path')
    return v.replace(/-?\d+\.?\d*(e[-+]?\d+)?/g, (n) => String(roundNumber(Number(n), digits)))
  if (Array.isArray(v)) return v.map((x) => roundDeep(x, digits, key))
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v).sort())
      out[k] = roundDeep((v as Record<string, unknown>)[k], digits, k)
    return out
  }
  return v
}

/** REST omits some defaults; spell them out so a missing key and its default compare equal. */
function withDefaults(key: string, v: unknown): unknown {
  if (v !== undefined) return v
  if (key === 'visible') return true
  if (key === 'opacity') return 1
  if (key === 'isMask') return false
  if (
    ['fills', 'strokes', 'effects', 'strokeDashes', 'fillGeometry', 'strokeGeometry'].includes(key)
  )
    return []
  if (key === 'cornerRadius') return 0
  return undefined
}

/**
 * Compares the nodes two file JSONs share by id, field by field, for the fields the export reads.
 * Used to check the plugin's file against a REST one of the same design.
 */
export function compareFiles(a: FigmaNode, b: FigmaNode, examplesPerKey = 3): Comparison {
  const index = (root: FigmaNode) => {
    const m = new Map<string, FigmaNode>()
    const visit = (n: FigmaNode) => {
      m.set(n.id, n)
      for (const c of n.children ?? []) visit(c)
    }
    visit(root)
    return m
  }
  const ia = index(a)
  const ib = index(b)
  const keys: Record<string, KeyDiff> = {}
  let common = 0
  for (const [id, na] of ia) {
    const nb = ib.get(id)
    if (!nb || na.type === 'DOCUMENT' || na.type === 'CANVAS') continue
    common++
    for (const key of COMPARED_KEYS) {
      const va = withDefaults(key, na[key])
      const vb = withDefaults(key, nb[key])
      if (va === undefined && vb === undefined) continue
      const d = (keys[key] ??= { compared: 0, differ: 0, differBeyondRounding: 0, examples: [] })
      d.compared++
      const sa = JSON.stringify(roundDeep(va, 6))
      const sb = JSON.stringify(roundDeep(vb, 6))
      if (sa === sb) continue
      d.differ++
      if (JSON.stringify(roundDeep(va, 2)) !== JSON.stringify(roundDeep(vb, 2))) {
        d.differBeyondRounding++
        if (d.examples.length < examplesPerKey)
          d.examples.push({
            id,
            a: (sa ?? 'undefined').slice(0, 140),
            b: (sb ?? 'undefined').slice(0, 140),
          })
      }
    }
  }
  const only = (x: Map<string, FigmaNode>, y: Map<string, FigmaNode>) =>
    [...x.values()].filter((n) => !y.has(n.id) && n.type !== 'DOCUMENT' && n.type !== 'CANVAS')
      .length
  return { common, onlyA: only(ia, ib), onlyB: only(ib, ia), keys }
}

export function formatComparison(c: Comparison, labelA: string, labelB: string): string[] {
  const lines = [
    `Compared with ${labelA}: ${c.common} nodes in both, ${c.onlyA} only in ${labelA}, ${c.onlyB} only in ${labelB}`,
  ]
  const rows = Object.entries(c.keys).filter(([, d]) => d.differ > 0)
  if (rows.length === 0) {
    lines.push('  Every compared field matches.')
    return lines
  }
  for (const [key, d] of rows) {
    lines.push(
      `  ${key}: ${d.differ} of ${d.compared} differ` +
        (d.differBeyondRounding < d.differ ? ` (${d.differBeyondRounding} beyond rounding)` : ''),
    )
    for (const e of d.examples)
      lines.push(`    ${e.id}: ${e.a}\n    ${' '.repeat(e.id.length)}  ${e.b}`)
  }
  return lines
}
