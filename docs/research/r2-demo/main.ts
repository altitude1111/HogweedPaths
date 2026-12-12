// Throwaway demo for research spike R2. Not part of the site build.
// Five ways to render the map base layer, all with the same d3-zoom setup and patch layer.
import { select } from 'd3-selection'
import { interpolateZoom } from 'd3-interpolate'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from 'd3-zoom'
import geometry from '../../../src/data/patches.geometry.json'

const MODES = ['inline', 'image', 'raster', 'css', 'css-layer'] as const
type Mode = (typeof MODES)[number]

const params = new URLSearchParams(location.search)
const mode: Mode = MODES.includes(params.get('mode') as Mode)
  ? (params.get('mode') as Mode)
  : 'inline'
const patchCount = Number(params.get('patches') ?? geometry.patches.length)
const rasterScale = Number(params.get('scale') ?? 2)

const NS = 'http://www.w3.org/2000/svg'
const BASE_URL = `${import.meta.env.BASE_URL}map/base.svg`
const MAP_W = geometry.map.width
const MAP_H = geometry.map.height
const t0 = performance.now()

const viewport = document.getElementById('viewport') as HTMLDivElement
// ?vw=&vh= shrink the map viewport, e.g. to fit a DPR 2 run on a 2560 px screen.
if (params.get('vw')) viewport.style.width = `${params.get('vw')}px`
if (params.get('vh')) viewport.style.height = `${params.get('vh')}px`
const VW = viewport.clientWidth
const VH = viewport.clientHeight
const K_MIN = Math.min(VW / MAP_W, VH / MAP_H) // whole map visible
const K_MAX = 4

function svgEl<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, name)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
  return el
}

// ---- Patch layer: the real 181 patches, repeated with offsets for stress runs ----
function buildPatches(parent: SVGElement) {
  const src = geometry.patches
  for (let i = 0; i < patchCount; i++) {
    const p = src[i % src.length]
    const copy = Math.floor(i / src.length)
    const x = (p.x + copy * 137) % MAP_W
    const y = (p.y + copy * 89) % MAP_H
    const g = svgEl('g', { class: 'patch', 'data-id': copy ? `${p.id}-${copy}` : p.id })
    if (p.status === 'active') {
      g.append(svgEl('circle', { class: 'ring', cx: x, cy: y, r: p.d / 2 - 1 }))
      g.append(svgEl('circle', { class: 'dot', cx: x, cy: y, r: p.d / 10 }))
    } else {
      g.append(svgEl('circle', { class: 'dot', cx: x, cy: y, r: p.d / 2 }))
    }
    parent.append(g)
  }
  for (const l of geometry.labels) {
    const t = svgEl('text', { class: 'label', x: l.x, y: l.y, 'text-anchor': 'middle' })
    t.setAttribute('dominant-baseline', 'central')
    t.textContent = l.text
    parent.append(t)
  }
  parent.addEventListener('click', (e) => {
    const g = (e.target as Element).closest('.patch')
    if (!g) return
    parent.querySelector('.patch.selected')?.classList.remove('selected')
    g.classList.add('selected')
    document.getElementById('selected')!.textContent = g.getAttribute('data-id')
  })
}

function loaded(el: SVGImageElement | HTMLImageElement) {
  return new Promise<void>((resolve, reject) => {
    el.addEventListener('load', () => resolve(), { once: true })
    el.addEventListener('error', () => reject(new Error(`failed to load ${BASE_URL}`)), {
      once: true,
    })
  })
}

