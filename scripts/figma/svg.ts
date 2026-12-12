// SVG post-processing: strip the interactive parts out of the map, and tidy icon and
// illustration SVGs. Figma's export is rendered with svg_include_node_id=true, so every
// element carries data-node-id and nodes can be removed by Figma id.

import { DOMParser, XMLSerializer, type Element as XmlElement } from '@xmldom/xmldom'
import { optimize } from 'svgo'

function parse(svg: string) {
  return new DOMParser().parseFromString(svg, 'image/svg+xml')
}

function elementsWithNodeId(root: XmlElement): Map<string, XmlElement[]> {
  const map = new Map<string, XmlElement[]>()
  const all = root.getElementsByTagName('*')
  for (let i = 0; i < all.length; i++) {
    const el = all[i]
    const id = el.getAttribute('data-node-id')
    if (!id) continue
    const list = map.get(id)
    if (list) list.push(el)
    else map.set(id, [el])
  }
  return map
}

function svgo(svg: string, currentColor: boolean): string {
  return optimize(svg, {
    multipass: true,
    plugins: [
      'preset-default',
      { name: 'removeAttrs', params: { attrs: ['data-node-id'] } },
      ...(currentColor
        ? [
            {
              name: 'convertWhiteToCurrentColor',
              fn: () => ({
                element: {
                  enter: (node: { attributes: Record<string, string> }) => {
                    for (const attr of ['fill', 'stroke']) {
                      const v = node.attributes[attr]?.toLowerCase()
                      if (v === 'white' || v === '#fff' || v === '#ffffff')
                        node.attributes[attr] = 'currentColor'
                    }
                  },
                },
              }),
            },
          ]
        : []),
    ],
  }).data
}

export interface MapSvgResult {
  svg: string
  elements: number
  notFound: string[]
}

/** Removes the given Figma nodes (patches, info boxes, unseen tiles) from the map SVG. */
export function processMapSvg(svg: string, opts: { remove: string[] }): MapSvgResult {
  const doc = parse(svg)
  const root = doc.documentElement as unknown as XmlElement
  const byId = elementsWithNodeId(root)
  const notFound: string[] = []
  for (const id of opts.remove) {
    const els = byId.get(id)
    if (!els) {
      notFound.push(id)
      continue
    }
    for (const el of els) el.parentNode?.removeChild(el)
  }
  const out = svgo(new XMLSerializer().serializeToString(doc), false)
  const elements = (out.match(/<[a-zA-Z]/g) ?? []).length
  return { svg: out, elements, notFound }
}

export function cleanAssetSvg(svg: string, opts: { currentColor: boolean }): string {
  return svgo(svg, opts.currentColor)
}
