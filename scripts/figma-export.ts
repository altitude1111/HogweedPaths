// Exports the Hogweed Paths design from Figma into committed, generated files.
//
//   npm run figma:export               fetch from Figma, then generate everything
//   npm run figma:export -- --offline  regenerate from .figma-cache/ only (no API calls)
//   npm run figma:export -- --force    render images again even if the file is unchanged
//   npm run figma:export -- --reuse-file  skip GET file and use the cached copy, but render
//                                         anything missing (saves a call when rate limited)
//
// API cost: 1 Tier 1 call (GET file) plus 2 render calls (SVG, screenshots). Renders are
// cached per file revision (last-modified time), so a rerun against an unchanged file
// costs one call.
// See scripts/figma/api.ts for the rate limits and docs/research/R1-figma-export.md.
//
// Every output in OUT below is generated. Never edit one by hand: rerun the export.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { download, figmaGet, loadEnv, printCallSummary, RateLimitError } from './figma/api.ts'
import {
  assignIds,
  type MapLabel,
  type PatchGeometry,
  type PatchKind,
  pinsFromLabels,
  readDesignLabels,
  scanMap,
  viewportTiles,
} from './figma/patches.ts'
import { cleanAssetSvg, processMapSvg } from './figma/svg.ts'
import {
  buildTokens,
  colorInventory,
  textStyleInventory,
  type TokenConfig,
} from './figma/tokens.ts'
import { countNodes, type FigmaFile, type FigmaNode, indexNodes, solidHex } from './figma/types.ts'

interface FrameRef {
  id: string
  slug: string
  route?: string
}
interface AssetRef {
  id: string
  name: string
}
interface Config {
  page: string
  pages: FrameRef[]
  map: { id: string; designViewports: string[]; labelViewports: string[] }
  legend: { id: string }
  ignoredTopLevel: string[]
  icons: AssetRef[]
  illustrations: AssetRef[]
  tokens: TokenConfig
}

const CACHE = '.figma-cache'
const OUT = {
  manifest: 'design/figma/manifest.json',
  nodes: 'design/figma/nodes',
  screens: 'design/figma/screens',
  textStyles: 'design/figma/text-styles.json',
  colors: 'design/figma/colors.json',
  baseSvg: 'public/map/base.svg',
  geometry: 'src/data/patches.geometry.json',
  icons: 'src/assets/svg/icons',
  illustrations: 'src/assets/svg/illustrations',
  tokens: 'src/styles/tokens.css',
}

const args = new Set(process.argv.slice(2))
const offline = args.has('--offline')
const force = args.has('--force')
const reuseFile = args.has('--reuse-file')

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
// The committed node JSON is for reading and diffing, so drop keys that never matter here.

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
])

/** Children of a design-viewport tile, keyed so they can be matched to the whole-map tile. */
function childSignatures(tile: FigmaNode): Map<string, FigmaNode> {
  const o = tile.absoluteBoundingBox!
  const out = new Map<string, FigmaNode>()
  for (const c of tile.children ?? []) {
    const b = c.absoluteBoundingBox
    if (!b) continue
    const key = [
      c.type,
      c.name,
      Math.round(b.x - o.x),
      Math.round(b.y - o.y),
      Math.round(b.width),
      Math.round(b.height),
    ].join('|')
    out.set(key, c)
  }
  return out
}

/**
 * A design-viewport tile copies a tile of the whole map. Keep only the children that
 * the whole-map tile lacks (place labels, the add-patch palette), to avoid committing
 * the map three times.
 */
function stubTile(
  tile: FigmaNode,
  twin: FigmaNode | undefined,
  stubs: Map<string, FigmaNode>,
): unknown {
  const twinKeys = twin ? new Set(childSignatures(twin).keys()) : new Set<string>()
  const extra = [...childSignatures(tile)].filter(([k]) => !twinKeys.has(k)).map(([, c]) => c)
  return {
    id: tile.id,
    name: tile.name,
    type: tile.type,
    absoluteBoundingBox: prune(tile.absoluteBoundingBox, stubs),
    $omitted: `copy of whole-map tile ${twin?.id ?? '?'} (${countNodes(tile)} nodes); only the children that differ from it are kept`,
    children: prune(extra, stubs),
  }
}

