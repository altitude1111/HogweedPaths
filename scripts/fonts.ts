// Copies the licensed display font into public/fonts/ for local dev and builds.
// The file is never committed (Frere-Jones licence: no font files in the repo); public/fonts/Constrictor-*
// is gitignored. Without fonts/ (a fresh clone, CI) this does nothing and the site falls back to
// Roboto Serif. The deploy writes the same file from a GitHub Actions secret instead.
// The file is copied as bought: never subset or converted (EULA 4.6).
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'

const name = 'Constrictor-XWideLight.woff2'
const source = `fonts/${name}`
const target = `public/fonts/${name}`

if (existsSync(source)) {
  mkdirSync('public/fonts', { recursive: true })
  copyFileSync(source, target)
  console.log(`Copied ${source} to ${target}.`)
} else {
  console.log(`No ${source}: the site will use Roboto Serif for display text.`)
}
