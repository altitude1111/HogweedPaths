// Imports the zip saved by the Figma plugin (figma-plugin/), then runs the export offline.
// No Figma API call.
//
//   npm run figma:import -- <zip>                 unpack into .figma-cache/, run the export --offline
//   npm run figma:import -- <zip> --no-export     unpack only
//   npm run figma:import -- <zip> --only pages    the same, but the export leaves the map alone
//   npm run figma:import -- <zip> --raw           rebuild every node from the plugin's properties,
//                                                 ignoring JSON_REST_V1 (to check the fallback)
//   npm run figma:import -- <zip> --compare <file.json>
//                                                 compare with another file JSON (default: the
//                                                 newest REST file in .figma-cache/)
//
// A test run (the plugin's "Selected layers only") goes to .figma-cache/plugin-test/ and never
// replaces the cached file. See docs/research/R1-figma-export.md, "Plugin export".

import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { CACHE, CACHE_FILE, CACHE_IMAGES, revisionOf, screenshotPath } from './figma/cache.ts'
import {
  autoLineHeights,
  buildFile,
  compareFiles,
  formatComparison,
  formatReport,
  loadExport,
  type PluginFile,
} from './figma/plugin.ts'
import type { FigmaFile } from './figma/types.ts'
import { readZip } from './figma/zip.ts'

function usage(): never {
  console.error(
    'Usage: npm run figma:import -- <zip from the Figma plugin> [--no-export] [--only pages] [--raw] [--compare <file.json>]',
  )
  process.exit(1)
}

function writeFile(path: string, data: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
}

function readFile(path: string): FigmaFile & Partial<Pick<PluginFile, '$source'>> {
  return JSON.parse(readFileSync(path, 'utf8')) as FigmaFile & Partial<Pick<PluginFile, '$source'>>
}

/** REST copies of the file kept in the cache, newest first: the reference for the cross-check. */
function restReferences(): string[] {
  if (!existsSync(CACHE)) return []
  return readdirSync(CACHE)
    .filter((f) => /^file-rest-\d+\.json$/.test(f))
    .sort()
    .reverse()
    .map((f) => join(CACHE, f))
}

function main(): void {
  const flags = new Set<string>()
  const paths: string[] = []
  let compareWith: string | undefined
  let only: string | undefined
  const args = process.argv.slice(2)
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--only') {
      only = args[++i]
      if (!only) usage()
    } else if (args[i] === '--compare') {
      compareWith = args[++i]
      if (!compareWith) usage()
    } else if (args[i].startsWith('--')) flags.add(args[i])
    else paths.push(args[i])
  }
  const zipPath = paths[0]
  if (!zipPath || paths.length > 1) usage()

  const exp = loadExport(readZip(readFileSync(zipPath)))
  const { meta } = exp
  const test = meta.scope === 'selection'
  const target = test ? join(CACHE, 'plugin-test', 'file.json') : CACHE_FILE

  const previous = existsSync(target) ? readFile(target) : undefined
  // A file fetched from the REST API is kept as the reference before it's replaced.
  if (!test && previous && !previous.$source) {
    const keep = join(CACHE, `file-rest-${previous.lastModified.replace(/[^0-9]/g, '')}.json`)
    if (!existsSync(keep)) {
      copyFileSync(target, keep)
      console.log(`Kept the REST file as ${keep}`)
    }
  }
  const reference = compareWith ?? restReferences()[0]
  const other = reference ? readFile(reference) : undefined

  const { file, report } = buildFile(exp, {
    source: flags.has('--raw') ? 'raw' : 'auto',
    lineHeights: other ? autoLineHeights(other.document) : undefined,
  })
  // An unchanged design keeps its lastModified, so re-importing it changes no generated file.
  if (previous?.$source?.documentHash === file.$source.documentHash) {
    file.lastModified = previous.lastModified
    console.log(`Design unchanged since the last import: last modified stays ${file.lastModified}`)
  }

  for (const line of formatReport(meta, report)) console.log(line)

  if (reference && other) {
    const comparison = compareFiles(other.document, file.document)
    console.log('')
    for (const line of formatComparison(comparison, basename(reference), 'the plugin export'))
      console.log(line)
    if (!compareWith)
      console.log(
        `  (${reference} is from ${other.lastModified}: differences can be design changes made since.)`,
      )
  }

  writeFile(target, JSON.stringify(file))
  console.log('')
  console.log(`Wrote ${target} (last modified ${file.lastModified})`)

  const revision = revisionOf(file)
  let shots = 0
  for (const s of meta.screens) {
    if (!s.path) continue
    const ext = s.path.endsWith('.png') ? 'png' : 'jpg'
    writeFile(screenshotPath(revision, s.id, ext), exp.files.get(s.path)!)
    shots++
  }
  let images = 0
  for (const i of meta.images) {
    if (!i.path) continue
    writeFile(join(CACHE_IMAGES, basename(i.path)), exp.files.get(i.path)!)
    images++
  }
  console.log(
    `Wrote ${shots} screenshots (${join(CACHE, 'renders', revision)}) and ${images} images (${CACHE_IMAGES})`,
  )

  if (test) {
    console.log('Test run (selected layers only): the cached file and the export are left alone.')
    return
  }
  if (flags.has('--no-export')) return
  console.log('')
  console.log('Running the export offline...')
  const run = spawnSync(
    process.execPath,
    ['scripts/figma-export.ts', '--offline', ...(only ? ['--only', only] : [])],
    {
      stdio: 'inherit',
    },
  )
  process.exitCode = run.status ?? 1
}

main()
