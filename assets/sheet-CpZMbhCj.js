var e=`// The home screen: the TypeScript winter scene sheet (ts/reward-sheet-scroll/winter-scene/index.html, read-only: the
// owner's image 2 of 2026-12-16, "make the background match", in place of the prize grid sheet) in a same-origin iframe
// with ?driven=1, sought on this film's clock. A sheet with the prize grid and its own pointer beat
// (ts/reward-sheet-scroll/desktop.html) also works: after each of its seeks this page puts back what that beat set (its
// #ptr, the +10,000 Credits tile lifting and the other tiles dimming), so it never shows. It ticks the day countdowns
// on this film's clock and, from the
// click on Day 1's CLAIM restyles the card as the phone film does: CLAIMED on the dark grey, its gift dimmed, the top
// bar's red badge gone.

import { lerp, press, smooth, T_CLAIM1, T_CLOSE } from './timeline.ts'

/** The sheet's nodes this page restyles. */
export interface SheetNodes {
  /** Day 1's CLAIM (the one button that is not locked). */
  readonly btn: HTMLElement
  /** Day 1's gift box loop. */
  readonly loop: HTMLCanvasElement
  /** The top bar gift's red "1". */
  readonly badge: HTMLElement
  /** The sheet's own pointer beat, when it has one (the prize grid sheet; the winter scene sheet has none): its pointer,
   *  the +10,000 Credits tile it rests on (lit and lifted) with its art, and the other prize tiles (dimmed under it). */
  readonly beat: { readonly ptr: SVGSVGElement; readonly hovTile: HTMLElement; readonly hovArt: HTMLElement; readonly others: HTMLElement[] } | null
  /** Each locked day's countdown span (the button's and the pill's), with "nD " in front from Day 3. */
  readonly dayTimers: [span: HTMLElement, pre: string][]
}

/** The sheet's Day 2 countdown at its time 0 (image 1's 14H 21M 57S). */
const TIMER0 = 14 * 3600 + 21 * 60 + 57
const clock = (s: number): string => Math.floor(s / 3600) + 'H ' + (Math.floor(s / 60) % 60) + 'M ' + (s % 60) + 'S'
/** The sheet's clock against this film's: it runs on from 0.6 s (Day 1's present already in), as the phone film's sheet. */
export const SHEET_T0 = 0.6
export const sheetTime = (t: number): number => SHEET_T0 + t

export function bindSheet(doc: Document): SheetNodes {
  const tiles = [...doc.querySelectorAll<HTMLElement>('.pz')]
  const hov = tiles.find((d) => d.querySelector('img[src$="credits-10000.png"]'))
  const ptr = doc.querySelector<SVGSVGElement>('#ptr')
  const btn = [...doc.querySelectorAll<HTMLElement>('.btn')].find((b) => !b.classList.contains('locked'))
  const loop = doc.querySelector<HTMLCanvasElement>('canvas.gift'), badge = doc.getElementById('tbBadge')
  if (!btn || !loop || !badge) throw new Error('the sheet is missing Day 1\\'s CLAIM, its gift or the top bar badge')
  return {
    btn, loop, badge,
    beat: hov && ptr ? { ptr, hovTile: hov, hovArt: hov.querySelector('.art') as HTMLElement, others: tiles.filter((d) => d !== hov) } : null,
    // Days 2-10: the buttons' countdowns, then the pills', as the sheet makes them
    dayTimers: [...doc.querySelectorAll<HTMLElement>('.btn.locked span'), ...doc.querySelectorAll<HTMLElement>('.mid span')]
      .map((sp, i): [HTMLElement, string] => { const n = 2 + (i % 9); return [sp, n >= 3 ? (n - 2) + 'D ' : ''] }),
  }
}

/** Run after each seek of the sheet: undoes its pointer beat and restyles it for this film's t. */
export function restyleSheet(h: SheetNodes, t: number): void {
  // its pointer beat, if it has one, put back to how the sheet paints it at rest (hov 0, lift 0)
  if (h.beat) {
    h.beat.ptr.style.opacity = '0'
    h.beat.hovArt.style.transform = 'translateY(0.00px) scale(1.0000)'
    h.beat.hovTile.style.borderColor = 'rgba(108,111,117,0.600)'
    for (const d of h.beat.others) d.style.opacity = '1'
  }
  // the day countdowns, on this film's clock
  const el = Math.floor(sheetTime(t))
  for (const [sp, pre] of h.dayTimers) sp.textContent = pre + clock(TIMER0 - el)
  // Day 1: CLAIM darkens under the click and reads CLAIMED on the dark grey from then on (the phone film's treatment,
  // with the desktop's 1 px inset of its locked buttons); as the reward screen leaves, its label lights and settles
  const claimed = t >= T_CLAIM1 + 0.06
  const b = h.btn
  if (claimed) {
    if (b.dataset.s !== 'claimed') { b.textContent = 'CLAIMED'; b.dataset.s = 'claimed' }
    b.style.background = '#26262A'; b.style.boxShadow = 'inset 0 0 0 1px rgba(255,255,255,.14)'
    const pu = t - (T_CLOSE() + 0.3)
    if (pu > 0) {
      const v = smooth(0, 0.6, pu)
      b.style.color = 'rgb(' + Math.round(lerp(230, 156, v)) + ',' + Math.round(lerp(230, 156, v)) + ',' + Math.round(lerp(234, 162, v)) + ')'
    } else b.style.color = '#9C9CA2'
  } else {
    if (b.dataset.s !== 'claim') { b.textContent = 'CLAIM'; b.dataset.s = 'claim' }
    const v = Math.round(255 - 34 * press(t, T_CLAIM1))   // the press is a tint only, no shrink
    b.style.background = 'rgb(' + v + ',' + v + ',' + v + ')'; b.style.color = '#111111'; b.style.boxShadow = 'none'
  }
  h.loop.style.opacity = String(claimed ? 0.45 : 1)
  h.badge.style.opacity = String(claimed ? 0 : 1)       // the top bar's "1" was the unclaimed gift
}
`;export{e as default};