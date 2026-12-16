var e=`// The poem film's thread: everything between the top bar and the composer, laid out in the frame of the finished
// thread (its last frame), which text.ts moves by the app's scroll S(t).
//
// Its parts, as the app showed them (frame numbers of the MP4, 60 fps):
//   259 - 282  the message comes in under "Today", with the "Thinking · 0s" pill and the mark asleep beside it;
//   351 - 374  the pill opens to the full width and the thinking streams into it, word by word;
//   375 -      the thinking folds into "Thought 1s >" and the poem streams in, word by word: the first stanza large and
//              white, the other three in the body size and grey.

import { COL, GLYPH, box, el, glyph, hattedMark, px, text, type Point } from '../chrome.ts'

const WHITE = 'rgb(245,247,247)'
const GREY = 'rgb(176,178,178)'
/** The pill's and the thinking text's size (as the picture film's rows). */
export const PILL_FS = 14.7
export const THINK_FS = 14.95

/** One word of streamed text: its element, and the reveal order it takes. */
export interface Word {
  readonly el: HTMLSpanElement
  readonly n: number
}

/** A line of streamed words, left edge x, baseline y: each word its own span, a space between. */
function wordLine(parent: HTMLElement, words: readonly string[], first: number, x: number, baseline: number, fs: number, weight: number, color: string, out: Word[], wordSpacing = 0): void {
  const line = text(parent, '', x, baseline, fs, weight, color, { wordSpacing: px(wordSpacing) })
  words.forEach((w, i) => {
    if (i) line.appendChild(document.createTextNode(' '))
    out.push({ el: el('span', line, {}, w), n: first + i })
  })
}

/** The thinking, as the pill wrapped it. */
export const THINKING: readonly (readonly string[])[] = [
  ['The', 'user', 'wants', 'a', 'short', 'Christmas', 'poem.'],
  ['This', 'is', 'creative', 'writing,', 'so', 'no'],
  ['double-equals', 'marks.', 'Just', 'write', 'it.', 'Short,'],
  ['decent', 'poem.', 'Let', 'me', 'write', 'something'],
  ["that's", 'actually', 'good,', 'not', 'saccharine.'],
  ['Keep', 'it', 'short-ish,'],
]

/** The poem, as the thread wrapped it: each line's words, its baseline in the finished thread, and its stanza. */
export const POEM: readonly (readonly [words: string, baseline: number, stanza: number])[] = [
  ['The house goes quiet an hour before', 112.88, 1],
  ['dawn,', 141.94, 1],
  ['one candle left on the windowsill,', 171.0, 1],
  ['and the cold comes in at the corners', 200.06, 1],
  ['like it lives here.', 229.12, 1],
  ['Someone is up early, wrapping nothing,', 276.0, 2],
  ['just standing in the kitchen with both hands', 299.06, 2],
  ['around a mug, watching the yard turn silver.', 322.12, 2],
  ['Later there will be paper and noise and the', 367.88, 3],
  ['good kind', 390.94, 3],
  ['of too much. For now the light holds still', 414.0, 3],
  ['on the frost, on the door, on the ordinary', 437.06, 3],
  ['morning,', 460.12, 3],
  ['and it is enough. That is the whole gift, maybe:', 505.88, 4],
  ['to be here when it arrives, unready,', 529.12, 4],
  ['with your hands full of nothing, and open.', 552.0, 4],
]

/** Where the sticker sits on the poem: in the middle of the text column, on the blank line between the second stanza
 *  and the third (the capture's "center-above" placing). */
export const STICKER_AT: Point = [202.5, 340.5]

export interface Thread {
  readonly root: HTMLDivElement
  readonly bubble: HTMLDivElement
  // the thinking pill
  readonly pill: HTMLDivElement
  readonly pillSecs: HTMLSpanElement
  readonly pillSb: HTMLDivElement
  readonly thinkWords: readonly Word[]
  readonly mark: HTMLDivElement
  // the answer
  readonly thought: HTMLDivElement
  readonly poemWords: readonly Word[]
}

/** The pill's top edge, in the finished thread's frame, and its height closed. */
export const PILL = { top: 72.7, h: 37.5, narrow: 182.25, wide: 306.75, x: 74.625 } as const

export function buildThread(stage: HTMLElement): Thread {
  const root = box(stage, 0, 0, 405, 720, { zIndex: '10' })
  // "Today", between two hairlines
  const today = box(root, 0, 0, 405, 0)
  box(today, 24, -33.95, 153.75, 0.75, { background: 'rgb(35,36,36)' })
  box(today, 227.25, -33.95, 153.75, 0.75, { background: 'rgb(35,36,36)' })
  text(today, 'Today', 185.6, -30.36, 12, 400, GREY)
  // the message
  const bubble = box(root, 0, 0, 405, 0)
  box(bubble, 123.75, -9.45, 257.25, 69, { background: COL.panel, borderRadius: '16px' })
  text(bubble, 'Write me a short christmas', 139.88, 20.04, 17, 400, 'rgb(236,238,238)')
  text(bubble, 'poem', 139.88, 42.94, 17, 400, 'rgb(236,238,238)')

  // the thinking pill (its height and width are set as it opens), the mark asleep beside it
  const pill = box(root, PILL.x, PILL.top, PILL.narrow, PILL.h, { background: COL.panel, borderRadius: '18.75px', overflow: 'hidden' })
  const head = text(pill, '', 12.125, 24.4, PILL_FS, 400, WHITE)
  el('span', head, {}, 'Thinking')
  const pillSecs = el('span', head, { color: GREY }, '· 0s')
  const pillSb = text(pill, 'Superbot', 107.6, 24.4, PILL_FS, 400, GREY)
  const thinkWords: Word[] = []
  let n = 0
  THINKING.forEach((ws, i) => {
    wordLine(pill, ws, n, 12.125, 24.4 + 19.95 * (i + 1) + 2.1, THINK_FS, 400, WHITE, thinkWords)
    n += ws.length
  })
  const mark = box(root, 0, 0, 405, 0)
  hattedMark(mark, 24.4, 0, 21)
  text(mark, 'z', 46.5, -2, 7, 500, 'rgb(220,222,222)')
  text(mark, 'z', 50.8, -7, 8, 500, 'rgb(220,222,222)')
  box(mark, 57.0, 14.3, 4.2, 4.2, { background: 'rgb(150,152,152)', borderRadius: '50%' })
  box(mark, 62.7, 6.2, 5.6, 5.6, { background: 'rgb(220,222,222)', borderRadius: '50%' })

  // the answer: "Thought 1s >" and the poem
  const thought = box(root, 0, 0, 405, 0)
  text(thought, 'Thought 1s', 24.38, 82.12, 12, 400, GREY)
  glyph(thought, GLYPH.chevronRight, 87.1, 67.2, 21, GREY)
  const poemWords: Word[] = []
  n = 0
  for (const [line, baseline, stanza] of POEM) {
    const ws = line.split(' ')
    if (stanza === 1) wordLine(root, ws, n, 24.19, baseline, 22.28, 500, 'rgb(240,242,242)', poemWords, -0.55)
    else wordLine(root, ws, n, 24.19, baseline, 17, 400, 'rgb(176,176,176)', poemWords)
    n += ws.length
  }
  return { root, bubble, pill, pillSecs, pillSb, thinkWords, mark, thought, poemWords }
}
`;export{e as default};