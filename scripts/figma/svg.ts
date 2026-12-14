// SVG optimisation for everything the export draws (scripts/figma/draw.ts): the map base
// layers, illustrations and strip signs.

import { optimize } from 'svgo'

export interface OptimizedSvg {
  svg: string
  /** Element count, a rough measure of drawing cost. */
  elements: number
}

export function optimizeSvg(svg: string, opts: { currentColor?: boolean } = {}): OptimizedSvg {
  const out = optimize(svg, {
    multipass: true,
    plugins: [
      'preset-default',
      ...(opts.currentColor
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
  return { svg: out, elements: (out.match(/<[a-zA-Z]/g) ?? []).length }
}
