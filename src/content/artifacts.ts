/*
 * Artifact cells, on the landing (8) and the artifacts page (24): "A.NO 1" … in reading order
 * (Figma 376:18054, 376:29328). Each cell's symbol shows on hover; there are 8 symbols
 * (376:20998), so cell n shows symbol ((n − 1) mod 8) + 1 (PLAN-v2.md, open question 6).
 */

export const artifactsPageCount = 24

/** "a.no 7", set in capitals. */
export const artifactLabel = (n: number) => `a.no ${n}`

/** The exported illustration of cell n's symbol. */
export const artifactSymbol = (n: number) => `artifact-symbol-${((n - 1) % 8) + 1}`
