/**
 * The Antimonea patch type: the Antimoneia sign (a leaf over a stem, in a circle) instead of a
 * ring with a dot, in the colour of the type. Traced from the 320 px sign
 * (src/assets/svg/illustrations/sign-humans-antimoneia-a.svg) as strokes, so its lines keep
 * the design's 2 px at every size, as in the "add a patch" palette (366:31585, 80 px).
 */
const BOX = 320
const LINES = [
  'M160 1 L221 91 H302.5 L160 233.5 L17.5 91 H99 Z', // leaf
  'M99 91 L160 156 L222 91', // vein
  'M160 1 V319', // stem
  'M19 235 H301', // ground
]

interface Props {
  /** Centre and diameter, in the units of the surrounding SVG. */
  x: number
  y: number
  d: number
  className?: string
}

export function AntimoneaSign({ x, y, d, className }: Props) {
  const scale = d / BOX
  return (
    <g
      className={className}
      transform={`translate(${x - d / 2} ${y - d / 2}) scale(${scale})`}
      fill="none"
      stroke="var(--patch-color)"
      strokeWidth={2 / scale}
      strokeLinejoin="round"
    >
      <circle cx={BOX / 2} cy={BOX / 2} r={BOX / 2 - 1 / scale} fill="transparent" />
      {LINES.map((line) => (
        <path key={line} d={line} />
      ))}
    </g>
  )
}
