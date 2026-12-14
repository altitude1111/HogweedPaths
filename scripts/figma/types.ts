// The subset of the Figma REST node format that the export reads.

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Color {
  r: number
  g: number
  b: number
  a: number
}

export interface Paint {
  type: string
  visible?: boolean
  blendMode?: string
  opacity?: number
  color?: Color
}

export interface TypeStyle {
  fontFamily: string
  fontPostScriptName?: string | null
  fontWeight: number
  fontSize: number
  italic?: boolean
  letterSpacing: number
  lineHeightPx: number
  lineHeightPercentFontSize?: number
  lineHeightUnit?: string
  textCase?: string
  textAlignHorizontal?: string
}

export interface FigmaNode {
  id: string
  name: string
  type: string
  visible?: boolean
  children?: FigmaNode[]
  absoluteBoundingBox?: Rect | null
  fills?: Paint[]
  strokes?: Paint[]
  strokeWeight?: number
  cornerRadius?: number
  clipsContent?: boolean
  characters?: string
  style?: TypeStyle
  [key: string]: unknown
}

export interface FigmaFile {
  name: string
  version: string
  lastModified: string
  document: FigmaNode
}

export function walk(
  node: FigmaNode,
  visit: (n: FigmaNode, parent?: FigmaNode) => boolean | void,
  parent?: FigmaNode,
): void {
  // Returning false from visit skips the node's children.
  if (visit(node, parent) === false) return
  for (const child of node.children ?? []) walk(child, visit, node)
}

export function indexNodes(root: FigmaNode): Map<string, FigmaNode> {
  const index = new Map<string, FigmaNode>()
  walk(root, (n) => {
    index.set(n.id, n)
  })
  return index
}

export function countNodes(node: FigmaNode): number {
  let count = 0
  walk(node, () => {
    count++
  })
  return count
}

export function visiblePaints(paints: Paint[] | undefined): Paint[] {
  return (paints ?? []).filter((p) => p.visible !== false)
}

export function solidHex(paint: Paint | undefined): string | undefined {
  if (!paint || paint.type !== 'SOLID' || !paint.color) return undefined
  const { r, g, b } = paint.color
  const hex =
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  const alpha = (paint.opacity ?? 1) * paint.color.a
  if (alpha >= 0.999) return hex
  return (
    hex +
    Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0')
  )
}
