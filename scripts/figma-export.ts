// Exports the Hogweed Paths design from Figma into committed, generated files.
//
//   npm run figma:import -- <zip>         the usual way: the Figma plugin's export (figma-plugin/),
//                                         unpacked into .figma-cache/, then this script --offline
//   npm run figma:export                  fetch the file from Figma, then generate everything
//   npm run figma:export -- --offline     regenerate from .figma-cache/ only (no API calls)
//   npm run figma:export -- --reuse-file  use the cached file; only try the screenshots again
//   npm run figma:export -- --no-screens  don't ask for page screenshots
//   npm run figma:export -- --only pages  everything but the map: public/map/*, the patch
//                                         geometry and the map's node JSON stay as committed
//                                         (also with --offline: the import passes it through)
//
// API cost: 1 Tier 1 call (GET file, with vector geometry), plus 1 optional render call for the
// page screenshots. Every SVG (map base layers, illustrations, strip signs) is drawn here from
// the file JSON (scripts/figma/draw.ts), because Figma's render endpoint can be rate limited
// for days (429 with Retry-After ≈ 81 h on 2026-12-14). If the screenshots can't be rendered,
// the export says why and keeps the committed ones.
// See scripts/figma/api.ts for the rate limits and docs/research/R1-figma-export.md.
//
// Every output in OUT below is generated. Never edit one by hand: rerun the export.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { download, figmaGet, loadEnv, printCallSummary, RateLimitError } from './figma/api.ts'
import { CACHE_FILE, revisionOf, screenshotPath } from './figma/cache.ts'
import { drawSvg } from './figma/draw.ts'
import { LegendError, readLegend, signRoot, slug } from './figma/legend.ts'
import {
  designedTileStrip,
  designedVariants,
  hogweedMap,
  type SymbolKind,
} from './figma/hogweed.ts'
import {
  assignIds,
  type PatchGeometry,
  type PatchKind,
  isActivePatch,
  pinsFromLabels,
  scanMap,
} from './figma/patches.ts'
import { formatStats } from './figma/soil.ts'
import { optimizeSvg } from './figma/svg.ts'
import {
  buildTokens,
  colorOf,
  colorInventory,
  textStyleInventory,
  type TokenConfig,
} from './figma/tokens.ts'
import { countNodes, type FigmaFile, type FigmaNode, indexNodes, type Rect } from './figma/types.ts'

interface FrameRef {
  id: string
  slug: string
  route?: string
}
interface AssetRef {
  id: string
  name: string
}
interface LegendRef {
  /** The home frame that shows this sign group open. */
  frame: string
  group: string
}
interface Config {
  page: string
  pages: FrameRef[]
  /** Frames that aren't pages (symbol sets, components): node JSON and screenshot only. */
  frames: FrameRef[]
  homeLegends: LegendRef[]
  map: { id: string }
  /** Component sets whose hogweed variant draws a map tile in the hogweed view. */
  hogweedMap: { componentSets: string[] }
  ignoredTopLevel: string[]
  illustrations: AssetRef[]
  tokens: TokenConfig
}

const OUT = {
  manifest: 'design/figma/manifest.json',
  nodes: 'design/figma/nodes',
  screens: 'design/figma/screens',
  textStyles: 'design/figma/text-styles.json',
  colors: 'design/figma/colors.json',
  baseSvg: 'public/map/base.svg',
  hogweedSvg: 'public/map/hogweed.svg',
  geometry: 'src/data/patches.geometry.json',
  illustrations: 'src/assets/svg/illustrations',
  homeSigns: 'src/data/home-signs.json',
  tokens: 'src/styles/tokens.css',
}

const argv = process.argv.slice(2)
const args = new Set(argv)
const offline = args.has('--offline')
const reuseFile = args.has('--reuse-file')
const noScreens = args.has('--no-screens') || offline
const only = args.has('--only') ? argv[argv.indexOf('--only') + 1] : undefined
if (only !== undefined && only !== 'pages') {
  console.error(`--only takes "pages", not ${JSON.stringify(only)}`)
  process.exit(1)
}
/** Leave the map alone: its base layers, patch geometry and node JSON stay as committed. */
const pagesOnly = only === 'pages'

/** The committed node file that only the map export writes. */
const MAP_NODE_FILES = ['the-whole-map.json']

function writeFile(path: string, data: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
}

function readJson<T>(path: string): T | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : undefined
}

function hash(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex').slice(0, 12)
}

/** Replaces a generated folder's files with a new set, so assets removed from the config disappear. */
function writeFolder(dir: string, files: Map<string, string | Buffer>): void {
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) if (!files.has(f)) rmSync(join(dir, f))
  }
  for (const [name, data] of files) writeFile(join(dir, name), data)
}