async function rasterUrl(scale: number) {
  const img = new Image()
  img.src = BASE_URL
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(MAP_W * scale)
  canvas.height = Math.round(MAP_H * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'))
  return { url: URL.createObjectURL(blob), bytes: blob.size }
}

// ---- Build the chosen mode; returns how to apply a zoom transform ----
type Apply = (t: ZoomTransform) => void
let extra = ''
let onZoomStart = () => {}
let onZoomEnd = () => {}
// zoom.transform fires start/end on every call; the benchmark drives the layer itself.
let inBench = false

async function build(): Promise<Apply> {
  if (mode === 'css' || mode === 'css-layer') {
    const world = document.createElement('div')
    world.className = 'world'
    world.style.width = `${MAP_W}px`
    world.style.height = `${MAP_H}px`
    const img = document.createElement('img')
    img.width = MAP_W
    img.height = MAP_H
    img.alt = ''
    img.src = BASE_URL
    const svg = svgEl('svg', { width: MAP_W, height: MAP_H, viewBox: `0 0 ${MAP_W} ${MAP_H}` })
    buildPatches(svg)
    world.append(img, svg)
    viewport.prepend(world)
    await loaded(img)
    if (mode === 'css-layer') {
      // GPU layer only while a gesture runs; dropping it at the end re-rasterises sharply.
      onZoomStart = () => world.classList.add('layer')
      onZoomEnd = () => world.classList.remove('layer')
    }
    return (t) => {
      world.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.k})`
    }
  }

  const svg = svgEl('svg', { width: VW, height: VH })
  const world = svgEl('g')
  svg.append(world)
  viewport.prepend(svg)

  if (mode === 'inline') {
    const text = await (await fetch(BASE_URL)).text()
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
    const base = svgEl('g')
    // Ids inside base.svg (clip paths, masks) stay unique: there is only one copy on the page.
    for (const child of Array.from(doc.documentElement.childNodes)) {
      base.append(document.importNode(child, true))
    }
    world.append(base)
    extra = `${base.querySelectorAll('*').length} base nodes`
  } else {
    const image = svgEl('image', { width: MAP_W, height: MAP_H, preserveAspectRatio: 'none' })
    if (mode === 'raster') {
      const { url, bytes } = await rasterUrl(rasterScale)
      image.setAttribute('href', url)
      extra = `raster ${rasterScale}x, PNG ${(bytes / 1e6).toFixed(1)} MB`
    } else {
      image.setAttribute('href', BASE_URL)
    }
    world.append(image)
    await loaded(image)
  }
  const patches = svgEl('g')
  buildPatches(patches)
  world.append(patches)
  return (t) => world.setAttribute('transform', t.toString())
}

// ---- Rolling fps meter ----
function startFpsMeter() {
  const out = document.getElementById('fps')!
  let frames = 0
  let last = performance.now()
  const tick = (now: number) => {
    frames++
    if (now - last >= 500) {
      out.textContent = `${Math.round((frames * 1000) / (now - last))} fps`
      frames = 0
      last = now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function nextFrame() {
  return new Promise<number>((r) => requestAnimationFrame(r))
}

/** Runs step(i) once per frame for n frames and returns the frame-to-frame intervals. */
async function measure(n: number, step: (i: number) => void) {
  const deltas: number[] = []
  let last = await nextFrame()
  for (let i = 0; i < n; i++) {
    step(i)
    const now = await nextFrame()
    deltas.push(now - last)
    last = now
  }
  return deltas
}

function stats(deltas: number[], refresh: number) {
  const s = [...deltas].sort((a, b) => a - b)
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]
  const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length
  const r = (v: number) => Math.round(v * 10) / 10
  return {
    fps: Math.round(1000 / mean),
    p50: r(q(0.5)),
    p95: r(q(0.95)),
    max: r(s[s.length - 1]),
    // A frame counts as janky when it took longer than 1.5 display refreshes.
    jankPct: r((100 * deltas.filter((d) => d > refresh * 1.5).length) / deltas.length),
    // Frames slower than 60 fps, whatever the display rate.
    slowPct: r((100 * deltas.filter((d) => d > 1000 / 55).length) / deltas.length),
  }
}

function gpuName() {
  const gl = document.createElement('canvas').getContext('webgl')
  const info = gl?.getExtension('WEBGL_debug_renderer_info')
  return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unknown'
}

async function main() {
  const apply = await build()
  const zoomer = zoom<HTMLDivElement, unknown>()
    .scaleExtent([K_MIN, K_MAX])
    .translateExtent([
      [0, 0],
      [MAP_W, MAP_H],
    ])
    .on('start', () => inBench || onZoomStart())
    .on('end', () => inBench || onZoomEnd())
    .on('zoom', (e: D3ZoomEvent<HTMLDivElement, unknown>) => {
      apply(e.transform)
      document.getElementById('zoom')!.textContent = `${(e.transform.k * 2).toFixed(2)}X`
    })
  const sel = select(viewport)
  // ?view=k,x,y starts at zoom k centred on map point (x, y), e.g. for sharpness checks.
  const [vk, vx, vy] = (params.get('view') ?? '').split(',').map(Number)
  const start = vk
    ? zoomIdentity.translate(VW / 2 - vx * vk, VH / 2 - vy * vk).scale(vk)
    : zoomIdentity
  sel.call(zoomer).call(zoomer.transform, start)

  await nextFrame()
  await nextFrame()
  const loadMs = Math.round(performance.now() - t0)
  const nodes = document.querySelectorAll('#viewport *').length
  document.getElementById('status')!.textContent =
    `${mode}: ready in ${loadMs} ms, ${nodes} DOM nodes${extra ? `, ${extra}` : ''}`
  startFpsMeter()

  // Each scenario drives d3-zoom once per frame, so it goes through the same code path as a drag.
  const setT = (k: number, x: number, y: number) =>
    sel.call(zoomer.transform, zoomIdentity.translate(x, y).scale(k))
  const centreOn = (k: number, mx: number, my: number) => setT(k, VW / 2 - mx * k, VH / 2 - my * k)

  const scenarios: Record<string, { n: number; start: () => void; step: (i: number) => void }> = {
    'pan 2X (design view)': {
      n: 240,
      start: () => setT(1, 0, 0),
      step: (i) => setT(1, -i * 16, -((i * 4) % 960)),
    },
    'pan 4X (close-up)': {
      n: 240,
      start: () => setT(2, 0, 0),
      step: (i) => setT(2, -i * 24, -((i * 8) % 1920)),
    },
    'pan 1X (overview)': {
      n: 240,
      start: () => setT(0.5, 0, 0),
      step: (i) => setT(0.5, -((i * 8) % 960), -((i * 2) % 480)),
    },
    'zoom sweep 1X..8X': {
      n: 300,
      start: () => centreOn(K_MIN, 2880, 960),
      step: (i) => {
        const phase = 1 - Math.abs(1 - (2 * i) / 300) // 0 → 1 → 0
        centreOn(K_MIN * Math.pow(K_MAX / K_MIN, phase), 2880, 960)
      },
    },
    'fly to patch': {
      n: 120,
      start: () => centreOn(K_MIN, 2880, 960),
      step: (i) => {
        const [x, y, w] = interpolateZoom([2880, 960, MAP_W], [560, 720, 480])(i / 119)
        centreOn(Math.min(K_MAX, Math.max(K_MIN, VW / w)), x, y)
      },
    },
  }

  async function bench() {
    const idle = await measure(60, () => {})
    const refresh = [...idle].sort((a, b) => a - b)[30]
    const results: Record<string, ReturnType<typeof stats>> = {}
    inBench = true
    for (const [name, s] of Object.entries(scenarios)) {
      s.start()
      await measure(30, () => {}) // let rasterisation settle
      onZoomStart()
      results[name] = stats(await measure(s.n, s.step), refresh)
      onZoomEnd()
    }
    sel.call(zoomer.transform, zoomIdentity)
    inBench = false
    return {
      mode,
      patches: patchCount,
      dpr: devicePixelRatio,
      viewport: `${VW}x${VH}`,
      refreshMs: Math.round(refresh * 10) / 10,
      gpu: gpuName(),
      loadMs,
      nodes,
      extra,
      ua: navigator.userAgent,
      results,
    }
  }

  document.getElementById('bench')!.addEventListener('click', async () => {
    const r = await bench()
    document.getElementById('results')!.textContent = JSON.stringify(r, null, 2)
  })

  // ?auto=<collector url>: run once, POST the result, go where the collector says next.
  const collector = params.get('auto')
  if (collector) {
    await new Promise((r) => setTimeout(r, 1000))
    const r = await bench()
    document.getElementById('results')!.textContent = JSON.stringify(r, null, 2)
    const res = await fetch(collector, { method: 'POST', body: JSON.stringify(r) })
    const { next } = (await res.json()) as { next: string | null }
    if (next) location.href = next
    else document.getElementById('status')!.textContent = 'all runs done'
  }
  return { bench }
}

const nav = document.getElementById('modes')!
for (const m of MODES) {
  const a = document.createElement('a')
  const q = new URLSearchParams(params)
  q.set('mode', m)
  a.href = `?${q}`
  a.textContent = m
  if (m === mode) a.setAttribute('aria-current', 'page')
  nav.append(a)
}

declare global {
  interface Window {
    r2: Promise<{ bench: () => Promise<unknown> }>
  }
}
window.r2 = main()
