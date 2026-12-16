var e=`// The picture film's thread: everything between the top bar and the composer, laid out in the thread's own frame,
// whose origin is the picture's top edge (image.ts moves the whole thread by the picture's place on screen, P(t)).
//
// Four layouts follow each other, as the app swapped them (frame numbers of the MP4, 60 fps):
//   A (0 - 132)    the "Creating image" card with its timer and shimmer, three finished thought rows, the status pill
//                  "working on A happy gold... · Ns" with the superbot mark asleep beside it;
//   B (133 - 182)  the picture lands in the card (caption, grid button), a fourth row fades in under the three, the
//                  status pill rolls over to "Creating an image";
//   C (183 - 223)  the turn done: the user's message, "Thought for 1s · The user wants an image of a dog..." and the
//                  card with its "1" badge and download button;
//   D (224 - )     "Thought 1s" folded up and the reply "I went with a golden retriever in a sunny park." under the card.

import { COL, GLYPH, box, glyph, hattedMark, img, rich, text, type Run } from '../chrome.ts'

export const PICTURE = '../present-collect-desktop/assets/picture.png'

const WHITE = 'rgb(245,247,247)'
const GREY = 'rgb(176,178,178)'
const ROW_FS = 14.95
const PILL_FS = 14.7

export interface Thread {
  readonly root: HTMLDivElement
  // A
  readonly creating: HTMLDivElement
  readonly shimmer: HTMLDivElement
  readonly creatingSecs: HTMLDivElement
  readonly rowsA: HTMLDivElement
  // A and B
  readonly pill: HTMLDivElement
  readonly working: HTMLDivElement
  readonly workingSecs: HTMLSpanElement
  readonly creatingAn: HTMLDivElement
  readonly mark: HTMLDivElement
  // B
  readonly rowsB: HTMLDivElement
  readonly row4: HTMLDivElement
  // B, C, D
  readonly card: HTMLDivElement
  readonly badges: HTMLDivElement
  // C
  readonly bubbleC: HTMLDivElement
  readonly thoughtC: HTMLDivElement
  // D
  readonly bubbleD: HTMLDivElement
  readonly thoughtD: HTMLDivElement
  readonly reply: HTMLDivElement
}

/** A finished thought row: the check, the words, and the chevron when it opens. */
function row(parent: HTMLElement, baseline: number, runs: readonly Run[], chevron: boolean): HTMLDivElement {
  const r = box(parent, 0, 0, 405, 0)
  glyph(r, GLYPH.check, 54.525, baseline - 4.6 - 6.875, 13, 'rgb(185,187,187)')
  rich(r, runs, 74.3, baseline + 1.125, ROW_FS)
  if (chevron) glyph(r, GLYPH.chevronRight, 367.9, baseline - 5 - 8.175, 16, 'rgb(185,187,187)')
  return r
}
const THOUGHT_1: readonly Run[] = [['Thought for 1s', 400, WHITE], [' · The user wants an imag…', 400, GREY]]
const WORKED_1: readonly Run[] = [['Worked on', 400, WHITE], [' select:mcp__superbot__image…', 400, GREY]]
const THOUGHT_2: readonly Run[] = [['Thought for 1s', 400, WHITE], [' · Simple request: make a…', 400, GREY]]
const WORKED_2: readonly Run[] = [['Worked on', 400, WHITE], [' A happy golden retriever sitting…', 400, GREY]]

/** The user's message, two lines, its bottom edge at bottom. */
function bubble(parent: HTMLElement, bottom: number): HTMLDivElement {
  const b = box(parent, 0, 0, 405, 0)
  box(b, 123, bottom - 66, 258, 66, { background: COL.panel, borderRadius: '16px' })
  text(b, 'Make me a image of a', 139.5, bottom - 16.5 - 22.9, 17, 400, 'rgb(236,238,238)')
  text(b, 'christmas gal', 139.5, bottom - 16.5, 17, 400, 'rgb(236,238,238)')
  return b
}

export function buildThread(stage: HTMLElement): Thread {
  const root = box(stage, 0, 0, 405, 720, { zIndex: '10' })

  // ---- A: the Creating image card (68.32 below the picture's later top edge)
  const creating = box(root, 24, 68.32, 357, 357, { background: COL.panel, borderRadius: '16px', overflow: 'hidden', boxShadow: 'inset 0 0 0 0.75px rgba(255,255,255,0.075)' })
  const shimmer = box(creating, 0, 0, 176, 357, { background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.059) 50%, rgba(255,255,255,0) 100%)' })
  const chev = box(creating, 325.5, 9.0, 23.25, 22.5, { background: '#000', borderRadius: '6px' })
  glyph(chev, GLYPH.chevronDown, 3.6, 3.5, 16, 'rgb(230,232,232)')
  const cp = box(creating, 13.5, 315.0, 153, 27, { background: 'rgb(0,2,2)', borderRadius: '13.5px' })
  glyph(cp, GLYPH.image, 4.1, 5.5, 16, 'rgb(230,232,232)')
  text(cp, 'Creating image', 31.35, 18.875, 12, 500, 'rgb(250,252,252)')
  const creatingSecs = text(cp, '3s', 127.125, 18.875, 12, 400, 'rgb(215,217,217)')

  const rowsA = box(root, 0, 0, 405, 0)
  row(rowsA, 452.04, THOUGHT_1, true)
  row(rowsA, 476.04, WORKED_1, false)
  row(rowsA, 500.04, THOUGHT_2, true)

  // ---- A and B: the status pill, the mark asleep beside it
  const pill = box(root, 74.625, 512.32, 306.75, 39, { background: COL.panel, borderRadius: '19.5px', overflow: 'hidden' })
  const working = box(pill, 0, 0, 306.75, 39)
  const wl = rich(working, [['working on A happy gold…', 400, WHITE], [' · ', 400, GREY]], 12.125, 24.775, PILL_FS)
  const workingSecs = el2(wl, '4s', GREY)
  const creatingAn = box(pill, 0, 0, 306.75, 39)
  text(creatingAn, 'Creating an image', 12.125, 24.775, PILL_FS, 400, WHITE)
  text(pill, 'Superbot', 231.375, 24.775, PILL_FS, 400, GREY)
  const mark = box(root, 0, 0, 405, 0)
  hattedMark(mark, 23.975, 520.2, 24)
  box(mark, 57.35, 534.3, 4.2, 4.2, { background: 'rgb(150,152,152)', borderRadius: '50%' })
  box(mark, 63.05, 526.2, 5.6, 5.6, { background: 'rgb(220,222,222)', borderRadius: '50%' })

  // ---- B: four rows (the fourth fades in as the picture lands)
  const rowsB = box(root, 0, 0, 405, 0)
  row(rowsB, 428.04, THOUGHT_1, true)
  row(rowsB, 452.04, WORKED_1, false)
  row(rowsB, 476.04, THOUGHT_2, true)
  const row4 = row(rowsB, 500.04, WORKED_2, false)

  // ---- B, C, D: the picture card
  const card = box(root, 24, 0, 357, 400.62, { background: COL.panel, borderRadius: '16px', overflow: 'hidden' })
  img(card, PICTURE, 0, 0, 357, 357)
  const badges = box(card, 0, 0, 357, 40)
  const badge = box(badges, 4.775, 4.15, 23.5, 23.5, { background: 'rgba(0,0,0,0.8)', borderRadius: '50%' })
  text(badge, '1', 8.2, 16.4, 12, 400, '#ffffff')
  const dl = box(badges, 327.175, 5.825, 24, 24, { background: 'rgba(0,0,0,0.88)', borderRadius: '50%' })
  glyph(dl, GLYPH.toLine, 5, 5, 14, '#ffffff')
  text(card, 'A happy golden retriever sitting in a sunlit park,', 12.005, 373.33, 12, 400, 'rgb(176,178,178)')
  text(card, 'tongue out, looking at the ca', 12.005, 389.095, 12, 400, 'rgb(176,178,178)')
  const gridb = box(card, 327, 371.05, 24, 24, { background: 'rgb(0,2,2)', borderRadius: '50%' })
  glyph(gridb, GLYPH.grid, 6, 6, 12, 'rgb(220,222,222)')

  // ---- C: the message and the unfolded thought row
  const bubbleC = bubble(root, -42.4)
  const thoughtC = box(root, 0, 0, 405, 0)
  rich(thoughtC, [['Thought for 1s', 400, 'rgb(236,238,238)'], [' · The user wants an image of a dog. I have i…', 400, 'rgb(176,178,178)']], 24.025, -19.9, 12)
  glyph(thoughtC, GLYPH.chevronRight, 366.4, -19.9 - 4.3 - 10.5, 21, 'rgb(220,222,222)')

  // ---- D: the message, "Thought 1s >", the reply
  const bubbleD = bubble(root, -30.38)
  const thoughtD = box(root, 0, 0, 405, 0)
  text(thoughtD, 'Thought 1s', 24.025, -7.505, 12, 400, 'rgb(176,176,176)')
  glyph(thoughtD, GLYPH.chevronRight, 86.75, -22.4, 21, 'rgb(176,176,176)')
  const reply = text(root, 'I went with a golden retriever in a sunny park.', 24.4, 422.055, 12, 400, 'rgb(177,177,177)')

  return { root, creating, shimmer, creatingSecs, rowsA, pill, working, workingSecs, creatingAn, mark, rowsB, row4, card, badges, bubbleC, thoughtC, bubbleD, thoughtD, reply }
}

/** A span appended to a line. */
function el2(line: HTMLElement, s: string, color: string): HTMLSpanElement {
  const sp = document.createElement('span')
  sp.style.color = color
  sp.textContent = s
  line.appendChild(sp)
  return sp
}
`;export{e as default};