// --- Node JSON pruning -----------------------------------------------------------------
// The committed node JSON is for reading and diffing, so drop keys that never matter here,
// including the vector geometry the SVG writer reads from the cached file.

const NOISE_KEYS = new Set([
  'interactions',
  'scrollBehavior',
  'exportSettings',
  'constraints',
  'absoluteRenderBounds',
  'layoutAlign',
  'layoutGrow',
  'layoutSizingHorizontal',
  'layoutSizingVertical',
  'componentPropertyReferences',
  'boundVariables',
  'lineTypes',
  'lineIndentations',
  'characterStyleOverrides',
  'fillGeometry',
  'strokeGeometry',
  'vectorNetwork',
  'relativeTransform',
  'size',
  'complexStrokeProperties',
  'targetAspectRatio',
  'preserveRatio',
])

/** A node's JSON without its id and position, to see whether an instance child was overridden. */
function content(value: unknown): string {
  return JSON.stringify(value, (k, v) =>
    k === 'id' || k === 'absoluteBoundingBox' || NOISE_KEYS.has(k) ? undefined : v,
  )
}

/**
 * An instance of the map's sector A component, inside a map page frame. It copies the component,
 * so keep only the children whose content differs from it (overrides), to avoid committing the
 * sector four times.
 */
function stubInstance(inst: FigmaNode, component: FigmaNode): unknown {
  const original = new Map((component.children ?? []).map((c) => [c.id, c]))
  const changed = (inst.children ?? []).filter((c) => {
    const twin = original.get(c.id.split(';').pop()!)
    return !twin || content(c) !== content(twin)
  })
  return {
    id: inst.id,
    name: inst.name,
    type: inst.type,
    componentId: inst.componentId,
    absoluteBoundingBox: prune(inst.absoluteBoundingBox, NO_DEDUPE),
    $omitted: `instance of the map's component ${component.id} (${countNodes(inst)} nodes); only the children that differ from it are kept`,
    children: prune(changed, NO_DEDUPE),
  }
}

interface Dedupe {
  /** Components that live in the map, by id: their instances are stubbed. */
  components: Map<string, FigmaNode>
  /** Map tiles by content: an identical copy elsewhere is stubbed. */
  tiles: Map<string, FigmaNode>
}

const NO_DEDUPE: Dedupe = { components: new Map(), tiles: new Map() }

/** Tile-sized frames (and larger): the only ones worth checking for copies. */
function tileSized(n: FigmaNode): boolean {
  const b = n.absoluteBoundingBox
  return n.type === 'FRAME' && !!b && b.width >= 1919 && b.height >= 959 && !!n.children?.length
}

function contentHash(n: FigmaNode): string {
  return hash(content(n))
}

/** Registers tiles in order: the first of several identical copies is the one committed in full. */
function registerTiles(nodes: FigmaNode[], dedupe: Dedupe): void {
  for (const n of nodes) {
    if (!tileSized(n)) continue
    const h = contentHash(n)
    if (!dedupe.tiles.has(h)) dedupe.tiles.set(h, n)
  }
}

function prune(value: unknown, dedupe: Dedupe): unknown {
  if (typeof value === 'number') return Math.round(value * 100) / 100
  if (Array.isArray(value)) return value.map((v) => prune(v, dedupe))
  if (value && typeof value === 'object') {
    const node = value as FigmaNode
    if (node.type === 'INSTANCE' && typeof node.componentId === 'string') {
      const component = dedupe.components.get(node.componentId)
      if (component) return stubInstance(node, component)
    }
    if (tileSized(node)) {
      const twin = dedupe.tiles.get(contentHash(node))
      if (twin && twin.id !== node.id)
        return {
          id: node.id,
          name: node.name,
          type: node.type,
          absoluteBoundingBox: prune(node.absoluteBoundingBox, NO_DEDUPE),
          $omitted: `identical to ${twin.id} "${twin.name}" (${countNodes(node)} nodes)`,
        }
    }
    // A hidden layer is kept, but not what's inside it (the artifact cells each hide a whole
    // 1920 px grid).
    const hidden = node.visible === false && !!node.children?.length
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (NOISE_KEYS.has(k)) continue
      if (hidden && k === 'children') {
        out.$omitted = `hidden, ${countNodes(node) - 1} nodes inside`
        continue
      }
      if (k === 'blendMode' && (v === 'PASS_THROUGH' || v === 'NORMAL')) continue
      if (Array.isArray(v) && v.length === 0) continue
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) continue
      out[k] = prune(v, dedupe)
    }
    return out
  }
  return value
}

