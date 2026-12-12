/*
 * Home page text and lists, copied from the Figma "home" frame (214:14255).
 * Illustration names refer to files in src/assets/svg/illustrations (generated).
 */

/** The three large circles under the header, left to right. */
export const motifs = ['home-motif-half', 'home-motif-patch', 'home-motif-umbel']

/** Large green text. Its first line starts at the second header column, as in the design. */
export const lead =
  '[1]Every circle reminds us of a hogweed patch we cleaned. When we revisit a place where it was ' +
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

export interface Sign {
  /** Illustration file name. */
  illustration: string
  /** Caption under the symbol. `\n` marks a line break from the design. */
  caption: string
}

export type SignGroup = 'hogweed' | 'humans'

/**
 * The two sign groups the visitor switches between.
 * Every symbol drawn in Figma so far is a human sign; hogweed signs aren't designed yet.
 */
export const signGroups: Record<SignGroup, { label: string; signs: Sign[] }> = {
  hogweed: { label: 'Hogweed signs', signs: [] },
  humans: {
    label: 'Humans signs',
    signs: [
      { illustration: 'symbol-hogweed-patch', caption: 'Hogweed Patch (P)' },
      { illustration: 'symbol-biodiversity-lost', caption: 'Biodiversity Lost (BL)' },
      {
        illustration: 'symbol-community-living-facilities',
        caption: 'Community Living\nFacilities (CLF)',
      },
      { illustration: 'symbol-biodiversity-recovery', caption: 'Biodiversity Recovery (BR)' },
      { illustration: 'symbol-followup-needed', caption: 'Followup Needed (BL)' },
      {
        illustration: 'symbol-supply-production-centre',
        caption: 'Supply Production\nCentre (SPC)',
      },
      { illustration: 'symbol-recycling-centre', caption: 'Recycling Centre (RC)' },
      { illustration: 'symbol-recycling-centre-2', caption: 'Recycling Centre (RC)' },
      { illustration: 'symbol-cleaned-patch', caption: 'Cleaned Patch (CP)' },
      { illustration: 'symbol-hogweed-path', caption: 'Hogweed Path (HP)' },
      { illustration: 'symbol-follow-up-location', caption: 'Follow-up\nLocation (OL)' },
      {
        illustration: 'symbol-community-living-facilities-2',
        caption: 'Community Living\nFacilities (CLF)',
      },
      { illustration: 'symbol-forest', caption: 'Forest' },
      { illustration: 'symbol-water', caption: 'Water' },
      { illustration: 'symbol-learning-centre', caption: 'Learning Centre (LC)' },
    ],
  },
}

/** Selected when the page opens: the only group with signs so far. */
export const defaultSignGroup: SignGroup = 'humans'

/** Shown in place of a group that has no signs yet. */
export const signsInDevelopment = 'Signs in development'

/** The "Artifacts" grid at the bottom: 16 patterns of map symbols. */
export const artifactsTitle = 'Artifacts'

/**
 * Grid cells in reading order. The export numbers the files by Figma layer order, which differs
 * from the visual order in the first row (home-grid-01 is the third cell).
 */
const artifactPatterns = [
  'home-grid-02',
  'home-grid-03',
  'home-grid-01',
  'home-grid-04',
  ...Array.from({ length: 12 }, (_, i) => `home-grid-${String(i + 5).padStart(2, '0')}`),
]

export const artifactCells = artifactPatterns.map((illustration, i) => ({
  illustration,
  // Figma labels them "ar.no 1" … "ar.no 16" (with "7" in place of "5"); numbered 1–16 here.
  label: `Ar.no ${i + 1}`,
}))

/** The title repeated at the very bottom of the page. */
export const closingTitle = 'Hogweed Paths'