function prune(value: unknown, stubs: Map<string, FigmaNode>): unknown {
  if (typeof value === 'number') return Math.round(value * 100) / 100
  if (Array.isArray(value)) return value.map((v) => prune(v, stubs))
  if (value && typeof value === 'object') {
    const node = value as FigmaNode
    if (typeof node.id === 'string' && stubs.has(node.id)) {
      return stubTile(node, stubs.get(node.id), new Map())
    }
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (NOISE_KEYS.has(k)) continue
      if (k === 'blendMode' && (v === 'PASS_THROUGH' || v === 'NORMAL')) continue
      if (Array.isArray(v) && v.length === 0) continue
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) continue
      out[k] = prune(v, stubs)
    }
    return out
  }
  return value
}

// --- Rendering ---------------------------------------------------------------------------

async function render(
  token: string,
  fileKey: string,
  revision: string,
  ids: string[],
  format: 'svg' | 'jpg',
  params: string,
): Promise<Map<string, Buffer>> {
  const dir = join(CACHE, 'renders', revision, format)
  const file = (id: string) => join(dir, id.replace(/[^0-9a-z]+/gi, '-') + '.' + format)
  const out = new Map<string, Buffer>()
  const need = force ? ids : ids.filter((id) => !existsSync(file(id)))
  if (need.length > 0) {
    if (offline)
      throw new Error(
        `--offline: no cached ${format} render for ${need.join(', ')} for revision ${revision}`,
      )
    const query = `ids=${encodeURIComponent(need.join(','))}&format=${format}&${params}`
    const res = await figmaGet<{ err: string | null; images: Record<string, string | null> }>(
      token,
      `/v1/images/${fileKey}?${query}`,
      1,
    )
    if (res.err) throw new Error(`Figma render error: ${res.err}`)
    const failed = need.filter((id) => !res.images[id])
    if (failed.length) throw new Error(`Figma could not render: ${failed.join(', ')}`)
    await Promise.all(
      need.map(async (id) => {
        writeFile(file(id), await download(res.images[id]!))
      }),
    )
  }
  for (const id of ids) out.set(id, readFileSync(file(id)))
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

  const old = new Map(prevPatches.map((p) => [p.figmaId, p]))
  const now = new Map(patches.map((p) => [p.figmaId, p]))
  const added = patches.filter((p) => !old.has(p.figmaId))
  const removed = prevPatches.filter((p) => !now.has(p.figmaId))
  const changed = patches.filter((p) => {
    const o = old.get(p.figmaId)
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

// --- Main --------------------------------------------------------------------------------

async function main(): Promise<void> {
  const config = readJson<Config>('scripts/figma-frames.json')!
  const env = offline ? { token: '', fileKey: process.env.FIGMA_FILE_KEY ?? '' } : loadEnv()

  // 1. The whole file, one call.
  let file: FigmaFile
  if (offline || reuseFile) {
    if (!existsSync(join(CACHE, 'file.json')))
      throw new Error(
        '.figma-cache/file.json does not exist yet: run without --offline/--reuse-file first',
      )
    file = readJson<FigmaFile>(join(CACHE, 'file.json'))!
    console.log(`Using cached file version ${file.version} (${file.lastModified})`)
  } else {
    console.log('Fetching the Figma file...')
    file = await figmaGet<FigmaFile>(env.token, `/v1/files/${env.fileKey}`, 1)
    writeFile(join(CACHE, 'file.json'), JSON.stringify(file))
  }
  // Figma's `version` only changes when a version is saved; lastModified changes on every
  // edit. Renders are cached per edit, so key them on both.
  const revision = `${file.version}-${file.lastModified.replace(/[^0-9]/g, '')}`
  const fileKey = env.fileKey || readJson<Manifest>(OUT.manifest)?.fileKey || ''
  const index = indexNodes(file.document)

  // 2. Check every configured id still exists.
  const listed = [
    ...config.pages.map((p) => ({ id: p.id, what: `page ${p.slug}` })),
    { id: config.map.id, what: 'map' },
    ...config.map.designViewports.map((id) => ({ id, what: 'map design viewport' })),
    ...config.map.labelViewports.map((id) => ({ id, what: 'map label viewport' })),
    { id: config.legend.id, what: 'legend' },
    ...config.icons.map((a) => ({ id: a.id, what: `icon ${a.name}` })),
    ...config.illustrations.map((a) => ({ id: a.id, what: `illustration ${a.name}` })),
    ...Object.entries(config.tokens.colors).map(([k, v]) => ({
      id: v.node,
      what: `color token ${k}`,
    })),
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
  const page = index.get(config.page)!
  const known = new Set([
    ...config.pages.map((p) => p.id),
    config.map.id,
    config.legend.id,
    ...config.ignoredTopLevel,
  ])
  const unlistedTopLevel = (page.children ?? [])
    .filter((c) => !known.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, type: c.type }))

  // 3. Node JSON for each frame.
  const frames: { ref: FrameRef; node: FigmaNode }[] = [
    ...config.pages.map((ref) => ({ ref, node: index.get(ref.id)! })),
    { ref: { id: config.map.id, slug: 'the-whole-map' }, node: index.get(config.map.id)! },
    { ref: { id: config.legend.id, slug: 'legend' }, node: index.get(config.legend.id)! },
  ]
  const mapNode = index.get(config.map.id)!
  const viewports = config.map.designViewports.map((id) => index.get(id)!)
  // Each viewport tile maps to the whole-map tile with the same name and position.
  // Duplicates (two "right up" tiles) are paired in layer order.
  const stubs = new Map<string, FigmaNode>()
  const tileKey = (n: FigmaNode, parent: FigmaNode) => {
    const b = n.absoluteBoundingBox!
    const o = parent.absoluteBoundingBox!
    return `${n.name}|${Math.round(b.x - o.x)}|${Math.round(b.y - o.y)}`
  }
  for (const v of viewports) {
    const used = new Map<string, number>()
    for (const t of viewportTiles(v, mapNode)) {
      const key = tileKey(t, v)
      const twins = (mapNode.children ?? []).filter(
        (m) => m.absoluteBoundingBox && tileKey(m, mapNode) === key,
      )
      const i = used.get(key) ?? 0
      used.set(key, i + 1)
      if (twins.length) stubs.set(t.id, twins[Math.min(i, twins.length - 1)])
    }
  }
  const nodeFiles = new Map<string, string>()
  const manifestFrames: Manifest['frames'] = []
  for (const { ref, node } of frames) {
    const json = JSON.stringify(prune(node, stubs), null, 1) + '\n'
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

  // 4. Patches.
  const kindColors: Record<string, PatchKind> = {}
  for (const [token, ref] of Object.entries(config.tokens.colors)) {
    const m = /^patch-(white|beige|mint|lavender)$/.exec(token)
    const node = index.get(ref.node)!
    const paint = (ref.paint === 'stroke' ? node.strokes : node.fills)?.find(
      (p) => p.visible !== false,
    )
    const hex = solidHex(paint)?.slice(0, 7)
    if (m && hex) kindColors[hex] = m[1] as PatchKind
  }
  const scan = scanMap(mapNode, kindColors)
  const prevGeometry = readJson<{ patches: PatchGeometry[] }>(OUT.geometry)
  const prevPatches = prevGeometry?.patches ?? []
  // Labels drawn on the design viewports; the same label may appear in several of them.
  const labels: MapLabel[] = []
  for (const v of config.map.labelViewports.map((id) => index.get(id)!)) {
    for (const l of readDesignLabels(v, mapNode)) {
      if (
        !labels.some((o) => o.text === l.text && Math.abs(o.x - l.x) < 2 && Math.abs(o.y - l.y) < 2)
      )
        labels.push(l)
    }
  }
  const pins = pinsFromLabels(labels, scan.patches)
  const { patches, warnings } = assignIds(
    scan.patches,
    new Map(prevPatches.map((p) => [p.figmaId, p.id])),
    pins,
  )

  // 5. Renders: SVG (map, icons, illustrations) and JPG screenshots, one call each.
  const svgIds = [
    config.map.id,
    ...config.icons.map((a) => a.id),
    ...config.illustrations.map((a) => a.id),
  ]
  const svgs = await render(
    env.token,
    fileKey,
    revision,
    svgIds,
    'svg',
    'svg_include_node_id=true&svg_outline_text=true&svg_simplify_stroke=true',
  )
  // No screenshot of the whole map: base.svg plus the patch data already show it.
  const shotFrames = frames.filter((f) => f.ref.id !== config.map.id)
  const screenIds = shotFrames.map((f) => f.ref.id)
  const screens = await render(env.token, fileKey, revision, screenIds, 'jpg', 'scale=1')

  const map = processMapSvg(svgs.get(config.map.id)!.toString('utf8'), {
    remove: [
      ...scan.patches.map((p) => p.figmaId),
      ...scan.infoBoxIds,
      // Tiles outside the frame are already clipped out of Figma's render.
      ...scan.skippedTiles.filter((t) => !t.reason.startsWith('outside')).map((t) => t.id),
    ],
  })
  const iconFiles = new Map<string, string>()
  for (const a of config.icons)
    iconFiles.set(
      a.name + '.svg',
      cleanAssetSvg(svgs.get(a.id)!.toString('utf8'), { currentColor: true }),
    )
  const illustrationFiles = new Map<string, string>()
  for (const a of config.illustrations)
    illustrationFiles.set(
      a.name + '.svg',
      cleanAssetSvg(svgs.get(a.id)!.toString('utf8'), { currentColor: false }),
    )
  const screenFiles = new Map<string, Buffer>()
  for (const f of shotFrames) screenFiles.set(f.ref.slug + '.jpg', screens.get(f.ref.id)!)

  // 6. Tokens and inventories.
  const pageNodes = config.pages.map((p) => index.get(p.id)!)
  const tokens = buildTokens(config.tokens, index, file)
  const textStyles = textStyleInventory([...pageNodes, index.get(config.legend.id)!])
  const colors = colorInventory([
    ...pageNodes,
    index.get(config.map.id)!,
    index.get(config.legend.id)!,
  ])

  // 7. Write everything.
  const geometry = {
    $comment:
      'Generated by scripts/figma-export.ts. Do not edit: hand-written patch content goes in patches.content.json.',
    source: {
      fileKey,
      version: file.version,
      lastModified: file.lastModified,
      mapNode: config.map.id,
    },
    map: { width: scan.width, height: scan.height },
    sectors: scan.tiles.map((t) => ({
      sector: t.sector,
      zone: t.zone,
      x: Math.round(t.x),
      y: Math.round(t.y),
      width: Math.round(t.node.absoluteBoundingBox!.width),
      height: Math.round(t.node.absoluteBoundingBox!.height),
    })),
    patches,
    // Place labels drawn in the map page design. patchId marks a label that names a patch.
    labels: labels.map(({ pinsPatch, ...l }) => ({
      ...l,
      ...(pinsPatch ? { patchId: patches.find((p) => p.figmaId === pinsPatch)?.id } : {}),
    })),
  }
  const assets: Record<string, string> = { 'map/base.svg': hash(map.svg) }
  for (const [n, d] of iconFiles) assets['icons/' + n] = hash(d)
  for (const [n, d] of illustrationFiles) assets['illustrations/' + n] = hash(d)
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
  const prevManifest = readJson<Manifest>(OUT.manifest)
  const summary = summarize(prevManifest, manifest, prevPatches, patches)

  writeFolder(OUT.nodes, nodeFiles)
  writeFolder(OUT.screens, screenFiles)
  writeFolder(OUT.icons, iconFiles)
  writeFolder(OUT.illustrations, illustrationFiles)
  writeFile(OUT.baseSvg, map.svg)
  writeFile(OUT.geometry, JSON.stringify(geometry, null, 2) + '\n')
  writeFile(OUT.tokens, tokens)
  writeFile(OUT.textStyles, JSON.stringify(textStyles, null, 2) + '\n')
  writeFile(OUT.colors, JSON.stringify(colors, null, 2) + '\n')
  writeFile(OUT.manifest, JSON.stringify(manifest, null, 2) + '\n')

  // 8. Report.
  console.log('')
  for (const line of summary) console.log(line)
  const counts = { active: 0, cleaned: 0 } as Record<string, number>
  for (const p of patches) counts[p.status]++
  console.log(
    `Map: ${scan.tiles.length} sectors, ${patches.length} patches (${counts.active} active, ${counts.cleaned} cleaned), base.svg ${(map.svg.length / 1024).toFixed(0)} KB, ${map.elements} elements`,
  )
  for (const t of scan.skippedTiles) console.log(`  skipped tile ${t.name} (${t.id}): ${t.reason}`)
  if (map.notFound.length)
    console.log(
      `  ! ${map.notFound.length} ids to strip were not found in the SVG: ${map.notFound.slice(0, 10).join(', ')}`,
    )
  for (const w of warnings) console.log(`  ! ${w}`)
  if (unlistedTopLevel.length) {
    console.log(
      `Unlisted top-level nodes on page "${page.name}" (add to pages or ignoredTopLevel in scripts/figma-frames.json):`,
    )
    for (const u of unlistedTopLevel) console.log(`  ${u.id}  ${u.type}  "${u.name}"`)
  }
  const content = readJson<Record<string, unknown>>('src/data/patches.content.json')
  if (content) {
    const ids = new Set(patches.map((p) => p.id))
    const orphans = Object.keys(content).filter((k) => !k.startsWith('$') && !ids.has(k))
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
