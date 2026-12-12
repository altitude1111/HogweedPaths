/*
 * The info strip under every page title. Static text, the same on every page.
 * Text copied from the Figma "atlas" frame.
 */

export const headerStrip = {
  zone: {
    label: 'Selected zone:',
    value: 'Ruropolis C21, Zone M34', // the Figma headers still say S18; C21 is correct
    link: { text: 'Open the path map', to: '/map' },
  },
  memory: {
    label: 'The memory from Solar Day 21:',
    text:
      // \n: a line break in the Figma text.
      'We used to count the taller stems on our way\nto the Study Centre. ' +
      'My sister started at the corner of SPC 3. I started where the path turned. ' +
      'We never got the same number.',
    // Opens a seeded patch once the map exists (Phase 3).
    link: { text: 'See the memory', to: '/map?patch=P5' },
  },
  growth: {
    label: 'Zone growth:',
    value: '↑ 567 m²',
    text: 'correspond to the expected seasonal range',
  },
  counter: {
    // A running clock (minutes:seconds): starts here when the site opens and counts up every second.
    start: '887:56',
    text: 'Since the last recorded visit',
  },
}
