// Minimal Figma REST client for the export script.
//
// Rate limits (developers.figma.com/docs/rest-api/rate-limits, checked 2026-12-12):
// GET file, GET file nodes and GET image (render) are Tier 1. The limit depends on
// the plan the *file* lives in and on the token owner's seat:
//   Dev/Full seat:     10/min (Starter), 15/min (Professional), 20/min (Organization)
//   View/Collab seat:  "up to 20/month" on every plan (the page also mentions 6/month)
// The export is therefore written to use as few Tier 1 calls as possible (3 per run)
// and to cache every raw response, so post-processing can be rerun with --offline.

import { existsSync } from 'node:fs'

const API = 'https://api.figma.com'

export interface CallLog {
  path: string
  tier: 1 | 2 | 3
  ms: number
}

export const calls: CallLog[] = []

export function loadEnv(): { token: string; fileKey: string } {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local')
  const token = process.env.FIGMA_TOKEN?.trim()
  const fileKey = process.env.FIGMA_FILE_KEY?.trim()
  if (!token) throw new Error('FIGMA_TOKEN is not set (put it in .env.local, see .env.example)')
  if (!fileKey) throw new Error('FIGMA_FILE_KEY is not set (see .env.example)')
  return { token, fileKey }
}

export class RateLimitError extends Error {}

export async function figmaGet<T>(token: string, path: string, tier: 1 | 2 | 3): Promise<T> {
  const started = Date.now()
  const res = await fetch(API + path, { headers: { 'X-Figma-Token': token } })
  calls.push({ path: path.split('?')[0], tier, ms: Date.now() - started })
  if (res.status === 429) {
    const h = (name: string) => res.headers.get(name) ?? '?'
    throw new RateLimitError(
      `Figma rate limit hit on ${path.split('?')[0]} (tier ${tier}). ` +
        `Retry-After: ${h('retry-after')} s, plan: ${h('x-figma-plan-tier')}, ` +
        `limit type: ${h('x-figma-rate-limit-type')} (low = View/Collab seat, high = Dev/Full seat). ` +
        `Nothing was written. Rerun later, or use --offline to rebuild from the cache.`,
    )
  }
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Figma API ${res.status} on ${path.split('?')[0]}: ${body.slice(0, 500)}`)
  }
  return (await res.json()) as T
}

/** Download a rendered image from the URL the images endpoint returned (not rate limited). */
export async function download(url: string): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url)
    if (res.ok) return Buffer.from(await res.arrayBuffer())
    if (attempt >= 3) throw new Error(`Download failed (${res.status}): ${url}`)
    await new Promise((r) => setTimeout(r, 1000 * attempt))
  }
}

export function printCallSummary(): void {
  if (calls.length === 0) {
    console.log('Figma API calls: none (offline)')
    return
  }
  const t1 = calls.filter((c) => c.tier === 1).length
  console.log(`Figma API calls: ${calls.length} (Tier 1: ${t1})`)
  for (const c of calls) console.log(`  tier ${c.tier}  ${c.ms} ms  ${c.path}`)
}
