/*
 * Home page text and lists, copied from the Figma "home" frames (214:28275, humans signs open;
 * 214:28969, hogweed signs open). The sign legends are not here: the export reads them from
 * those frames into src/data/home-signs.json.
 * Illustration names refer to files in src/assets/svg/illustrations (generated).
 */
import homeSigns from '../data/home-signs.json'

/** The three large circles under the header, left to right (as in 214:28969). */
export const motifs = ['home-motif-infertile', 'home-motif-patch', 'home-motif-recovery']

/** Large green text. Its first line starts at the second header column, as in the design. */
export const lead =
  '[1]Every cycle reminds us of a hogweed patch we cleaned. When we revisit a place where it was ' +
  'growing, we record a message with our memory in it. A memory of how it was part of this ' +
  'existence. We remember the soil the plant chose, how insects pollinated its flowers, where its ' +
  'seeds settled. Finally, we record how we felt about that patch. [2]Our feelings and perceptions ' +
  'have always been connected: it is part of us, and we are part of it. We are bonded on this land. ' +
  'We stay together here, both of us messy and broken — not broken beyond repair, just broken in a ' +
  'way that still lets us carry on. We are witnesses to hogweed’s life cycle, and hogweed is a ' +
  'witness to ours.'

/** Body text, set in two columns. (Figma splits it into two text boxes by hand.) */
export const story =
  '[3]Sometimes we can hear their voices, hear how they speak to each other. They say that they know ' +
  'us. They say that they have answers. They say that we are reflections of each other. Some of us ' +
  'used to say that this ability was a result of our evolution. The evolution that brought us into ' +
  'symbiosis with other species. Some of us also need to know how it started. But we don’t know how ' +
  'hogweed came to settle here. [4]We’ve heard stories that other people brought it to this land ' +
  'from nowhere, millions of years ago, to feed cows, build fences, produce honey, and even cure ' +
  'diseases. But that isn’t entirely true. It doesn’t feel like part of our lives, of our memories. ' +
  'It feels like hogweed was born here, as if it meant to make kin with us, as if it had always ' +
  'belonged to this place, to us, as we belong to it. [5]Last year it left a huge, painful blister ' +
  'on a bridge builder’s hand. We were frustrated that we had broken the rule, that we upset the ' +
  'balance, and we cleaned the patch. And we recorded a memory of that hogweed plant’s life: how it ' +
  'lived alongside us, how it spoke to us, and how it left a blister on a man’s hand. [6]Usually, we ' +
  'clean a patch each cycle and revisit the place in the next one, leaving a message with a memory ' +
  'in it. But we have never been able to clean it entirely. Hogweed always comes back somewhere ' +
  'else, but it comes back, turning that place into a patch. And we build the paths. We think they ' +
  'are our paths, but they are not ours. They are hogweed paths. Maybe we are not supposed to exist ' +
  'in the same place. Then we would never mark the patches, build paths, or hurt each other. Maybe ' +
  'that way we would never ask ourselves what brought it to this place. But we never ask it out ' +
  'loud. We observe, mark, record memories, clean, and finally let it go.'

/** Small note at the bottom left of the text. */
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

/** "Hogweed signs" and "Humans signs", in page order. Only one is drawn open in the design. */
export const signGroups: SignGroup[] = homeSigns.groups

/** Open when the page loads (the frame 214:28275, the first home frame). */
export const defaultSignGroup = 'humans'

/** The "Artifacts" grid at the bottom: 4 × 4 stadiums, each leading to the artifacts page. */
export const artifactsTitle = 'Artifacts'

export interface ArtifactCell {
  /** "a.no 1" … "a.no 16", as in the design (set in capitals). */
  label: string
  /** Cells that show an artifact pattern instead of the label, with a small number under it. */
  illustration?: string
  number?: string
}

export const artifactCells: ArtifactCell[] = Array.from({ length: 16 }, (_, i) =>
  i + 1 === 6
    ? { label: 'a.no 6', illustration: 'home-artifact-06', number: '6' }
    : { label: `a.no ${i + 1}` },
)
