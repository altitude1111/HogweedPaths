import { paletteText as t } from '../content/map.ts'
import { AntimoneaSign } from './AntimoneaSign.tsx'
import { PATCH_DIAMETER, PATCH_KINDS, PATCH_SIZES } from './edit.ts'
import { patchColor } from './patchColor.ts'
import type { PatchKind, PatchSize } from './types.ts'
import s from './AddPatchPalette.module.css'

/** Width of the palette in the design, in px. */
export const PALETTE_WIDTH = 240

export interface PaletteChoice {
  size: PatchSize
  kind: PatchKind
}

interface Props {
  value: PaletteChoice
  onChange: (value: PaletteChoice) => void
}

/**
 * "Add a patch" mode: the side panel becomes a palette of the 3 patch sizes and 3 patch types,
 * two colours and the Antimonea sign (Figma "tools" 366:31571). The patch is placed by clicking
 * on the map.
 */
export function AddPatchPalette({ value, onChange }: Props) {
  return (
    <aside className={s.palette} aria-label={t.label}>
      <fieldset className={s.group}>
        <legend className="visually-hidden">{t.sizes}</legend>
        {PATCH_SIZES.map((size) => {
          const d = PATCH_DIAMETER[size]
          return (
            <label key={size} className={s.size}>
              <input
                type="radio"
                name="patch-size"
                className="visually-hidden"
                checked={value.size === size}
                onChange={() => onChange({ ...value, size })}
              />
              <svg className={s.icon} width={d} height={d} viewBox={`0 0 ${d} ${d}`}>
                <circle className={s.ring} cx={d / 2} cy={d / 2} r={d / 2 - 1} />
                <circle className={s.dot} cx={d / 2} cy={d / 2} r={d / 10} />
              </svg>
              <span className={s.sizeLabel}>{t.size[size]}</span>
            </label>
          )
        })}
      </fieldset>

      <fieldset className={`${s.group} ${s.kinds}`}>
        <legend className="visually-hidden">{t.kinds}</legend>
        {PATCH_KINDS.map((kind) => (
          <label key={kind} className={s.kind} title={t.kind[kind]} style={patchColor(kind)}>
            <input
              type="radio"
              name="patch-kind"
              className="visually-hidden"
              checked={value.kind === kind}
              onChange={() => onChange({ ...value, kind })}
            />
            {kind === 'antimonea' ? (
              <>
                <span className={`${s.swatch} ${s.signSwatch}`}>
                  <svg className={s.icon} width={80} height={80} viewBox="0 0 80 80">
                    <AntimoneaSign x={40} y={40} d={80} />
                  </svg>
                </span>
                <span className={s.sizeLabel}>{t.kind[kind]}</span>
              </>
            ) : (
              <>
                <span className={s.swatch} />
                <span className="visually-hidden">{t.kind[kind]}</span>
              </>
            )}
          </label>
        ))}
      </fieldset>

      <p className={s.hint}>{t.hint}</p>
    </aside>
  )
}