// --- Screenshots (optional) ----------------------------------------------------------------

/**
 * Page screenshots at 1×, for side-by-side checks. The only render call left, so it may fail
 * (rate limits) without stopping the export: then the committed screenshots are kept.
 */
async function screenshots(
  token: string,
  fileKey: string,
  revision: string,
  frames: FrameRef[],
): Promise<Map<string, Buffer> | string> {
  // The plugin saves frames without an opaque background as PNG; the render endpoint gives JPG.
  const png = (id: string) => screenshotPath(revision, id, 'png')
  const file = (id: string) => (existsSync(png(id)) ? png(id) : screenshotPath(revision, id))
  const need = frames.filter((f) => !existsSync(file(f.id)))
  if (need.length > 0) {
    if (noScreens) return 'not asked for (--no-screens or --offline)'
    try {
      const ids = need.map((f) => f.id).join(',')
      const res = await figmaGet<{ err: string | null; images: Record<string, string | null> }>(
        token,
        `/v1/images/${fileKey}?ids=${encodeURIComponent(ids)}&format=jpg&scale=1`,
        1,
      )
      if (res.err) return `Figma render error: ${res.err}`
      await Promise.all(
        need.map(async (f) => {
          const url = res.images[f.id]
          if (url) writeFile(file(f.id), await download(url))
        }),
      )
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
  }
  const out = new Map<string, Buffer>()
  for (const f of frames) {
    const path = file(f.id)
    if (existsSync(path)) out.set(f.slug + path.slice(path.lastIndexOf('.')), readFileSync(path))
  }
  if (out.size < frames.length) return 'Figma did not render every frame'
  return out
}

// --- Change summary ----------------------------------------------------------------------

interface Manifest {
  fileKey: string
  fileName: string
  version: string
  lastModified: string
  frames: {
    id: string
    slug: string
    name: string
    width: number
    height: number
    nodes: number
    hash: string
  }[]
  assets: Record<string, string>
  patchCount: number
  unlistedTopLevel: { id: string; name: string; type: string }[]
}

function summarize(
  prev: Manifest | undefined,
  next: Manifest,
  prevPatches: PatchGeometry[],
  patches: PatchGeometry[],
): string[] {
  const lines: string[] = []
  if (!prev) {
    lines.push(
      `First export: ${next.frames.length} frames, ${Object.keys(next.assets).length} assets, ${next.patchCount} patches.`,
    )
    return lines
  }
  lines.push(
    prev.lastModified === next.lastModified
      ? `Figma file unchanged (last modified ${next.lastModified}).`
      : `Figma file changed: ${prev.lastModified} -> ${next.lastModified}.`,
  )
  const before = new Map(prev.frames.map((f) => [f.id, f]))
  const after = new Map(next.frames.map((f) => [f.id, f]))
  for (const f of next.frames) {
    const p = before.get(f.id)
    if (!p) lines.push(`  + frame ${f.slug} (${f.id}) added`)
    else if (p.hash !== f.hash) {
      const size =
        p.width !== f.width || p.height !== f.height
          ? `, ${p.width}x${p.height} -> ${f.width}x${f.height}`
          : ''
      lines.push(`  ~ frame ${f.slug} changed (${p.nodes} -> ${f.nodes} nodes${size})`)
    }
  }
  for (const f of prev.frames)
    if (!after.has(f.id)) lines.push(`  - frame ${f.slug} (${f.id}) removed`)
  for (const [name, h] of Object.entries(next.assets)) {
    if (!(name in prev.assets)) lines.push(`  + asset ${name}`)
    else if (prev.assets[name] !== h) lines.push(`  ~ asset ${name} changed`)
  }
  for (const name of Object.keys(prev.assets))
    if (!(name in next.assets)) lines.push(`  - asset ${name}`)

  const old = new Map(prevPatches.map((p) => [p.id, p]))
  const now = new Map(patches.map((p) => [p.id, p]))
  const added = patches.filter((p) => !old.has(p.id))
  const removed = prevPatches.filter((p) => !now.has(p.id))
  const changed = patches.filter((p) => {
    const o = old.get(p.id)
    return (
      o &&
      (o.x !== p.x ||
        o.y !== p.y ||
        o.size !== p.size ||
        o.status !== p.status ||
        o.kind !== p.kind)
    )
  })
  lines.push(
    `Patches: ${prev.patchCount} -> ${next.patchCount}` +
      ` (${added.length} added, ${removed.length} removed, ${changed.length} moved or changed)`,
  )
  const list = (label: string, ps: PatchGeometry[]) => {
    if (ps.length)
      lines.push(
        `  ${label}: ${ps
          .slice(0, 20)
          .map((p) => p.id)
          .join(', ')}${ps.length > 20 ? ', ...' : ''}`,
      )
  }
  list('added', added)
  list('removed', removed)
  list('changed', changed)
  for (const u of next.unlistedTopLevel) {
    if (!prev.unlistedTopLevel.some((p) => p.id === u.id))
      lines.push(`  ! new unlisted top-level node: ${u.type} "${u.name}" (${u.id})`)
  }
  return lines
}

// --- The map (steps 4-6 of main) ------------------------------------------------------------

/**
 * Text on the map that isn't a place label and can't be seen: wholly outside a frame that clips
 * it (sector I's forest holds "oak trees alley" 259 units left of the forest since 2026-12-20).
 * The base layer is an <image>, which can't draw text, so these are left out, with a warning.
 * Any other text still stops the export.
 */
function hiddenTexts(scan: ReturnType<typeof scanMap>, warnings: string[]): string[] {
  const skip = new Set([...scan.labels.map((l) => l.figmaId), ...scan.infoBoxIds])
  const ids: string[] = []
  const apart = (a: Rect, b: Rect) =>
    a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height
  for (const t of scan.tiles) {
    const visit = (n: FigmaNode, clip: Rect) => {
      if (n.visible === false || skip.has(n.id)) return
      const b = n.absoluteBoundingBox
      if (n.type === 'TEXT' && b && apart(b, clip)) {
        ids.push(n.id)
        warnings.push(
          `text "${n.characters}" (${n.id}) in sector ${t.sector} lies outside the frame that clips it: left out of the map`,
        )
        return
      }
      const inner = n.clipsContent && b ? b : clip
      for (const c of n.children ?? []) visit(c, inner)
    }
    visit(t.node, t.node.absoluteBoundingBox!)
  }
  return ids
}

/** Patches, place labels and both base layers. Skipped with --only pages. */
function buildMap(
  config: Config,
  index: Map<string, FigmaNode>,
  mapNode: FigmaNode,
  hogweedSets: FigmaNode[],
  warnings: string[],
) {
  // 4. Patches and place labels.
  const kindColors: Record<string, PatchKind> = {}
  for (const [token, ref] of Object.entries(config.tokens.colors)) {
    const m = /^patch-(white|yellow|antimonea)$/.exec(token)
    const hex = colorOf(ref, index)?.slice(0, 7).toLowerCase()
    if (m && hex) kindColors[hex] = m[1] as PatchKind
  }
  const scan = scanMap(mapNode, kindColors)
  const prevGeometry = readJson<{ patches: PatchGeometry[] }>(OUT.geometry)
  const prevPatches = prevGeometry?.patches ?? []
  const pins = pinsFromLabels(scan.labels, scan.patches)
  const ids = assignIds(scan.patches, prevPatches, pins)
  const patches = ids.patches
  warnings.push(...ids.warnings)

  // 5. Humans base layer: the whole map without patches, info boxes, labels and unseen tiles.
  const humansSkip = new Set([
    ...scan.patches.map((p) => p.figmaId),
    ...scan.infoBoxIds,
    ...scan.labels.map((l) => l.figmaId),
    ...scan.skippedTiles.map((t) => t.id),
    ...hiddenTexts(scan, warnings),
  ])
  const base = optimizeSvg(
    drawSvg(mapNode, { text: 'error', skip: (n) => humansSkip.has(n.id) }).svg,
  )

  // 6. Hogweed base layer: designer tiles where they exist, generated ones elsewhere.
  const designed = designedVariants(scan.tiles, hogweedSets)
  const hogweedSkip = new Set(humansSkip)
  const designedReport: string[] = []
  for (const d of designed) {
    const origin = d.node.absoluteBoundingBox!
    for (const id of designedTileStrip(d.node, origin)) hogweedSkip.add(id)
    // The React patch layer draws the humans map's patches in both views: check they match.
    const drawn: { x: number; y: number; d: number }[] = []
    const visit = (n: FigmaNode) => {
      if (n.visible === false) return
      if (isActivePatch(n)) {
        const b = n.absoluteBoundingBox!
        drawn.push({
          x: d.x + b.x - origin.x + b.width / 2,
          y: d.y + b.y - origin.y + b.height / 2,
          d: b.width,
        })
        return
      }
      for (const c of n.children ?? []) visit(c)
    }
    visit(d.node)
    const inSector = patches.filter(
      (p) =>
        p.status === 'active' && p.x >= d.x && p.x < d.x + 1920 && p.y >= d.y && p.y < d.y + 960,
    )
    const same = (a: { x: number; y: number; d: number }, b: { x: number; y: number; d: number }) =>
      Math.abs(a.x - b.x) <= 4 && Math.abs(a.y - b.y) <= 4 && Math.abs(a.d - b.d) <= 4
    const onlyHogweed = drawn.filter((a) => !inSector.some((p) => same(a, p)))
    const onlyHumans = inSector.filter((p) => !drawn.some((a) => same(a, p)))
    designedReport.push(
      `${d.node.id} at (${d.x}, ${d.y}): ${d.dots} soil dots, ${drawn.length} patches` +
        (onlyHumans.length
          ? `; not in it but on the humans map: ${onlyHumans.map((p) => p.id).join(', ')}`
          : '') +
        (onlyHogweed.length
          ? `; only in it: ${onlyHogweed.map((p) => `(${Math.round(p.x)}, ${Math.round(p.y)})`).join(', ')}`
          : ''),
    )
  }
  const hogweed = hogweedMap(mapNode, scan.tiles, designed)
  // Tuning check (PLAN.md, Phase 7): the generator run on every sector the designer drew,
  // from the humans tile, next to the designer's own soil. Only printed, never drawn.
  const tuning = hogweedMap(mapNode, scan.tiles, []).sectors.filter((s) =>
    hogweed.sectors.some((d) => d.source === 'designer' && d.sector === s.sector),
  )
  const hogweedSvg = optimizeSvg(
    drawSvg(hogweed.root, { text: 'error', skip: (n) => hogweedSkip.has(n.id) }).svg,
  )

  return { scan, ids, patches, prevPatches, base, hogweed, hogweedSvg, designedReport, tuning }
}

// --- Main --------------------------------------------------------------------------------

async function main(): Promise<void> {
  const config = readJson<Config>('scripts/figma-frames.json')!
  const env = offline ? { token: '', fileKey: process.env.FIGMA_FILE_KEY ?? '' } : loadEnv()
  const warnings: string[] = []

  // 1. The whole file with vector geometry, one call.
  let file: FigmaFile
  if (offline || reuseFile) {
    if (!existsSync(CACHE_FILE))
      throw new Error(
        '.figma-cache/file.json does not exist yet: import a plugin export (npm run figma:import -- <zip>) or run without --offline/--reuse-file first',
      )
    file = readJson<FigmaFile>(CACHE_FILE)!
    console.log(`Using cached file version ${file.version} (${file.lastModified})`)
  } else {
    console.log('Fetching the Figma file...')
    file = await figmaGet<FigmaFile>(env.token, `/v1/files/${env.fileKey}?geometry=paths`, 1)
    writeFile(CACHE_FILE, JSON.stringify(file))
  }
  const revision = revisionOf(file)
  const fileKey = env.fileKey || readJson<Manifest>(OUT.manifest)?.fileKey || ''
  const index = indexNodes(file.document)

  // 2. Check every configured id still exists. Illustrations are allowed to be gone: their
  //    committed file is kept.
  //    With --only pages the map's ids aren't needed (the map moves in PLAN-v2 V5).
  const listed = [
    ...config.pages.map((p) => ({ id: p.id, what: `page ${p.slug}` })),
    ...config.frames.map((f) => ({ id: f.id, what: `frame ${f.slug}` })),
    ...(pagesOnly
      ? []
      : [
          { id: config.map.id, what: 'map' },
          ...config.hogweedMap.componentSets.map((id) => ({ id, what: 'hogweed map variants' })),
        ]),
    ...Object.entries(config.tokens.colors).flatMap(([k, v]) =>
      'node' in v ? [{ id: v.node, what: `color token ${k}` }] : [],
    ),
    ...Object.entries(config.tokens.text).map(([k, v]) => ({ id: v, what: `text token ${k}` })),
  ]
  const missing = listed.filter((l) => !index.has(l.id))
  if (missing.length) {
    console.error('These node ids from scripts/figma-frames.json are no longer in the Figma file:')
    for (const m of missing) console.error(`  ${m.id}  (${m.what})`)
    console.error(
      'Find the new ids (layer names are printed by the frame list below) and update the config.',
    )
    const page = index.get(config.page)
    for (const c of page?.children ?? []) console.error(`  ${c.id}  ${c.type}  "${c.name}"`)
    process.exitCode = 1
    return
  }
  if ((file.document.children ?? []).every((p) => !p.children?.some((c) => c.fillGeometry))) {
    throw new Error(
      'The cached file has no vector geometry. Rerun without --offline/--reuse-file to fetch it again.',
    )
  }
  const page = index.get(config.page)!
  const known = new Set([
    ...config.pages.map((p) => p.id),
    ...config.frames.map((f) => f.id),
    config.map.id,
    ...config.hogweedMap.componentSets,
    ...config.ignoredTopLevel,
  ])
  const unlistedTopLevel = (page.children ?? [])
    .filter((c) => !known.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, type: c.type }))

  // 3. Node JSON for each frame. Instances of a map sector component are stubbed: one that
  //    lives in the map, or in a component set on the page (sector A since 2026-12-20).
  const prevManifest = readJson<Manifest>(OUT.manifest)
  const mapNode = index.get(config.map.id)
  const hogweedSets = config.hogweedMap.componentSets.flatMap((id) => index.get(id) ?? [])
  const frames: { ref: FrameRef; node: FigmaNode }[] = [
    ...config.pages.map((ref) => ({ ref, node: index.get(ref.id)! })),
    ...config.frames.map((ref) => ({ ref, node: index.get(ref.id)! })),
  ]
  if (!pagesOnly) frames.push({ ref: { id: config.map.id, slug: 'the-whole-map' }, node: mapNode! })
  const componentSets = (page.children ?? []).filter((c) => c.type === 'COMPONENT_SET')
  const dedupe: Dedupe = {
    components: new Map(
      [...(mapNode?.children ?? []), ...componentSets.flatMap((s) => s.children ?? [])]
        .filter((c) => c.type === 'COMPONENT')
        .map((c) => [c.id, c]),
    ),
    tiles: new Map(),
  }
  if (!pagesOnly) registerTiles(mapNode!.children ?? [], dedupe)
  const nodeFiles = new Map<string, string>()
  const manifestFrames: Manifest['frames'] = []
  if (pagesOnly) {
    // The map's node JSON and manifest entries stay as committed.
    for (const name of MAP_NODE_FILES) {
      const path = join(OUT.nodes, name)
      if (existsSync(path)) nodeFiles.set(name, readFileSync(path, 'utf8'))
    }
    for (const f of prevManifest?.frames ?? [])
      if (MAP_NODE_FILES.includes(f.slug + '.json')) manifestFrames.push(f)
  }
  for (const { ref, node } of frames) {
    const json = JSON.stringify(prune(node, dedupe), null, 1) + '\n'
    nodeFiles.set(ref.slug + '.json', json)
    const b = node.absoluteBoundingBox!
    manifestFrames.push({
      id: ref.id,
      slug: ref.slug,
      name: node.name,
      width: Math.round(b.width),
      height: Math.round(b.height),
      nodes: countNodes(node),
      hash: hash(json),
    })
  }

  // 4-6. The map: patches, labels, both base layers.
  const map = pagesOnly ? undefined : buildMap(config, index, mapNode!, hogweedSets, warnings)
  const prevGeometry = readJson<{ patches: PatchGeometry[] }>(OUT.geometry)
  const prevPatches = prevGeometry?.patches ?? []
  const patches = map?.patches ?? prevPatches

  // 7. Illustrations and strip signs, drawn from the file. A node that no longer exists keeps
  //    its committed file, so the pages built from it keep working.
  const illustrationFiles = new Map<string, string>()
  const assets: Record<string, string> = map
    ? { 'map/base.svg': hash(map.base.svg), 'map/hogweed.svg': hash(map.hogweedSvg.svg) }
    : Object.fromEntries(
        Object.entries(prevManifest?.assets ?? {}).filter(([name]) => name.startsWith('map/')),
      )
  const keptIllustrations: string[] = []
  for (const a of config.illustrations) {
    const node = index.get(a.id)
    const path = join(OUT.illustrations, a.name + '.svg')
    let svg: string
    if (node) {
      svg = optimizeSvg(drawSvg(node, { text: 'svg' }).svg).svg
    } else if (existsSync(path)) {
      svg = readFileSync(path, 'utf8')
      keptIllustrations.push(a.name)
    } else {
      throw new Error(`Illustration ${a.name}: node ${a.id} is gone and no committed file exists`)
    }
    illustrationFiles.set(a.name + '.svg', svg)
    assets['illustrations/' + a.name + '.svg'] = hash(svg)
  }

  // 7b. The home sign legends: every sign under its caption, read from the open panel of each
  //     home frame (scripts/figma/legend.ts). The signs go into the illustrations folder.
  //     If a frame can't be read (its layout changed), home-signs.json and every committed sign
  //     drawing stay as they are, with a warning, until legend.ts is fixed.
  const signFiles = new Map<string, string>()
  const readLegends = () =>
    config.homeLegends.map((ref) => {
      const legend = readLegend(index.get(ref.frame)!)
      const used = new Set<string>()
      const { panel } = legend
      const sections = legend.sections.map((sec) => ({
        heading: sec.heading,
        top: sec.box.y - panel.y,
        signs: sec.signs.map((sign) => {
          let name = `sign-${ref.group}-${slug(sign.caption)}`
          for (let i = 2; used.has(name); i++) name = `sign-${ref.group}-${slug(sign.caption)}-${i}`
          used.add(name)
          const svg = optimizeSvg(drawSvg(signRoot(sign), { text: 'svg' }).svg).svg
          if (illustrationFiles.has(name + '.svg'))
            throw new Error(`Sign ${name} clashes with an illustration`)
          signFiles.set(name + '.svg', svg)
          return {
            caption: sign.caption,
            illustration: name,
            x: sign.box.x,
            y: sign.box.y - panel.y,
            captionX: Math.round((sign.captionBox.x + sign.captionBox.width / 2) * 10) / 10,
            captionTop: Math.round(sign.captionBox.y - panel.y),
          }
        }),
      }))
      return {
        id: ref.group,
        frame: ref.frame,
        title: legend.title,
        titleTop: Math.round(legend.titleBox.y - panel.y),
        panelHeight: Math.round(panel.height),
        closedHeight: Math.round(legend.closedHeight),
        sections,
      }
    })
  let legends: ReturnType<typeof readLegends> | undefined
  try {
    legends = readLegends()
  } catch (err) {
    if (!(err instanceof LegendError)) throw err
    warnings.push(
      `home signs kept as committed (home-signs.json and the sign-* drawings): ${err.message}. Fix scripts/figma/legend.ts for the new layout (PLAN-v2 V2).`,
    )
    signFiles.clear()
    for (const f of existsSync(OUT.illustrations) ? readdirSync(OUT.illustrations) : [])
      if (f.startsWith('sign-')) signFiles.set(f, readFileSync(join(OUT.illustrations, f), 'utf8'))
  }
  for (const [name, svg] of signFiles) {
    illustrationFiles.set(name, svg)
    assets['illustrations/' + name] = hash(svg)
  }

  // 8. Screenshots (optional).
  const shots = await screenshots(env.token, fileKey, revision, [...config.pages, ...config.frames])

  // 9. Tokens and inventories.
  const pageNodes = [...config.pages, ...config.frames].map((p) => index.get(p.id)!)
  const tokens = buildTokens(config.tokens, index, file)
  for (const [name, ref] of Object.entries(config.tokens.colors))
    if ('value' in ref)
      warnings.push(`colour token ${name} is a fixed value (${ref.value}): ${ref.gone}`)
  const textStyles = textStyleInventory(pageNodes)
  const colors = colorInventory([...pageNodes, ...(mapNode ? [mapNode] : [])])

  // 10. Write everything.
  const geometry = map && {
    $comment:
      'Generated by scripts/figma-export.ts. Do not edit: hand-written patch content goes in patches.content.json.',
    source: {
      fileKey,
      version: file.version,
      lastModified: file.lastModified,
      mapNode: config.map.id,
    },
    map: { width: map.scan.width, height: map.scan.height },
    sectors: map.scan.tiles.map((t) => ({
      sector: t.sector,
      zone: t.zone,
      x: Math.round(t.x),
      y: Math.round(t.y),
      width: Math.round(t.node.absoluteBoundingBox!.width),
      height: Math.round(t.node.absoluteBoundingBox!.height),
    })),
    patches,
    // Place labels on the map. patchId marks a label that names a patch ("p5").
    labels: map.scan.labels.map(({ pinsPatch, ...l }) => ({
      ...l,
      ...(pinsPatch ? { patchId: patches.find((p) => p.figmaId === pinsPatch)?.id } : {}),
    })),
  }
  const manifest: Manifest = {
    fileKey,
    fileName: file.name,
    version: file.version,
    lastModified: file.lastModified,
    frames: manifestFrames,
    assets,
    patchCount: patches.length,
    unlistedTopLevel,
  }
  const summary = summarize(prevManifest, manifest, prevPatches, patches)

  writeFolder(OUT.nodes, nodeFiles)
  if (typeof shots !== 'string') writeFolder(OUT.screens, shots)
  writeFolder(OUT.illustrations, illustrationFiles)
  if (map) {
    writeFile(OUT.baseSvg, map.base.svg)
    writeFile(OUT.hogweedSvg, map.hogweedSvg.svg)
    writeFile(OUT.geometry, JSON.stringify(geometry, null, 2) + '\n')
  }
  if (legends)
    writeFile(
      OUT.homeSigns,
      JSON.stringify(
        {
          $comment:
            'Generated by scripts/figma-export.ts (scripts/figma/legend.ts). Do not edit. Design pixels: x from the frame edge, y from the top of the open signs panel.',
          source: { fileKey, version: file.version, lastModified: file.lastModified },
          groups: legends,
        },
        null,
        2,
      ) + '\n',
    )
  writeFile(OUT.tokens, tokens)
  writeFile(OUT.textStyles, JSON.stringify(textStyles, null, 2) + '\n')
  writeFile(OUT.colors, JSON.stringify(colors, null, 2) + '\n')
  writeFile(OUT.manifest, JSON.stringify(manifest, null, 2) + '\n')

  // 11. Report.
  console.log('')
  for (const line of summary) console.log(line)
  if (map) {
    const counts = { active: 0, cleaned: 0 } as Record<string, number>
    for (const p of patches) counts[p.status]++
    const c = map.ids.counts
    console.log(
      `Map: ${map.scan.tiles.length} sectors, ${patches.length} patches (${counts.active} active, ${counts.cleaned} cleaned), ` +
        `${map.scan.labels.length} place labels, base.svg ${(map.base.svg.length / 1024).toFixed(0)} KB, ${map.base.elements} elements`,
    )
    console.log(
      `  Patch ids: ${c.node} kept by node id, ${c.position} kept by position, ${c.new} new` +
        (c.name || c.label ? `, ${c.name} from layer names, ${c.label} from map labels` : ''),
    )
    for (const t of map.scan.skippedTiles)
      console.log(`  skipped tile ${t.name} (${t.id}): ${t.reason}`)
    console.log(
      `Hogweed map: hogweed.svg ${(map.hogweedSvg.svg.length / 1024).toFixed(0)} KB, ${map.hogweedSvg.elements} elements`,
    )
    for (const s of map.hogweed.sectors) {
      if (s.source === 'designer') {
        console.log(`  ${s.sector}: drawn by the designer`)
      } else {
        const k = s.census!.counts
        const n = (kind: SymbolKind) => k[kind] ?? 0
        console.log(
          `  ${s.sector}: generated (${n('facility')} facilities -> obstruction squares, ` +
            `${n('biomass or water')} biomass/water areas, ${n('agricultural area')} agricultural areas -> nutrient-rich, ` +
            `${n('infertile patch')} infertile -> dried; removed ${n('cleaned patch')} cleaned patches, ` +
            `${n('biodiversity recovery') + n('biodiversity loss')} biodiversity signs, ${n('observation spot')} observation spots, ` +
            `${n('hogweed path')} paths, ${n('place label')} labels)`,
        )
      }
      console.log(`    soil: ${formatStats(s.soil)}`)
    }
    for (const line of map.designedReport) console.log(`  designer tile ${line}`)
    for (const s of map.tuning)
      console.log(
        `  soil check, ${s.sector} generated from the humans tile (not used): ${formatStats(s.soil)}`,
      )
  } else {
    console.log('Map: left as committed (--only pages)')
  }
  for (const l of legends ?? [])
    console.log(
      `Home signs, ${l.id} (frame ${l.frame}): ` +
        l.sections.map((sec) => `${sec.heading} ${sec.signs.length}`).join(', ') +
        `; panel ${l.panelHeight} px`,
    )
  if (keptIllustrations.length)
    warnings.push(
      `${keptIllustrations.length} illustrations kept as committed: their nodes are gone from Figma (${keptIllustrations.join(', ')})`,
    )
  if (typeof shots === 'string')
    warnings.push(`page screenshots not updated (${shots}); the committed ones were kept`)
  for (const w of warnings) console.log(`  ! ${w}`)
  if (unlistedTopLevel.length) {
    console.log(
      `Unlisted top-level nodes on page "${page.name}" (add to pages or ignoredTopLevel in scripts/figma-frames.json):`,
    )
    for (const u of unlistedTopLevel) console.log(`  ${u.id}  ${u.type}  "${u.name}"`)
  }
  const contentFile = readJson<Record<string, unknown>>('src/data/patches.content.json')
  if (contentFile) {
    const all = new Set(patches.map((p) => p.id))
    const orphans = Object.keys(contentFile).filter((k) => !k.startsWith('$') && !all.has(k))
    if (orphans.length)
      console.log(
        `  ! patches.content.json has content for patches that no longer exist: ${orphans.join(', ')}`,
      )
  }
  printCallSummary()
}

main().catch((err: unknown) => {
  if (err instanceof RateLimitError) console.error(err.message)
  else console.error(err)
  printCallSummary()
  process.exitCode = 1
})
