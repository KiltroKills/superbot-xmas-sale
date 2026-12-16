var e=`// The Day 1 claim flow film, in TypeScript (the App films tab's "Gifting V1: claim, roll and gift").
//
// A port of films/claim-flow/index.html's script, line for line: the same clock, time maps, springs, finger keys and
// restyling, so seek(t) paints the same frame as the original page at every t. The markup and styles are
// ts/claim-flow/index.html's (the film page's own); startLive() plays it on a 16.8167 s loop, the length of
// public/screens/superbot-xmas-claim-flow.mp4, its poster at 11.5 s (BONUS GIFT!, GIFT and "Tap to Continue!").
//
// The Day 1 claim flow, as a phone screen recording: a pure function of time (seek(t) paints frame t from scratch).
// It is a composite: the reward sheet film (../reward-sheet-scroll), the prize roll film (../gift-open-roll) and the
// gift box reward film (../gift-open-reward), their TypeScript cuts, play in same-origin iframes with ?driven=1 (so
// none starts a clock of its own), each driven through its own seek() on a time map of this film's clock; this page
// draws only what the user touches and what answers the touch: the finger, "Tap to open!", CLAIM, the BONUS GIFT!
// ribbon, GIFT, "Tap to Continue!", the gift link sheet and its close. films/claim-flow/docs/shotlist.md has every time.

import { spring, PRESETS } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

type Point = [x: number, y: number]
/** A finger key: it is at (x, y) at time t. */
type FingerKey = [t: number, x: number, y: number]

const Q = new URLSearchParams(location.search)
const LAND = Q.get('land') || 'credits-10000'          // what the roll lands on (any prize id of the roll film)
const FPS = 60, fr = (n: number): number => n / FPS

// ---- the clock (s) -------------------------------------------------------------------------------------------
// Home: the reward sheet at rest (its What's inside cut), the finger taps Day 1's CLAIM.
const T_P1_IN = 0.0, T_P1_AT = 0.55, T_CLAIM1 = 0.66
const T_OPEN = 0.80                // the reward screen slides up over the sheet
const T_BOX_IN = 1.00              // the gift box springs in (the roll film held on its closed box)
const T_TAPTXT = 1.25
const ROLL_OFF = fr(70)            // roll film time = t - ROLL_OFF once tapped: whole frames, so its ticks stay on frame starts
const T_TAPBOX = 0.83 + ROLL_OFF   // the finger taps the box: its third hop, the charge, the pop (roll film 1.40)
const T_HOPS = T_TAPBOX - 0.53     // the box hops once, waiting (roll film 0.47 -> 0.81), the tap 0.19 s after it
const T_P2_IN = 1.15, T_P2_AT = 1.84
let T_WIN = 5.25 + ROLL_OFF        // the roll lands (set from the roll film's own FILM.T_LAND at load)
// the win holds HOLD s (the roll film's ?hold=, its exit then); CLAIM comes up where the films say "Tap to Continue!",
// the finger taps it 0.12 s before the pile starts to go; the camera pushes in slowly on the win meanwhile
const HOLD = 1.7
const T_CLAIM_BTN = (): number => T_WIN + 0.5
const T_CLAIM2 = (): number => T_WIN + HOLD - 0.12
const T_P3_IN = (): number => T_CLAIM2() - 0.95, T_P3_AT = (): number => T_CLAIM2() - 0.30
const ROLL_HOLD = (): number => T_WIN - ROLL_OFF + HOLD + 0.45    // never as far as the roll film's next box (its exit + 0.5)
// The bonus: a second gift box pops straight open into +5 Videos under a BONUS GIFT! ribbon.
const T_RIB = (): number => T_CLAIM2() + 0.36             // as the pile and CLAIMED go
const T_BOX2_IN = (): number => T_CLAIM2() + 0.46
const BON_OFF = (): number => Math.round((T_CLAIM2() - 0.01) * FPS) / FPS   // bonus film time = t - BON_OFF from its third hop (whole frames)
const T_B_PLAY = (): number => 0.81 + BON_OFF()
const T_GIFT_BTN = (): number => 3.00 + BON_OFF()           // just after +5 lands, where the film would say "Tap to Continue!"
const T_CONT = (): number => T_GIFT_BTN() + 0.22         // "Tap to Continue!" under GIFT, as the gift films say it
const T_P4_IN = (): number => T_GIFT_BTN() + 0.22, T_P4_AT = (): number => T_GIFT_BTN() + 0.86, T_GIFT = (): number => T_GIFT_BTN() + 0.99
const T_SHEET = (): number => T_GIFT() + 0.12              // the gift link sheet slides up
const T_P5_AT = (): number => T_SHEET() + 0.80, T_COPY = (): number => T_SHEET() + 0.93
const T_P6_AT = (): number => T_COPY() + 0.85, T_X = (): number => T_COPY() + 0.98
const T_SHEET_OUT = (): number => T_X() + 0.08             // the X closes the link sheet only: it fades out where it stands, back on BONUS GIFT!
const T_P7_AT = (): number => T_X() + 0.85, T_TC = (): number => T_X() + 0.98   // the finger taps "Tap to Continue!"
const T_CLOSE = (): number => T_TC() + 0.08                // the reward screen fades out (its content, then its black): back on the reward sheet
const BONUS_EXIT = 30                                // the bonus film's ?exit=: its +5 Videos floats on until the reward screen goes
const HOME_BACK = 8.45                               // the reward sheet film resumes here (after its pointer, before its scroll)
let DUR = 17.86
/** The loop's length live: public/screens/superbot-xmas-claim-flow.mp4 is 1009 frames at 60 fps (DUR, set at load to
 *  T_CLOSE() + 1.75 = 16.81 s, is the film's end as the renderer reads it; the MP4 holds a frame past it). */
const LOOP_DUR = 16.8167
const POSTER_T = 11.5

/** What the film sets on its window for the renderer and the pages that read it, as the original does. */
interface ClaimFlowInfo {
  readonly DUR: number
}
const win = window as Window & { DURATION?: number; FILM?: ClaimFlowInfo }

// ---- helpers ------------------------------------------------------------------------------------------------
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const smooth = (e0: number, e1: number, x: number): number => { const u = clamp01((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u) }
const inOut = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T
// a finger press on a control: in over 0.08 s, held 0.04 s, let go over ~0.1 s
const TIMER0 = 14 * 3600 + 22 * 60 + 8   // the sheet film's Day 2 countdown
const clock = (s: number): string => Math.floor(s / 3600) + 'H ' + (Math.floor(s / 60) % 60) + 'M ' + (s % 60) + 'S'
const press = (t: number, tp: number): number => (t < tp ? 0 : t < tp + 0.08 ? (t - tp) / 0.08 : t < tp + 0.12 ? 1 : Math.exp(-(t - tp - 0.12) / 0.06))

// ---- the three films -----------------------------------------------------------------------------------------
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
  // the reward sheet is its What's inside cut, the Typescript tab's phone sheet (the owner's mockup of 2026-12-16), as the
  // desktop cut plays the tab's winter scene sheet: its Day 1 CLAIM, gift loop and badge are the nodes this page restyles; its
  // locked days' clock pills are static ("23h 59m"), so no countdown ticks (dayTimers finds none)
  home: { el: $<HTMLIFrameElement>('home'), src: '../reward-sheet-scroll/whats-inside.html?driven=1', w: null, doc: null },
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

// The app's white button (the reward sheet's CLAIM, assets/claim-button.png) and the same button relabelled GIFT with
// the gift glyph, as the claim-and-gift film (../gift-open-reward/pair.html) draws it.
const GIFT_GLYPH = new Path2D('m190.5 68.8l34.8 59.2H152c-22.1 0-40-17.9-40-40s17.9-40 40-40h2.2c14.9 0 28.8 7.9 36.3 20.8M64 88c0 14.4 3.5 28 9.6 40H32c-17.7 0-32 14.3-32 32v64c0 17.7 14.3 32 32 32h448c17.7 0 32-14.3 32-32v-64c0-17.7-14.3-32-32-32h-41.6c6.1-12 9.6-25.6 9.6-40c0-48.6-39.4-88-88-88h-2.2c-31.9 0-61.5 16.9-77.7 44.4L256 85.5l-24.1-41C215.7 16.9 186.1 0 154.2 0H152c-48.6 0-88 39.4-88 88m336 0c0 22.1-17.9 40-40 40h-73.3l34.8-59.2c7.6-12.9 21.4-20.8 36.3-20.8h2.2c22.1 0 40 17.9 40 40M32 288v176c0 26.5 21.5 48 48 48h144V288zm256 224h144c26.5 0 48-21.5 48-48V288H288z')
/** A glyph before the label: the gift (true), the sheet's CLAIMED tick ('check') or none (false). */
type Glyph = boolean | 'check'
function labelButton(im: HTMLImageElement, label: string | null, glyph: Glyph, face = 'InterF', weight = 800): HTMLCanvasElement {
  const k = 2, c = document.createElement('canvas')
  c.width = im.width * k; c.height = im.height * k
  const o = c.getContext('2d') as CanvasRenderingContext2D
  o.drawImage(im, 0, 0, c.width, c.height)
  if (!label) return c
  o.fillStyle = '#ffffff'
  o.fillRect(40 * k, 30 * k, (im.width - 80) * k, (im.height - 60) * k)
  const cap = 53 * k, base = 108 * k, px = cap / 0.727
  o.font = weight + ' ' + px + 'px ' + face
  o.textBaseline = 'alphabetic'
  o.textAlign = 'left'
  const lw = o.measureText(label).width
  const gs = glyph ? 1.25 * cap : 0, gap = glyph ? 0.3 * px : 0
  let x = (c.width - (gs + gap + lw)) / 2
  o.fillStyle = '#111111'
  if (glyph === 'check') {
    // the sheet's CLAIMED tick, in the label's black, as tall as the caps
    o.save(); o.translate(x, base - cap / 2 - gs / 2); o.scale(gs / 24, gs / 24)
    o.lineWidth = 3.2; o.lineCap = 'round'; o.lineJoin = 'round'; o.strokeStyle = '#111111'
    o.beginPath(); o.moveTo(4, 12.5); o.lineTo(9, 17.5); o.lineTo(20, 6.5); o.stroke(); o.restore()
    x += gs + gap
  } else if (glyph) {
    o.save(); o.translate(x, base - cap / 2 - gs / 2); o.scale(gs / 512, gs / 512); o.fill(GIFT_GLYPH); o.restore()
    x += gs + gap
  }
  o.fillText(label, x, base)
  return c
}
const loadImg = (src: string): Promise<HTMLImageElement> => new Promise((ok, bad) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => bad(new Error('cannot load ' + src)); i.src = src })

// the ribbon fitted to its words, as the reward sheet's fitBanner() fits PRIZES
let RIB_W = 310, ribBandW = 236
function fitRibbon(): void {
  const band = $('ribBand'), svg = document.querySelector('#rib svg') as SVGSVGElement
  band.style.padding = '0 20px 0 52px'
  ribBandW = band.offsetWidth
  const d = ribBandW - 236
  RIB_W = 310 + d
  svg.setAttribute('width', String(RIB_W)); svg.setAttribute('viewBox', '0 0 ' + RIB_W + ' 84')
  svg.innerHTML = '<polygon points="64,42 28,42 39,60 28,78 64,78" fill="#5C16A6"/><polygon points="64,70 50,70 50,78" fill="#38096B"/>' +
    '<polygon points="' + ([[272, 42], [308, 42], [297, 60], [308, 78], [272, 78]] as Point[]).map(([x, y]) => (x + d) + ',' + y).join(' ') + '" fill="#5C16A6"/>' +
    '<polygon points="' + ([[272, 70], [286, 70], [286, 78]] as Point[]).map(([x, y]) => (x + d) + ',' + y).join(' ') + '" fill="#38096B"/>'
  $('rib').style.width = RIB_W + 'px'
}

/** The reward sheet's nodes this page restyles: Day 1's CLAIM, its gift, the top bar's badge, the day countdowns. */
interface SheetNodes {
  readonly btn: HTMLElement
  readonly loop: HTMLCanvasElement
  readonly badge: SVGSVGElement
  /** each locked day's countdown span, with what goes in front of its clock ("nD " from Day 3) */
  readonly dayTimers: [span: HTMLElement, pre: string][]
}
let H_CLAIM: [claim: HTMLCanvasElement, claimed: HTMLCanvasElement] | null = null   // the win's CLAIM and CLAIMED canvases
let H: SheetNodes | null = null   // the reward sheet's nodes this page restyles: Day 1's CLAIM, its gift, the top bar's badge, the day countdowns
const C1 = { x: 540, y: 1752 }     // Day 1's CLAIM on screen (measured at load)
const SHEET_H = 640, SHEET_TOP = 1920 - SHEET_H
const COPY_AT = { x: 72 + 225, y: SHEET_TOP + 420 + 52 } as const, X_AT = { x: 944 + 38, y: SHEET_TOP + 34 + 38 } as const
const BTN_Y = 420 + 958            // the films' button line (their CLAIM_Y / GIFT row) on this screen
const CONT_Y = BTN_Y + 59 + 44      // the top of "Tap to Continue!" under GIFT
const CLAIM_LABEL = '<span>CLAIM</span>'
const CLAIMED_LABEL = '<span>CLAIMED</span>'   // no check icon (the owner, 2026-12-14)

const ready = (async (): Promise<void> => {
  await Promise.all(loaded)
  await document.fonts.load('800 40px InterF'); await document.fonts.load('700 54px InterF'); await document.fonts.load('900 28px InterF'); await document.fonts.load('600 31px InterF')
  await document.fonts.ready
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
  const btn = await loadImg('../gift-open-reward/assets/claim-button.png')
  // CLAIM as the sheet's own button art; once tapped it reads ✓ CLAIMED, in that label's face (the sheet's buttons are Helvetica Neue bold)
  const cb0 = labelButton(btn, null, false), cb1 = labelButton(btn, 'CLAIMED', false, "'Helvetica Neue', Helvetica, Arial, sans-serif", 700)
  cb1.style.display = 'none'
  $('claimBtn').append(cb0, cb1)
  H_CLAIM = [cb0, cb1]
  $('giftBtn').appendChild(labelButton(btn, 'GIFT', true))
  fitRibbon()
  // the reward sheet's nodes this page restyles
  const hd = frames.home.doc as Document
  H = { btn: [...hd.querySelectorAll<HTMLElement>('.btn')].find((b) => !b.classList.contains('locked')) as HTMLElement,
    loop: hd.querySelector('canvas.gift') as HTMLCanvasElement, badge: hd.getElementById('giftBadge') as unknown as SVGSVGElement,
    // the locked days' countdowns (Days 2-10, the button's and the pill's), "nD " in front from Day 3
    dayTimers: [...hd.querySelectorAll<HTMLElement>('.btn.locked span'), ...hd.querySelectorAll<HTMLElement>('.mid span')].map((sp, i): [HTMLElement, string] => { const n = 2 + (i % 9); return [sp, n >= 3 ? (n - 2) + 'D ' : ''] }) }
  await seekFilm(frames.home, 0.6)
  const r = H.btn.getBoundingClientRect()
  C1.x = r.left + r.width / 2; C1.y = r.top + r.height / 2
  // the roll film's own landing time
  const rollFilm = frames.roll.w?.FILM
  if (rollFilm && rollFilm.T_LAND) T_WIN = rollFilm.T_LAND + ROLL_OFF
  DUR = T_CLOSE() + 1.75
  win.DURATION = DUR
  await seekFilm(frames.roll, 0)
  await seekFilm(frames.bonus, 0.81)
})()

// ---- the finger ----------------------------------------------------------------------------------------------
// keys [t, x, y]: it glides between them on an ease in-out with a slight arc; it shows only inside its visits
function fingerKeys(): FingerKey[] {
  return [
    [T_P1_IN, 870, 1890], [T_P1_AT, C1.x + 150, C1.y + 10], [T_CLAIM1 + 0.14, C1.x + 150, C1.y + 10], [T_OPEN + 0.45, C1.x + 230, C1.y + 120],
    [T_P2_IN, 880, 1730], [T_P2_AT, 548, 1016], [T_TAPBOX + 0.06, 548, 1016], [T_TAPBOX + 0.55, 660, 1250],
    [T_P3_IN(), 900, 1800], [T_P3_AT(), 712, BTN_Y + 16], [T_CLAIM2() + 0.14, 712, BTN_Y + 16], [T_CLAIM2() + 0.6, 820, 1640],
    [T_P4_IN(), 900, 1800], [T_P4_AT(), 712, BTN_Y + 16], [T_GIFT() + 0.18, 712, BTN_Y + 16], [T_P5_AT(), COPY_AT.x + 122, COPY_AT.y + 14],
    [T_COPY() + 0.16, COPY_AT.x + 122, COPY_AT.y + 14], [T_P6_AT(), X_AT.x, X_AT.y + 2], [T_X() + 0.14, X_AT.x, X_AT.y + 2], [T_P7_AT(), 566, CONT_Y + 52], [T_TC() + 0.14, 566, CONT_Y + 52], [T_TC() + 0.7, 700, 1760],
  ]
}
function fingerVisits(): [from: number, to: number][] {
  return [[T_P1_IN, T_OPEN + 0.3], [T_P2_IN, T_TAPBOX + 0.45], [T_P3_IN(), T_CLAIM2() + 0.5], [T_P4_IN(), T_TC() + 0.5]]
}
function fingerAt(t: number): Point {
  const K = fingerKeys()
  if (t <= K[0][0]) return [K[0][1], K[0][2]]
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, x0, y0] = K[i], [t1, x1, y1] = K[i + 1]
    if (t > t1) continue
    const e = inOut(clamp01((t - t0) / (t1 - t0)))
    const dx = x1 - x0, dy = y1 - y0, dist = Math.hypot(dx, dy)
    const arc = dist > 1 ? 0.07 * dist * Math.sin(Math.PI * e) : 0
    return [x0 + dx * e - (dy / (dist || 1)) * arc, y0 + dy * e + (dx / (dist || 1)) * arc]
  }
  const L = K[K.length - 1]
  return [L[1], L[2]]
}
const TAPS = (): number[] => [T_CLAIM1, T_TAPBOX - 0.06, T_CLAIM2(), T_GIFT(), T_COPY(), T_X(), T_TC()]

// ---- one frame -------------------------------------------------------------------------------------------------
async function seek(t: number): Promise<void> {
  await ready
  const h = H as SheetNodes, hClaim = H_CLAIM as [HTMLCanvasElement, HTMLCanvasElement]
  const jobs: Promise<void>[] = []

  // the reward screen over the sheet, and the sheet behind it
  // it opens the same way: slides up from the bottom on the panels' spring, its top corners squaring as it lands
  const so = t < T_OPEN ? 0 : spring(t - T_OPEN, 200, 28)
  // and it leaves on a clean fade, no drop: its content fades and settles back 3% first, then its black lifts off the sheet
  const slide = 1990 * (1 - so)
  const fin = smooth(T_CLOSE(), T_CLOSE() + 0.2, t), fbg = smooth(T_CLOSE() + 0.12, T_CLOSE() + 0.42, t)
  const ovA = t >= T_OPEN ? 1 - fbg : 0
  $('ov').style.opacity = String(ovA)
  $('ovIn').style.opacity = String(1 - fin)
  $('ovIn').style.transform = fin > 0 ? 'scale(' + (1 - 0.03 * fin).toFixed(4) + ')' : 'none'
  const modal = $('modal')
  modal.style.transform = 'translateY(' + slide.toFixed(2) + 'px)'
  const rad = 44 * (1 - smooth(0.9, 1, so))
  modal.style.borderRadius = rad > 0.05 ? rad.toFixed(2) + 'px ' + rad.toFixed(2) + 'px 0 0' : '0'
  modal.style.visibility = t < T_OPEN || fbg >= 1 ? 'hidden' : 'visible'
  const homeOn = so < 0.999 || fbg > 0
  frames.home.el.style.visibility = homeOn ? 'visible' : 'hidden'
  if (homeOn) {
    const cs = t < T_CLOSE() ? 0.6 + t : HOME_BACK + (t - T_CLOSE())
    jobs.push(seekFilm(frames.home, cs).then(() => {
      const el = Math.floor(0.6 + t)
      h.dayTimers.forEach(([sp, pre]) => { sp.textContent = pre + clock(TIMER0 - el) })
      const claimed = t >= T_CLAIM1 + 0.06   // CLAIMED from the tap on
      const p = press(t, T_CLAIM1)
      if (claimed) {
        if (h.btn.dataset.s !== 'claimed') { h.btn.innerHTML = CLAIMED_LABEL; h.btn.dataset.s = 'claimed' }
        h.btn.style.background = '#26262A'; h.btn.style.color = '#9C9CA2'; h.btn.style.boxShadow = 'inset 0 0 0 1.5px rgba(255,255,255,.14)'
        h.btn.style.transform = 'none'
        const pu = t - (T_CLOSE() + 0.3)
        h.btn.style.color = pu > 0 ? 'rgb(' + Math.round(lerp(230, 156, smooth(0, 0.6, pu))) + ',' + Math.round(lerp(230, 156, smooth(0, 0.6, pu))) + ',' + Math.round(lerp(234, 162, smooth(0, 0.6, pu))) + ')' : '#9C9CA2'
      } else {
        if (h.btn.dataset.s !== 'claim') { h.btn.innerHTML = CLAIM_LABEL; h.btn.dataset.s = 'claim' }
        const v = Math.round(255 - 34 * p)
        h.btn.style.background = 'rgb(' + v + ',' + v + ',' + v + ')'; h.btn.style.color = '#111111'; h.btn.style.boxShadow = 'none'
        h.btn.style.transform = 'none'   // the press is the tint only, no shrink
      }
      h.loop.style.opacity = String(claimed ? 0.45 : 1)
      h.badge.style.opacity = String(claimed ? 0 : 1)      // the top bar's "1" was the unclaimed gift
    }))
  }

  // the gift box and the roll (../gift-open-roll, held on its closed box until the tap)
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
  // "Tap to open!" under the box, pulsing like the films' "Tap to Continue!", gone on the tap
  {
    const tt = t - T_TAPTXT
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const a = tt > 0 ? smooth(0, 0.3, tt) * (0.7 + 0.3 * pulse) * (1 - smooth(T_TAPBOX - 0.04, T_TAPBOX + 0.1, t)) : 0
    $('tapTxt').style.opacity = String(a)
    $('tapTxt').style.transform = 'translateY(' + (420 + 975 - 41 + 14 * (1 - spring(Math.max(0, tt), 170, 26))) + 'px)'
  }
  // CLAIM under the win: pops up on a soft glow and breathes (the deal films' CLAIM), pressed, then goes with the pile
  // tapped, it reads CLAIMED and goes with the pile as it gathers, as it did before (the owner, 2026-12-14)
  { const done = t >= T_CLAIM2() + 0.06; hClaim[0].style.display = done ? 'none' : 'block'; hClaim[1].style.display = done ? 'block' : 'none' }
  button(t, 'claimBtn', 'claimGlow', T_CLAIM_BTN(), T_CLAIM2(), T_CLAIM2() + 0.1, T_CLAIM2() + 0.36)

  // BONUS GIFT!: the ribbon slams in, a second box pops straight open into +5 Videos (../gift-open-reward)
  {
    const tr = t - T_RIB()
    const on = tr > 0 && ovA > 0
    const rib = $('rib')
    rib.style.opacity = String(on ? smooth(0, 0.08, tr) : 0)
    if (on) {
      const s = 2.2 * (1 + 0.55 * (1 - spring(tr, 240, 19)))
      rib.style.transform = 'translate(' + (540 - RIB_W / 2) + 'px,' + (322 - 42) + 'px) scale(' + s + ')'
      const iu = ((tr - 0.5) % 2.6 + 2.6) % 2.6
      const iw = tr >= 0.5 ? 8 * Math.exp(-5 * iu) * Math.sin(2 * Math.PI * 3.8 * iu) : 0
      const ih = tr >= 0.5 && iu < 0.34 ? Math.sin(Math.PI * iu / 0.34) : 0
      $('ribIcon').style.transform = 'translateY(' + (-6 * ih) + 'px) rotate(' + iw + 'deg) scale(' + (1 + 0.05 * ih) + ')'
      const su = ((tr - 0.35) % 2.4 + 2.4) % 2.4
      const sx = tr >= 0.35 && su < 0.7 ? -60 + (ribBandW + 104) * smooth(0, 1, su / 0.7) : -60
      $('ribShine').style.transform = 'translateX(' + sx + 'px) skewX(-20deg)'
    }
  }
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
  button(t, 'giftBtn', 'giftGlow', T_GIFT_BTN(), T_GIFT(), Infinity, Infinity)
  {
    const tt = t - T_CONT()
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const pc = press(t, T_TC())
    $('contTxt').style.opacity = String(tt > 0 ? smooth(0, 0.3, tt) * (0.7 + 0.3 * Math.max(pulse, pc)) : 0)
    $('contTxt').style.transformOrigin = '540px 27px'
    $('contTxt').style.transform = 'translateY(' + (CONT_Y + 14 * (1 - spring(Math.max(0, tt), 170, 26))).toFixed(2) + 'px)'
  }

  // the gift link sheet: up on GIFT, down on its close
  {
    const o = spring(t - T_SHEET(), PRESETS.default.k, PRESETS.default.d), c = smooth(T_SHEET_OUT(), T_SHEET_OUT() + 0.22, t)
    const sh = $('sheet')
    sh.style.visibility = t > T_SHEET() && o > 0.001 && c < 1 ? 'visible' : 'hidden'
    sh.style.opacity = String(1 - c)
    sh.style.transformOrigin = '540px 320px'
    sh.style.transform = 'translateY(' + (SHEET_TOP + (SHEET_H + 140) * (1 - o)).toFixed(2) + 'px) scale(' + (1 - 0.035 * c).toFixed(4) + ')'
    $('scrim').style.opacity = String(0.62 * smooth(T_SHEET(), T_SHEET() + 0.25, t) * (1 - smooth(T_SHEET_OUT(), T_SHEET_OUT() + 0.25, t)))
    // COPY: pressed, then COPIED, no check icon (the dashed box stays white: no flash; both the owner's calls)
    const pc = press(t, T_COPY()), copied = t >= T_COPY() + 0.06
    const cb = $('shCopy')
    cb.style.transform = 'none'
    const v = Math.round(255 - 34 * pc)
    cb.style.background = 'rgb(' + v + ',' + v + ',' + v + ')'
    const want = copied ? 'copied' : 'copy'
    if (cb.dataset.s !== want) {
      cb.innerHTML = copied ? '<span>COPIED</span>' : '<span>COPY</span>'
      cb.dataset.s = want
    }
    const px = press(t, T_X())
    $('shX').style.transform = 'none'
    $('shX').style.background = 'rgb(' + Math.round(36 + 40 * px) + ',' + Math.round(36 + 40 * px) + ',' + Math.round(42 + 44 * px) + ')'
  }

  // the finger and the ring each tap leaves
  {
    const [x, y] = fingerAt(t)
    let a = 0
    for (const [a0, a1] of fingerVisits()) a = Math.max(a, smooth(a0, a0 + 0.15, t) * (1 - smooth(a1 - 0.22, a1, t)))
    let p = 0, ring = 0, ringU = 0
    for (const tp of TAPS()) {
      p = Math.max(p, press(t, tp))
      const u = (t - tp) / 0.42
      if (u > 0 && u < 1) { ring = 1 - u; ringU = u }
    }
    const ptr = $('ptr')
    ptr.style.opacity = String(a)
    ptr.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (1 - 0.2 * p) + ')'
    ptr.style.background = 'rgba(255,255,255,' + (0.38 + 0.3 * p).toFixed(3) + ')'
    const rg = $('ring')
    rg.style.opacity = (0.6 * ring * a).toFixed(3)
    rg.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (1 + 1.6 * (1 - Math.pow(1 - ringU, 3))) + ')'
  }
  await Promise.all(jobs)
}

// a white app button: fades and rises in at tIn on a soft glow; pressed at tTap (a tint); fades out from tOut to tGone
function button(t: number, id: string, glowId: string, tIn: number, tTap: number, tOut: number, tGone: number): void {
  const b = $(id), gl = $(glowId)
  const tt = t - tIn
  if (tt <= 0 || t >= tGone) { b.style.opacity = '0'; gl.style.opacity = '0'; return }
  const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
  const out = tOut === Infinity ? 1 : 1 - smooth(tOut, tGone, t)
  const a = smooth(0, 0.2, tt) * out
  const p = press(t, tTap)
  const s = 1   // no size tweens on the buttons (the owner, 2026-12-14): it fades and rises in, presses as a tint, fades out
  const y = BTN_Y + 14 * (1 - spring(tt, 170, 26))
  b.style.opacity = String(a)
  b.style.transform = 'translate(' + (540 - 280) + 'px,' + (y - 59) + 'px) scale(' + s + ')'
  b.style.transformOrigin = '280px 59px'
  b.style.filter = p > 0.001 ? 'brightness(' + (1 - 0.14 * p).toFixed(3) + ')' : 'none'
  gl.style.opacity = (0.5 * a * (0.7 + 0.3 * (1 - pulse))).toFixed(3)
  gl.style.transform = 'translate(540px,' + y + 'px)'
}

win.FILM = { get DUR(): number { return DUR } }
void ready.then(() => { win.DURATION = DUR })
// the stage fitted to the window (the iframe tile on the assets page), again on every resize; the renderer's viewport
// is the film's own 1080 x 1920, so under it the stage stays as it is, as the original's
if (!win.__RENDER__) {
  const fit = (): void => { const k = Math.min(innerWidth / 1080, innerHeight / 1920); $('stage').style.transform = 'scale(' + k + ')' }
  fit(); addEventListener('resize', fit)
}
// the clock: nothing under the renderer, one held frame under ?t=; otherwise a loop over the MP4's length, each seek
// (which awaits the three films) finished before the next frame is asked for
startLive({ dur: LOOP_DUR, posterT: POSTER_T, seek })
`;export{e as default};