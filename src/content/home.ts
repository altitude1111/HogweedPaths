/*
 * Home page text and lists, copied from the Figma "home" frames (214:28275, humans signs open;
 * 214:28969, hogweed signs open). The sign legends are not here: the export reads them from
 * those frames into src/data/home-signs.json.
 * Illustration names refer to files in src/assets/svg/illustrations (generated).
 */
import homeSigns from '../data/home-signs.json'

/**
 * The landing gallery: the 4 circles as drawn under the header (365:29980), left to right, then
 * the 8 extra symbols (gallery-01…08). The strip drifts right, so the last symbol is the next
 * to come in on the left.
 */
export const gallery = [
  'gallery-home-1',
  'gallery-home-2',
  'gallery-home-3',
  'gallery-home-4',
  'gallery-08',
  'gallery-07',
  'gallery-06',
  'gallery-05',
  'gallery-04',
  'gallery-03',
  'gallery-02',
  'gallery-01',
]

/** Large green text. Its first line starts further in, as in the design. */
export const lead =
  '[1]Every cycle brings back the memory of a hogweed patch we cleaned. When we revisit a place ' +
  'where it was growing, we record a message with our memory in it. A memory of how it was part ' +
  'of this existence. We remember the soil the plant chose, how insects pollinated its flowers, ' +
  'where its seeds settled. Finally, we record how we felt about that patch. [2]Our feelings and ' +
  'perceptions have always been connected: it is part of us, and we are part of it. We are bound ' +
  'together on this land. We stay together here, both of us messy and broken — not broken beyond ' +
  'repair, just broken in a way that still lets us carry on. We are witnesses to hogweed’s life ' +
  'cycle, and hogweed is a witness to ours.'

/**
 * Body text, set in two columns. Figma splits it into two text boxes by hand and repeats the
 * first box's last line ("bridge builder’s hand.") at the top of the second; joined here.
 */
export const story =
  '[3] Sometimes we can hear their voices, hear how they speak to each other. They say that they ' +
  'know us. They say that they have answers. They say that we are reflections of each other. Some ' +
  'of us used to say that this ability was a result of our evolution. The evolution that brought ' +
  'us into symbiosis with other species. Some of us also need to know how it started. But we ' +
  'don’t know how hogweed came to settle here. The tale we inherited from our ancestors says that ' +
  'people brought hogweed to this land long ago, in the time of the last civilization, to feed ' +
  'cows, build fences, produce honey, and even cure diseases. We pass it on to our descendants as ' +
  'it was passed to us, but it has blurred with every telling, and we no longer know how much of ' +
  'it is true. It doesn’t feel like part of our lives or our memories. It feels as if hogweed was ' +
  'born here, as if it meant to make kin with us, as if it had always belonged to this place, to ' +
  'us, as we belong to it. [4] Last cycle it left a huge, painful wound on a bridge builder’s ' +
  'hand. We were frustrated that we had broken the rule, that we upset the balance, and we ' +
  'cleaned the patch. And we recorded a memory of that hogweed plant’s life: how it lived ' +
  'alongside us, how it spoke to us, and how it left a blister on a man’s hand. Usually, we clean ' +
  'a patch each cycle and revisit the place in the next one, leaving a message with a memory in ' +
  'it. But we have never been able to clean it entirely. Hogweed always comes back somewhere ' +
  'else, but it comes back, turning that place into a patch. And we build the paths. We think ' +
  'they are our paths, but they are not ours. They are hogweed paths. Maybe we are not supposed ' +
  'to exist in the same place. Then we would never mark the patches, build paths, or hurt each ' +
  'other. Maybe that way we would never ask ourselves what brought it to this place. But we never ' +
  'ask it out loud. We observe, mark, record memories, clean, and finally let it go.'

/** Small note at the bottom left of the text, under a small patch sign (373:8346). */
export const storyNote = {
  title: 'From Mothers’ stories',
  text:
    'One of us wrote the four reasons on a wall,\nin the order we heard them. By the next cycle, ' +
    'someone had added a fifth: to keep the children away from the river. Nobody knew who it was.',
}

/** One sign of a legend: positions in design pixels, from the generated home-signs.json. */
export interface Sign {
  caption: string
  /** Illustration file name. */
  illustration: string
  /** Top-left of the drawing: x from the page edge, y from the top of the open panel. */
  x: number
  y: number
  /** Centre of the caption, and the top of its text box. */
  captionX: number
  captionTop: number
}

export interface SignGroup {
  id: string
  /** The tile label, e.g. "hogweed signs". */
  title: string
  /** Top of the title's text box, in the tile and in the open panel. */
  titleTop: number
  /** Heights of the open panel and of the closed tile. */
  panelHeight: number
  closedHeight: number
  sections: { heading: string; top: number; signs: Sign[] }[]
}

/** Caption typos in the design, shown corrected (PLAN-v2.md, section 7). */
const captionFixes: Record<string, string> = {
  'groth status': 'Growth Status',
  'Contaminated Sol': 'Contaminated Soil',
  'Humus Rich Soil': 'Humus-Rich Soil',
}

/**
 * Wrong captions in the design that are spelt right, so they are keyed by the sign's drawing.
 * The dot after "Detour Recommended" repeats that caption; Recycling Point shares RP with
 * Recovering Patch, so it becomes RC (PLAN-v2.md, section 7). The map's "Rp-b1" labels follow in V5.
 */
const captionsByDrawing: Record<string, string> = {
  'sign-humans-detour-recommended-2': 'Observation Point',
  'sign-humans-recycling-point-rp': 'Recycling Point (RC)',
}

/** "Humans signs" and "Hogweed signs", in page order. Only one is drawn open in the design. */
export const signGroups: SignGroup[] = homeSigns.groups.map((group) => ({
  ...group,
  sections: group.sections.map((section) => ({
    ...section,
    signs: section.signs.map((sign) => ({
      ...sign,
      caption: captionsByDrawing[sign.illustration] ?? captionFixes[sign.caption] ?? sign.caption,
    })),
  })),
}))

/** Open when the page loads (the frame 214:28275, the first home frame). */
export const defaultSignGroup = 'humans'

/** The artifacts strip at the bottom: 2 rows of 4 cells, "A.NO 1" … "A.NO 8". */
export const homeArtifactCount = 8
