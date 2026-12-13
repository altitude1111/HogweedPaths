import type { CSSProperties } from 'react'
import type { PatchKind } from './types.ts'

/** Colour of a patch type, as a style: rings, dots and swatches use var(--patch-color). */
export const patchColor = (kind: PatchKind) =>
  ({ '--patch-color': `var(--figma-color-patch-${kind})` }) as CSSProperties
