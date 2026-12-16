var e=`// The Day 1 claim flow on the superbot desktop app, in TypeScript (a desktop cut of the App films tab's "Gifting V1:
// claim, roll and gift"; TypeScript only: there is no film page or MP4 behind it).
//
// The phone claim flow (src/ts-films/claim-flow/index.ts) on the desktop app's view, a pure function of time: seek(t)
// paints frame t from scratch. A composite like the phone film: the TypeScript winter scene sheet
// (../reward-sheet-scroll/winter-scene/index.html, superbot Gifts over its animated winter scene: the owner's image 2 of
// 2026-12-16, in place of the prize grid sheet, ../reward-sheet-scroll/desktop.html), the prize roll (../gift-open-roll) and the gift box reward (../gift-open-reward)
// play in same-origin iframes with ?driven=1, each driven through its own window.seek on this film's clock, the phone
// film's time map (desktop/timeline.ts), so every beat lands at the phone film's time. This page adds what the user
// clicks and what answers the click:
//   - desktop/pointer.ts: the app's arrow pointer, gliding between targets, dipping on each click, the ring it leaves;
//   - desktop/sheet.ts: the sheet's countdowns on this clock, Day 1 CLAIMED after the click (and, on the prize grid sheet,
//     its own pointer beat undone);
//   - desktop/reward.ts: the reward screen's words and buttons (the phone film's, in its px, at 0.8 inside #ph);
//   - desktop/dialog.ts: the gift link as a desktop dialog in place of the phone's bottom sheet.
// The reward screen takes the whole window, sidebar included: black fades in over the sheet at T_OPEN, the gift films'
// 1080 square plays at 864 px (layout.ts), and at the end it fades off the sheet as on the phone. startLive() plays it on
// a loop of the phone film's length (T_CLOSE + 1.75 s, 16.81 s), its poster at 11.5 s (BONUS GIFT!, GIFT and
// "Tap to Continue!"). films/claim-flow/README.md, "The desktop cut", has the beats.

import { PRESETS, spring } from '../runtime/motion.ts'
import { fitStage, startLive } from '../runtime/player.ts'
import { paintDialog, placeDialog } from './desktop/dialog.ts'
import {
  APP_H, APP_K, APP_W, BTN_Y, CONT_Y, DLG_BTN_H, DLG_BTN_W, DLG_BTN_Y, DLG_PAD, DLG_W, DLG_X_INSET, DLG_X_SIZE, dlg, RS_K, RS_X, RS_Y,
  rs, STAGE_H, STAGE_W, type Point,
} from './desktop/layout.ts'
import { clickScale, pointerAt, ringAt, type Targets } from './desktop/pointer.ts'
import { buildReward, paintReward } from './desktop/reward.ts'
import { bindSheet, restyleSheet, sheetTime, type SheetNodes } from './desktop/sheet.ts'
import {
  BON_OFF, BONUS_EXIT, clamp01, filmDur, HOLD, inOut, POSTER_T, ROLL_HOLD, ROLL_OFF, setLanding, smooth, T_B_PLAY, T_BOX2_IN,
  T_BOX_IN, T_CLAIM2, T_CLOSE, T_HOPS, T_OPEN, T_TAPBOX, T_WIN,
} from './desktop/timeline.ts'

const Q = new URLSearchParams(location.search)
const LAND = Q.get('land') || 'credits-10000'          // what the roll lands on (any prize id of the roll film)
/** The reward screen's black comes up over the sheet in this long from T_OPEN (the phone's slide lands in about as
 *  long), so the gift box springs in on full black at T_BOX_IN. */
const OPEN_FADE = 0.2

/** What the film sets on its window for the renderer and the pages that read it, as the phone film does. */
interface ClaimFlowInfo {
  readonly DUR: number
}
const win = window as Window & { DURATION?: number; FILM?: ClaimFlowInfo }
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T
const ptr = document.getElementById('ptr') as unknown as SVGSVGElement   // the arrow (an <svg>)

// ---- the three films ---------------------------------------------------------------------------------------------
/** What the roll film sets on its window (its own landing time sets this film's time map). */
interface RollFilmInfo {
  readonly T_LAND?: number
}
/** A film page's window, as this page reaches into it. */
type FilmWindow = Window & { FILM?: RollFilmInfo }
interface Film {
  readonly el: HTMLIFrameElement
  readonly src: string
  w: FilmWindow | null
  doc: Document | null
}
/** Seeks a film in its iframe; resolves once it has painted t. */
function seekFilm(f: Film, t: number): Promise<void> {
  const seek = f.w?.seek
  if (!seek) return Promise.reject(new Error('no seek() in ' + f.src))
  return Promise.resolve(seek(t))
}
// each film is the TypeScript cut, with ?driven=1: it starts no clock of its own, this page drives its window.seek
const frames: { readonly home: Film; readonly roll: Film; readonly bonus: Film } = {
  home: { el: $<HTMLIFrameElement>('home'), src: '../reward-sheet-scroll/winter-scene/index.html?driven=1', w: null, doc: null },
  roll: { el: $<HTMLIFrameElement>('roll'), src: '../gift-open-roll/index.html?tap=0&hold=' + HOLD + '&land=' + encodeURIComponent(LAND) + '&driven=1', w: null, doc: null },
  bonus: { el: $<HTMLIFrameElement>('bonus'), src: '../gift-open-reward/index.html?prize=video-pack-5&tap=0&exit=' + BONUS_EXIT + '&driven=1', w: null, doc: null },
}
const loaded = Object.values(frames).map((f: Film) => new Promise<void>((ok, bad) => {
  f.el.addEventListener('load', () => {
    const w = f.el.contentWindow as FilmWindow | null
    if (!w || typeof w.seek !== 'function') return bad(new Error('no seek() in ' + f.src))
    f.w = w; f.doc = f.el.contentDocument; ok()
  }, { once: true })
  f.el.src = f.src
}))

let H: SheetNodes | null = null     // the sheet's nodes this page restyles
let P: Targets | null = null        // where the pointer goes (Day 1's CLAIM measured on the sheet at load)
let DUR = filmDur()

const ready = (async (): Promise<void> => {
  await Promise.all(loaded)
  await document.fonts.load('800 40px InterF'); await document.fonts.load('700 54px InterF'); await document.fonts.load('900 28px InterF'); await document.fonts.load('600 31px InterF')
  await document.fonts.ready
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
  await buildReward()
  placeDialog()
  // the phone film's reward screen px, on the stage: 0.8, centred (layout.ts)
  $('ph').style.transform = 'translate(' + RS_X + 'px,' + RS_Y + 'px) scale(' + RS_K + ')'
  const h = bindSheet(frames.home.doc as Document)
  H = h
  await seekFilm(frames.home, sheetTime(0))
  // the iframe fills the stage at 1:1, so a rect inside it is in stage px
  const r = h.btn.getBoundingClientRect()
  const app = (x: number, y: number): Point => [(STAGE_W - APP_K * APP_W) / 2 + APP_K * x, (STAGE_H - APP_K * APP_H) / 2 + APP_K * y]   // the sheet's fit
  P = {
    rest: app(712, 808),                                                   // on Day 7's card, right of its gift, near where it last clicked
    claim1: [r.left + r.width * 0.74, r.top + r.height * 0.62],            // Day 1's CLAIM, right of its label
    box: rs(548, 1016),                                                    // the gift box, where the phone film's finger taps it
    aside: [RS_X + 1080 * RS_K + 108, rs(0, BTN_Y + 8)[1]],               // right of the square, level with the buttons
    button: rs(700, BTN_Y + 8),                                            // CLAIM / GIFT, right of the label
    copy: dlg(DLG_PAD + DLG_BTN_W * 0.72, DLG_BTN_Y + DLG_BTN_H * 0.56),   // COPY, right of its label
    close: dlg(DLG_W - DLG_X_INSET - DLG_X_SIZE / 2 + 3, DLG_X_INSET + DLG_X_SIZE / 2 + 4),
    cont: rs(566, CONT_Y + 26),                                            // "Tap to Continue!"
  }
  // the roll film's own landing time
  const rollFilm = frames.roll.w?.FILM
  if (rollFilm && rollFilm.T_LAND) setLanding(rollFilm.T_LAND)
  DUR = filmDur()
  win.DURATION = DUR
  await seekFilm(frames.roll, 0)
  await seekFilm(frames.bonus, 0.81)
})()

// ---- one frame ---------------------------------------------------------------------------------------------------
async function seek(t: number): Promise<void> {
  await ready
  const h = H as SheetNodes, p = P as Targets
  const jobs: Promise<void>[] = []

  // the reward screen over the whole window: its black fades in at T_OPEN; it leaves on a clean fade, no drop: its
  // content fades and settles back 3% first, then its black lifts off the sheet
  const fo = smooth(T_OPEN, T_OPEN + OPEN_FADE, t)
  const fin = smooth(T_CLOSE(), T_CLOSE() + 0.2, t), fbg = smooth(T_CLOSE() + 0.12, T_CLOSE() + 0.42, t)
  const ovA = t >= T_OPEN ? fo * (1 - fbg) : 0
  $('ov').style.opacity = String(ovA)
  $('ov').style.visibility = ovA > 0 ? 'visible' : 'hidden'
  $('ovIn').style.opacity = String(1 - fin)
  $('ovIn').style.transform = fin > 0 ? 'scale(' + (1 - 0.03 * fin).toFixed(4) + ')' : 'none'
  // the sheet behind it, while any of it shows
  const homeOn = fo < 1 || fbg > 0
  frames.home.el.style.visibility = homeOn ? 'visible' : 'hidden'
  if (homeOn) jobs.push(seekFilm(frames.home, sheetTime(t)).then(() => restyleSheet(h, t)))

  // the gift box and the roll (../gift-open-roll, held on its closed box until the click)
  const rollOn = t >= T_BOX_IN && t < T_CLAIM2() + 0.62 && ovA > 0
  $('rollF').style.visibility = rollOn ? 'visible' : 'hidden'
  if (rollOn) {
    const rt = t < T_HOPS ? 0.47 : t < T_TAPBOX ? Math.min(0.81, 0.47 + t - T_HOPS) : Math.min(t - ROLL_OFF, ROLL_HOLD())
    const k = spring(t - T_BOX_IN, PRESETS.playful.k, PRESETS.playful.d)
    $('rollF').style.transformOrigin = '540px 570px'
    const push = 1 + 0.045 * inOut(clamp01((t - T_WIN) / (T_CLAIM2() + 0.1 - T_WIN)))
    $('rollF').style.transform = 'scale(' + ((0.45 + 0.55 * k) * push).toFixed(5) + ')'
    $('rollF').style.opacity = String(smooth(T_BOX_IN, T_BOX_IN + 0.1, t))
    jobs.push(seekFilm(frames.roll, rt))
  }
  // the bonus: a second gift box pops straight open into +5 Videos (../gift-open-reward)
  const bonusOn = t >= T_BOX2_IN() && ovA > 0
  $('bonusF').style.visibility = bonusOn ? 'visible' : 'hidden'
  if (bonusOn) {
    const bt = t < T_B_PLAY() ? 0.81 : Math.min(t - BON_OFF(), BONUS_EXIT - 1)
    const k = spring(t - T_BOX2_IN(), PRESETS.playful.k, PRESETS.playful.d)
    $('bonusF').style.transformOrigin = '540px 570px'
    $('bonusF').style.transform = 'scale(' + (0.45 + 0.55 * k) + ')'
    $('bonusF').style.opacity = String(smooth(T_BOX2_IN(), T_BOX2_IN() + 0.1, t))
    jobs.push(seekFilm(frames.bonus, bt))
  }
  // "Tap to open!", CLAIM, BONUS GIFT!, GIFT, "Tap to Continue!"
  paintReward(t, ovA > 0)
  // the gift link dialog
  paintDialog(t)

  // the pointer, and the ring each click leaves
  {
    const [x, y] = pointerAt(t, p)
    ptr.style.transform = 'translate(' + (x - 2).toFixed(2) + 'px,' + (y - 2).toFixed(2) + 'px) scale(' + (APP_K * clickScale(t)).toFixed(4) + ')'
    const rg = ringAt(t, p)
    const ring = $('ring')
    ring.style.opacity = rg.a.toFixed(3)
    ring.style.transform = 'translate(' + rg.at[0].toFixed(2) + 'px,' + rg.at[1].toFixed(2) + 'px) scale(' + (RS_K * (1 + 1.6 * (1 - Math.pow(1 - rg.u, 3)))).toFixed(4) + ')'
  }
  await Promise.all(jobs)
}

win.FILM = { get DUR(): number { return DUR } }
win.DURATION = DUR
// the stage fitted to the window (the 450 x 320 tile on the assets page; under the renderer the viewport is the stage's
// own 1920 x 1366, so it stays as it is)
fitStage($('stage'), STAGE_W, STAGE_H)
// the clock: nothing under the renderer, one held frame under ?t=; otherwise a loop over the film's length (read
// through a getter: it is set from the roll film's landing once the films have loaded), each seek (which awaits the
// three films) finished before the next frame is asked for
startLive({ get dur(): number { return DUR }, posterT: POSTER_T, seek })
`;export{e as default};