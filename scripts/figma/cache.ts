// Where the export (scripts/figma-export.ts) and the plugin import (scripts/figma-import.ts)
// keep raw Figma data. Gitignored.

import { join } from 'node:path'

export const CACHE = '.figma-cache'
export const CACHE_FILE = join(CACHE, 'file.json')
/** Original image fills by hash, from the plugin export. */
export const CACHE_IMAGES = join(CACHE, 'images')

/**
 * Figma's `version` only changes when a version is saved; lastModified changes on every edit.
 * Screenshots are cached per edit, so key them on both.
 */
export function revisionOf(file: { version: string; lastModified: string }): string {
  return `${file.version}-${file.lastModified.replace(/[^0-9]/g, '')}`
}

/**
 * The cached 1x screenshot of a frame, for one revision of the file. The export uses the JPGs;
 * the plugin saves frames without an opaque background as PNG, next to them.
 */
export function screenshotPath(revision: string, id: string, ext: 'jpg' | 'png' = 'jpg'): string {
  return join(CACHE, 'renders', revision, ext, id.replace(/[^0-9a-z]+/gi, '-') + '.' + ext)
}
