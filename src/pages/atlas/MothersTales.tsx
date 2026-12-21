import { Fragment } from 'react'
import { Illustration } from '../../components/Illustration.tsx'
import { TileGrid } from '../../components/TileGrid.tsx'
import {
  biology,
  distribution,
  drawings,
  habitats,
  identity,
  impact,
  type Paragraph,
  pathways,
  photoSymbols,
  socialImpact,
  succession,
  taxonomy,
  taxonomySign,
} from '../../content/atlas.ts'
import s from './MothersTales.module.css'

/**
 * The open Mother's Tales section of the atlas (Figma 124:31067, y 1872–8836): large green text
 * and columns of small text in turn, with a row of photos and three bands of drawings between.
 */
export function MothersTales() {
  return (
    <div className={s.tales}>
      <div className={s.identity}>
        <span className={s.spacer} />
        <aside className={s.taxonomy} aria-label="Taxonomy">
          <Illustration name={taxonomySign} />
          <dl className={s.taxonomyList}>
            {taxonomy.map(({ term, value }) => (
              <div key={term}>
                <dt>{term}:</dt> <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
        <p className={s.lead}>{identity}</p>
      </div>

      <Columns paragraphs={distribution} className={s.distribution} />

      <TileGrid as="div" columns={3} rowHeight={548} className={s.photos}>
        {photoSymbols.map((name) => (
          <div key={name} className={s.photo}>
            <Illustration name={name} />
          </div>
        ))}
      </TileGrid>

      <div className={s.biology}>
        {biology.map((text) => (
          <p key={text.slice(0, 20)} className={s.lead}>
            {text}
          </p>
        ))}
      </div>

      <Columns paragraphs={habitats} className={s.habitats} />

      <Illustration name={drawings.circles} className={s.circles} />

      <p className={`${s.lead} ${s.pathways}`}>{pathways}</p>

      <Columns paragraphs={impact} className={s.impact} />

      <Illustration name={drawings.umbels} className={s.umbels} />

      <p className={`${s.lead} ${s.succession}`}>{succession}</p>

      <Columns paragraphs={socialImpact} className={s.socialImpact} />

      <Illustration name={drawings.leaves} className={s.leaves} />
    </div>
  )
}

/** Small text in CSS columns; a part's heading stays with the text that follows it. */
function Columns({ paragraphs, className }: { paragraphs: Paragraph[]; className: string }) {
  return (
    <div className={`${s.columns} ${className}`}>
      {paragraphs.map(({ heading, text }) => (
        <Fragment key={text.slice(0, 40)}>
          {heading && <h3 className={s.heading}>{heading}</h3>}
          <p className={s.paragraph}>{text}</p>
        </Fragment>
      ))}
    </div>
  )
}
