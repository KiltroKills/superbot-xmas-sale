var e=`// The What's inside cut's measured layout: every number here was read off the owner's phone mockup of 2026-12-16
// (films/reward-sheet-scroll/refs/whats-inside-phone.png, "image 2", 960 x 1712) and is in the sheet's mockup px, the
// units of #content in ts/reward-sheet-scroll/index.html (834 wide; the phone shows x 58-778, scaled 942 / 720 into the
// app's 942 px and then 1920 / 1670 onto the 1080 x 1920 stage).
//
// Image 2 is the film's frame inside a phone bezel: its screen is the stage at 0.8636 x, offset 18.8, 28.2 px (fitted on
// the top bar, the wordmark, the grabber and Day 1's card, which the cut keeps where they were). So an image 2 point
// (x, y) is the sheet point ((x - 18.8) * 0.7698 + 59.0, (y - 28.2) * 0.7698 + 44) at the opening hold, before any scroll.

/** A point in the sheet, mockup px. */
export type Pt = readonly [x: number, y: number]

// ---- the card: candy-stripe frame round a black panel (image 2 x 105-864, y 476-929.5) ----
export const CARD = { x: 126, y: 389, w: 584, h: 349 } as const   // as wide as the day cards; its top where the PRIZES heading's was
export const CARD_FRAME = 11.5                                    // the stripe frame (image 2: 15 px)
export const CARD_R = 16.2                                        // the card's one radius (image 2: 21 px); the panel's is concentric
export const STRIPE_P = 19.6                                      // the stripe tile's period (image 2: 25.4 px along a row)
/** The panel's top-left: positions inside #wiCard are measured from here. */
export const PANEL: Pt = [CARD.x + CARD_FRAME, CARD.y + CARD_FRAME]
export const PANEL_H = CARD.h - 2 * CARD_FRAME

// ---- left half: "What's inside" over the art ----
/** The heading: its ink's left edge and baseline, Inter 900 at 50.3 px tracked -0.058 em (image 2's ink is as wide as
 *  Inter Black's at 49.8 px and a little taller: sized between the two, tracked in to its width). */
export const WI_TITLE = { inkLeft: 158.5, base: 462.6, size: 50.3, weight: 900, track: -0.058, lsb: 0.022 } as const
/** assets/whats-inside/art.webp (1200 x 901), placed as image 2 places its art: bleeding past the panel's left and bottom
 *  edges by about 9 px (registered on image 2 with SIFT: scale 0.3857 image 2 px per art px). */
export const ART = { x: 127.9, y: 466.9, w: 356.3, h: 267.6, srcW: 1200, srcH: 901 } as const
/** The thin vertical divider between the halves, from the headings' top to the panel's foot. */
export const DIVIDER = { x: 483.5, top: 424.1 } as const

// ---- right half: "How it works" and three numbered steps ----
export const HOW_TITLE = { inkLeft: 505.6, base: 453.0, size: 29.8, weight: 800, track: -0.02, lsb: 0.057 } as const
export const STEP_X = 531.2                 // the circles' centre
export const STEP_Y: readonly number[] = [512.3, 592.3, 671.6]   // image 2: 636.5, 740.5, 843.5
export const STEP_D = 53.6                  // image 2: 68 px, its soft edge 70
export const STEP_PURPLE = '#9923EC'        // image 2's circles, rgb(153, 35, 236)
export const STEP_LABEL_X = 572.3           // the labels' origin (their ink starts at 573.4)
export const STEP_LABEL_DY = -24.1          // a label's top from its circle's centre: two lines, 22.9 px Inter 800 on 25.4 px
export const STEPS: readonly (readonly [string, string])[] = [['Use', 'Superbot'], ['Collect', 'presents'], ['Claim', 'your gift']]

// ---- what sits on the panel: image 2's small white snowflakes and two tiny sparkle clusters ----
/** [x, y, ink height, art, opacity]: the film's flake-big.png / flake-small.png, the faint ones at half strength */
export const PANEL_FLAKES: readonly (readonly [x: number, y: number, h: number, kind: 'big' | 'small', alpha: number])[] = [
  [190.8, 490.9, 18.5, 'big', 1], [457.8, 496.6, 14.6, 'small', 1], [504.9, 633.5, 15.4, 'small', 1], [674.2, 704.3, 13.9, 'small', 1],
  [415.6, 412.6, 15.4, 'small', 0.55], [677.3, 415.7, 14.6, 'small', 0.55], [671.2, 477.2, 13.1, 'small', 0.5],
]
export const PANEL_SPARKS: readonly Pt[] = [[252.4, 415.7], [235.4, 507.3], [160, 458.8]]

// ---- the carousel's arrow buttons, beside the card, vertically centred on it ----
export const ARROW_Y = 563.7, ARROW_D = 39.6
export const ARROW_X: readonly number[] = [90.5, 743.5]

// ---- the row of snowflakes alternating with dots under the card (image 2 y 967) ----
export const ROW_Y = 766.7
/** [x, ink height]: flake-small.png */
export const ROW_FLAKES: readonly (readonly [x: number, h: number])[] = [[112.7, 15.4], [235.8, 13.1], [357.8, 16.2], [482.5, 16.2], [607.3, 13.9], [716.6, 15.4]]
export const ROW_DOTS: readonly (readonly [x: number, alpha: number])[] = [[175.4, 1], [295.9, 1], [421, 1], [546.1, 1], [665, 0.55], [736.6, 0.35]]
export const ROW_DOT_D = 3.2

// ---- the days under it ----
/** Day 1's header row (image 2: Day #1 at y 800, its card at 844.1-1053.1): the card section pushes the sheet down this far
 *  from where the old film's days began (386). */
export const TOP_DY = 414
export const HEAD_H = 44                    // a header row's top to its card's top
export const DAY1_H = 210                   // Day 1's card (the gift box loop over CLAIM), as before
export const LOCK_H = 186                   // a locked day's card (image 2's Day #2: y 1109.6-1295.6), every locked day alike
export const ROW_GAP = 11.5                 // a card's foot to the next header row (image 2: Day #2's row 11.5 under Day 1's card)
/** A locked day's card, from its top: the gift (Classic 94 tall, image 2), the padlock and the clock pill. */
export const LOCKED = {
  giftFoot: 109.7, giftH: 94, giftMaxH: 100, giftMaxW: 170,
  lockTop: 71.2, lockW: 30.2, lockH: 23.8,
  pillTop: 119.3, pillH: 54, pillPad: 26.6, clockD: 25.4, clockGap: 15.4,
} as const
`;export{e as default};