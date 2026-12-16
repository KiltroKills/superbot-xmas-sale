var e=`// The desktop reward sheet film, in TypeScript (the App films tab's "Reward sheet, desktop").
//
// A port of films/reward-sheet-scroll/desktop.html's script, line for line: the same constants, beats, springs and
// draw order, so seek(t) paints the same frame as the rendered MP4 at every t. The markup and styles are
// ts/reward-sheet-scroll/desktop.html's (the film page's own); startLive() plays it on a 10 s loop, the length of
// public/screens/superbot-xmas-reward-sheet-desktop.mp4.
//
// The sheet as a full page in the superbot desktop app window (the owner's image 1, at its 1487 x 1058 px): a pointer
// rests on +10,000 Credits in the prize grid (its tile lights, the others dim) and leaves; Day 1's present pops in,
// every countdown ticks, the top bar's gift, the heading's cat and the invite row's gift hop, the wordmark's hat sways.

import { spring, PRESETS } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

declare global {
  interface Window {
    /** The film's length in seconds, as the original page publishes it. */
    DUR?: number
  }
}

type Point = [x: number, y: number]

/** A gift tier's art and its natural size. */
interface Tier {
  readonly src: string
  readonly w: number
  readonly h: number
}

/** One prize tile in the grid: its frame, its two lines of words, its art and where it stands. */
interface PrizeItem {
  readonly id: string
  readonly d: HTMLDivElement
  readonly b: HTMLDivElement
  readonly s: HTMLDivElement
  readonly art: HTMLDivElement
  readonly im: HTMLImageElement
  readonly x: number
  readonly y: number
}

/** A countdown's text and the day prefix it carries ("3D "). */
interface Timer {
  readonly el: HTMLSpanElement
  readonly prefix: string
}

/** A card that draws the gift box loop on a canvas, from its own start frame. */
interface LoopCard {
  readonly ctx: CanvasRenderingContext2D
  readonly start: number
}

// ---- the film's constants (mockup px, image 1's 1487 x 1058 frame) ---------------------------
const DUR = 10.0
const SW = 1487, SH = 1058
const CX = 872                          // the main area's middle, which the PRIZES heading, the prize grid and the day grid share
// The two XMas Sale cards that stood under the wordmark (y 106-415) were taken out (the owner, 2026-12-15): the PRIZES
// heading moves up into their place, over the prize grid, and the day cards take the height left down to 30 px over
// the invite row
// the days: a 5 x 2 grid under the prize grid
// each day's header is two lines over its card: "Day #n", then its row of n presents and n/N (as the phone film's day rows)
const GX = 284, GW = 1176, DG = 15, DW = (GW - 4 * DG) / 5, DH = 174
const HY = [488, 488 + 32 + DH + 30], PY = HY.map((y) => y + 20), DT = HY.map((y) => y + 32)   // the grid ends at y 930
const colX = (c: number): number => GX + c * (DW + DG)
const TIMER0 = 14 * 3600 + 21 * 60 + 57  // image 1's Day 2 timer, 14H 21M 57S
const TIERS: readonly Tier[] = [
  { src: 'assets/t1-classic.png', w: 177, h: 203 },
  { src: 'assets/t2-duo.png',     w: 201, h: 212 },
  { src: 'assets/t3-stacked.png', w: 186, h: 281 },
  { src: 'assets/t4-pile.png',    w: 346, h: 300 },
  { src: 'assets/t5-heap.png',    w: 302, h: 305 },
]
const GIFT_K = 100 / 203                 // Classic 100 px tall, about Day 1's closed gift box; bigger tiers capped to fit the card
const LOOP_N = 218, LOOP_FPS = 192 / 5, LOOP_PX = 112, LOOP_START = 40   // the closed box ~90 px tall (one gift a day, no Free / Plus label over it)

const sheet = document.getElementById('sheet') as HTMLDivElement
const stage = document.getElementById('stage') as HTMLDivElement
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string | null, style: string | null, html?: string | null, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (style) e.style.cssText = style
  if (html != null) e.innerHTML = html
  ;(parent || sheet).appendChild(e)
  return e
}
const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c) }
const clock = (s: number): string => Math.floor(s / 3600) + 'H ' + (Math.floor(s / 60) % 60) + 'M ' + (s % 60) + 'S'
const lock = (fill: string, hole: string, size: number): string => '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" style="flex:none;display:block"><path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="' + fill + '" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="2.6" fill="' + fill + '"/><circle cx="12" cy="15.2" r="1.7" fill="' + hole + '"/></svg>'

// ---- PRIZES: the ribbon heading over every prize a present can hold -------------------------------
// The owner (2026-12-15, their image 1 and image 2): all the prizes you can earn, in a grid, each named like the gift
// films name it ("+500" over "Images"), in place of the row that scrolled. The prizes are the prize roll film's own list
// (../gift-open-roll: five credit piles, five Free Plus lengths, seven image packs, seven video packs) with its words,
// 12 x 2: credits then image packs on top, Free Plus then video packs under them, each run smallest first.
const PRIZES: readonly (readonly [id: string, big: string, small: string])[] = [
  ['credits-1000', '+1,000', 'Credits'], ['credits-2000', '+2,000', 'Credits'], ['credits-5000', '+5,000', 'Credits'],
  ['credits-10000', '+10,000', 'Credits'], ['credits-20000', '+20,000', 'Credits'],
  ['image-pack-10', '+10', 'Images'], ['image-pack-25', '+25', 'Images'], ['image-pack-50', '+50', 'Images'], ['image-pack-100', '+100', 'Images'],
  ['image-pack-250', '+250', 'Images'], ['image-pack-500', '+500', 'Images'], ['image-pack-1000', '+1,000', 'Images'],
  ['plus-day', '1 Day', 'Free Plus'], ['plus-3-days', '3 Days', 'Free Plus'], ['plus-week', '1 Week', 'Free Plus'],
  ['plus-1-month', '1 Month', 'Free Plus'], ['plus-3-months', '3 Months', 'Free Plus'],
  ['video-pack-5', '+5', 'Videos'], ['video-pack-10', '+10', 'Videos'], ['video-pack-25', '+25', 'Videos'], ['video-pack-50', '+50', 'Videos'],
  ['video-pack-100', '+100', 'Videos'], ['video-pack-250', '+250', 'Videos'], ['video-pack-500', '+500', 'Videos'],
]
const PZ_COLS = 12, PZ_GAP = 10, PZ_W = (GW - (PZ_COLS - 1) * PZ_GAP) / PZ_COLS, PZ_H = 128, PZ_T = 196
const PZ_BIG = 19, PZ_SMALL = 11.5, PZ_BIG_BASE = 27, PZ_SMALL_BASE = 42   // the words' px and baselines in a tile
const PRZ_VT = PZ_T - 62                   // the ribbon heading sits on this line, as it did over the row
const przItems: PrizeItem[] = PRIZES.map(([id, big, small], i) => {
  const x = GX + (i % PZ_COLS) * (PZ_W + PZ_GAP), y = PZ_T + Math.floor(i / PZ_COLS) * (PZ_H + PZ_GAP)
  const d = el('div', 'pz', 'left:' + x.toFixed(2) + 'px;top:' + y + 'px;width:' + PZ_W.toFixed(2) + 'px;height:' + PZ_H + 'px')
  const b = el('div', 'w big', null, '<span></span>', d); (b.firstChild as HTMLSpanElement).textContent = big
  const s = el('div', 'w small', null, '<span></span>', d); (s.firstChild as HTMLSpanElement).textContent = small
  const art = el('div', 'art', null, null, d)
  const im = document.createElement('img'); im.src = 'assets/prizes/' + id + '.png'; im.alt = ''
  art.appendChild(im)
  return { id, d, b, s, art, im, x, y }
})
// the pointer rests on +10,000 Credits, as the roll lands on it
const HOV = PRIZES.findIndex(([id]) => id === 'credits-10000')
const T_PIN = 3.85, T_ARRIVE = 4.6, T_LIFT = 4.58, T_OUT = 7.0, T_PLEAVE = T_OUT - 0.08
const measure = (n: HTMLElement): number => (n.firstChild as HTMLElement).offsetWidth
const BAN_K = 0.9
const BAN_MAXW = 986 / BAN_K        // as wide as the two sale cards were, at most, in banner px
// The ribbon heading (the owner, 2026-12-14: "BIGGER PRESENTS = BETTER PRIZES" in place of "PRIZES"): the gift box cat over
// a purple band with a folded tail either side. The band fits its words with clean padding, BAN_PAD clear of the cat on
// the left and BAN_PAD on the right; the right tail follows the band's end and the heading stays centred over the main area (scaled by BAN_K, under the wordmark). The type
// keeps the old 28 px unless the heading would be wider than BAN_MAXW, when it shrinks to fit. Sized in fitBanner() once
// the fonts have loaded.
const BAN_TEXT = 'BIGGER PRESENTS = BETTER PRIZES', BAN_PAD = 20, BAN_ICON_R = 82   // the cat's right edge, banner px
const przBan = el('div', null, 'top:' + (PRZ_VT - 20.4) + 'px;transform:scale(' + BAN_K + ')'); przBan.id = 'przBan'
przBan.innerHTML = '<svg height="84" aria-hidden="true"></svg>' +
  '<div id="przBand"><i id="przShine"></i><span>' + BAN_TEXT + '</span></div><img id="przIcon" src="assets/prizes/prizes-icon.png" alt="">'
const przShine = przBan.querySelector('#przShine') as HTMLElement, przIcon = przBan.querySelector('#przIcon') as HTMLImageElement
let banBandW = 236       // the band's width once fitted; the shine crosses all of it
function fitBanner(): void {
  const band = przBan.querySelector('#przBand') as HTMLDivElement, span = band.querySelector('span') as HTMLSpanElement, svg = przBan.querySelector('svg') as SVGSVGElement
  band.style.padding = '0 ' + BAN_PAD + 'px 0 ' + (BAN_ICON_R - 50 + BAN_PAD) + 'px'
  span.style.fontSize = '28px'
  const chrome = 50 + (BAN_ICON_R - 50 + BAN_PAD) + BAN_PAD + 24     // band's left edge, both paddings, the right tail past the band
  if (chrome + span.offsetWidth > BAN_MAXW) span.style.fontSize = (28 * (BAN_MAXW - chrome) / span.offsetWidth).toFixed(2) + 'px'
  banBandW = band.offsetWidth
  const d = banBandW - 236, W = 310 + d          // the old 310 x 84 box, its band 236 wide from x 50
  svg.setAttribute('width', String(W)); svg.setAttribute('viewBox', '0 0 ' + W + ' 84')
  svg.innerHTML = '<polygon points="64,42 28,42 39,60 28,78 64,78" fill="#5C16A6"/><polygon points="64,70 50,70 50,78" fill="#38096B"/>' +
    '<polygon points="' + ([[272, 42], [308, 42], [297, 60], [308, 78], [272, 78]] as Point[]).map(([x, y]) => (x + d) + ',' + y).join(' ') + '" fill="#5C16A6"/>' +
    '<polygon points="' + ([[272, 70], [286, 70], [286, 78]] as Point[]).map(([x, y]) => (x + d) + ',' + y).join(' ') + '" fill="#38096B"/>'
  przBan.style.width = W + 'px'
  przBan.style.left = (CX - W * BAN_K / 2) + 'px'
}

// ---- the days -------------------------------------------------------------------------------------
const timers: Timer[] = []      // [{el, prefix}]
const loopCards: LoopCard[] = []
// a present slot hugs its gift body (542 x 621) at 16 px tall, SLOT_GAP of its width apart; the row keeps that size while
// n slots fit beside the count and shrinks evenly past it (only Day 10's ten do), as the phone film's rule
const PH = 16, PRES_RATIO = 542 / 621, PW = PH * PRES_RATIO, SLOT_GAP = 0.45, SLOT_SPACE = DW - 30 - 8 - 8
const GLOW_W = 922 / 542, GLOW_H = 1001 / 621, GLOW_X = 190 / 542, GLOW_Y = 190 / 621
let dayOne: HTMLImageElement | null = null, xplabel: HTMLSpanElement | null = null
for (let n = 1; n <= 10; n++) {
  const r = n <= 5 ? 0 : 1, c = (n - 1) % 5
  const x = colX(c), top = DT[r], locked = n > 1
  const tier = TIERS[Math.ceil(n / 2) - 1]
  const prefix = n >= 3 ? (n - 2) + 'D ' : ''
  // the header: Day #n over the day's n presents (grey until earned; Day 1's one pops in glowing) and n/N, centred over the card
  const hw = Math.min(PW, SLOT_SPACE / (n + (n - 1) * SLOT_GAP)), hh = hw / PRES_RATIO
  const grey = 'left:0;top:0;width:' + hw.toFixed(2) + 'px;height:' + hh.toFixed(2) + 'px'
  const glow = 'left:' + (-hw * GLOW_X).toFixed(2) + 'px;top:' + (-hh * GLOW_Y).toFixed(2) + 'px;width:' + (hw * GLOW_W).toFixed(2) + 'px;height:' + (hh * GLOW_H).toFixed(2) + 'px'
  el('div', 'dhead', 'left:' + x + 'px;top:' + (HY[r] - 10) + 'px;width:' + DW + 'px',
    '<span class="dday" style="color:' + (locked ? '#A8A8A8' : '#E8E8E8') + '">Day #' + n + '</span>')
  const h = el('div', 'dprog', 'left:' + x + 'px;top:' + (PY[r] - 10) + 'px;width:' + DW + 'px',
    '<div class="pres" style="gap:' + (hw * SLOT_GAP).toFixed(2) + 'px">' + Array.from({ length: n }, () =>
      '<span class="ps" style="width:' + hw.toFixed(2) + 'px;height:' + hh.toFixed(2) + 'px"><img src="assets/present/present-grey.png" alt="" style="' + grey + '">' +
      (locked ? '' : '<img class="pc" src="assets/present/present-glow.png" alt="" style="' + glow + ';opacity:0">') + '</span>').join('') + '</div>' +
    '<span class="dcount" style="color:' + (locked ? '#B0B0B0' : '#FFFFFF') + '">0/' + n + '</span>')
  if (!locked) { dayOne = h.querySelector<HTMLImageElement>('img.pc'); xplabel = h.querySelector<HTMLSpanElement>('.dcount') }
  // one reward a day (the owner, 2026-12-14: no more Plus tier, their image 1): the card's gift centred over a CLAIM
  // as wide as the card, BM in from its sides and bottom; the gift's bottom sits 7 px above it
  el('div', 'frame', 'left:' + x + 'px;top:' + top + 'px;width:' + DW + 'px;height:' + DH + 'px')
  const hc = x + DW / 2, BM = 11, gb = top + DH - BM - 32 - 7
  if (n === 1) {
    // the lid's highest point (the frames' top row) stays 5 px inside the card
    const cv = el('canvas', 'gift', 'left:' + (hc - LOOP_PX / 2) + 'px;top:' + (gb - 0.907 * LOOP_PX) + 'px;width:' + LOOP_PX + 'px;height:' + LOOP_PX + 'px')
    cv.width = cv.height = 300
    loopCards.push({ ctx: cv.getContext('2d') as CanvasRenderingContext2D, start: LOOP_START })
  } else {
    const k = Math.min(GIFT_K, 104 / tier.h, 170 / tier.w), gw = tier.w * k, gh = tier.h * k
    const g = el('img', 'gift blur', 'left:' + (hc - gw / 2) + 'px;top:' + (gb - gh) + 'px;width:' + gw + 'px;height:' + gh + 'px')
    g.src = tier.src; g.alt = ''
  }
  const bl = x + BM, bt = top + DH - BM - 32, bw = DW - 2 * BM
  if (!locked) el('div', 'btn', 'left:' + bl + 'px;top:' + bt + 'px;width:' + bw + 'px;height:32px', 'CLAIM')
  else {
    const b = el('div', 'btn locked', 'left:' + bl + 'px;top:' + bt + 'px;width:' + bw + 'px;height:32px', '<span></span>')
    timers.push({ el: b.querySelector('span') as HTMLSpanElement, prefix })
  }
  if (locked) {
    const p = el('div', 'mid', 'left:' + (x + DW / 2) + 'px;top:' + (top + 92) + 'px', lock('#F4F4F4', '#141418', 16) + '<span></span>')
    timers.push({ el: p.querySelector('span') as HTMLSpanElement, prefix })
  }
}
// Day 1 (unlocked) always draws its glowing present and its count
const dayOneImg = dayOne as HTMLImageElement, xpLabel = xplabel as HTMLSpanElement

// ---- Invite a friend, get a mystery gift (one row along the bottom) --------------------------------
const invGift = el('img', null, null); invGift.id = 'invGift'; invGift.src = 'assets/t1-classic.png'; invGift.alt = ''
const invT = el('div', 'abs', 'left:356px;top:0;font:800 24.5px/1 InterV,sans-serif;letter-spacing:-.01em;color:#fff;white-space:nowrap', 'Invite a friend, get a mystery gift')
el('div', 'ivB', 'left:737px;top:973px;width:175px;font-size:21px', '<svg class="ic" viewBox="0 0 175 42" width="175" height="42" style="left:0;top:0"><rect x=".9" y=".9" width="173.2" height="40.2" rx="10" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 3.6"/></svg><span style="position:relative">SUPER-7K2Q</span>')
el('div', 'ivB fill', 'left:922px;top:973px;width:81px', 'COPY')
el('div', 'ivB line', 'left:1013px;top:973px;width:91px', 'SHARE')
el('div', 'ivB', 'left:1115px;top:973px;width:237px;justify-content:flex-start;padding-left:17px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.62);background:rgba(0,0,0,.25);font-weight:600;color:rgb(147,146,147)', "Enter a friend's code")
el('div', 'ivB fill', 'left:1362px;top:973px;width:97px', 'REDEEM')

// the pointer goes over everything
const ptr = document.getElementById('ptr') as unknown as SVGSVGElement; stage.appendChild(ptr)

// ---- layout(w, h): fit the 1487 x 1058 stage to the viewport (and again whenever the window or iframe resizes) -----
function layout(w: number, h: number): void {
  const k = Math.min(w / SW, h / SH)
  stage.style.transform = 'scale(' + k + ')'
  stage.style.left = (w - SW * k) / 2 + 'px'
  stage.style.top = (h - SH * k) / 2 + 'px'
}
addEventListener('resize', () => layout(innerWidth, innerHeight))
const loopFrames: HTMLImageElement[] = []
for (let i = 1; i <= LOOP_N; i++) { const im = new Image(); im.src = 'assets/giftloop/f' + String(i).padStart(3, '0') + '.png'; loopFrames.push(im) }
const hatEl = document.getElementById('hat') as HTMLImageElement
const tbGift = document.getElementById('tbGift') as HTMLImageElement, tbBadge = document.getElementById('tbBadge') as HTMLDivElement

let ptrRest: Point = [630, 284]
const P_IN: Point = [905, 650], P_OUT: Point = [470, 560]      // in over Day 3's card, out down-left, as the phone film's pointer
const ready: Promise<void> = (async () => {
  layout(innerWidth, innerHeight)
  await Promise.all([...document.images, ...loopFrames].map((i) => i.decode()))
  await document.fonts.ready
  fitBanner()
  xpLabel.textContent = '1/1'
  xpLabel.style.minWidth = xpLabel.offsetWidth + 'px'
  // the invite line ends 20 px before the code box, its baseline on the row's
  { let fs = 24.5; if (invT.offsetWidth > 361) { fs = 24.5 * 361 / invT.offsetWidth; invT.style.fontSize = fs + 'px' } invT.style.top = (1003 - 0.727 * fs) + 'px' }
  // the prizes' words: one size for every tile, the largest at which the widest word fits 5 px in from the tile's sides,
  // set on their baselines (Inter's cap height is 0.727 em)
  let fb = PZ_BIG, fs = PZ_SMALL
  for (const it of przItems) { it.b.style.fontSize = fb + 'px'; it.s.style.fontSize = fs + 'px' }
  const room = PZ_W - 10
  const wb = Math.max(...przItems.map((it) => measure(it.b))), ws = Math.max(...przItems.map((it) => measure(it.s)))
  if (wb > room) fb = PZ_BIG * room / wb
  if (ws > room) fs = PZ_SMALL * room / ws
  for (const it of przItems) {
    it.b.style.fontSize = fb + 'px'; it.b.style.top = (PZ_BIG_BASE - 0.727 * fb) + 'px'
    it.s.style.fontSize = fs + 'px'; it.s.style.top = (PZ_SMALL_BASE - 0.727 * fs) + 'px'
  }
  // the pointer's tip rests on the hovered prize's art, a little right of its middle
  const h = przItems[HOV]
  ptrRest = [h.x + PZ_W / 2 + 6, h.y + PZ_H - 8 - h.im.offsetHeight * 0.5]
})()

// the pointer's path: in over Day 3, up onto +10,000 Credits (hover), then away; each glide eased in and out on a slight arc
const glide = (a: Point, b: Point, u: number, bow: number): Point => {
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1
  const arc = bow * Math.sin(Math.PI * e)
  return [a[0] + dx * e - dy / len * arc, a[1] + dy * e + dx / len * arc]
}
function pointerAt(t: number): Point {
  const u = (a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)))
  if (t < T_PLEAVE) return glide(P_IN, ptrRest, u(T_PIN, T_ARRIVE), 30)
  return glide(ptrRest, P_OUT, u(T_PLEAVE, T_PLEAVE + 0.55), -20)
}

/** Paints the instant t (s) from scratch. */
async function seek(t: number): Promise<void> {
  await ready
  // Day 1 earns its present: it pops in glowing over its grey place and the count goes 0/1 to 1/1
  {
    const ti = 0.25
    dayOneImg.style.opacity = String(t >= ti ? Math.min(1, (t - ti) / 0.05) : 0)
    dayOneImg.style.transform = 'scale(' + (0.55 + 0.45 * spring(t - ti, PRESETS.playful.k, PRESETS.playful.d)) + ')'
    xpLabel.textContent = (t >= ti ? 1 : 0) + '/1'
  }
  // PRIZES: the grid stands still; under the pointer the hovered tile's edge lights, its art lifts and the other tiles
  // dim, all eased back as it leaves; the heading's cat hops, a shine crosses the ribbon
  {
    const hov = smooth((t - T_LIFT) / 0.18) * (1 - smooth((t - T_OUT) / 0.2))
    const lift = (t > T_LIFT ? spring(t - T_LIFT, 260, 18) : 0) * (1 - smooth((t - T_OUT) / 0.22))
    przItems.forEach((it, i) => {
      if (i === HOV) {
        it.art.style.transform = 'translateY(' + (-4 * lift).toFixed(2) + 'px) scale(' + (1 + 0.1 * lift).toFixed(4) + ')'
        it.d.style.borderColor = 'rgba(' + Math.round(108 + 147 * hov) + ',' + Math.round(111 + 144 * hov) + ',' + Math.round(117 + 138 * hov) + ',' + (0.6 - 0.05 * hov).toFixed(3) + ')'
      } else {
        it.d.style.opacity = String(1 - 0.45 * hov)
      }
    })
    const iu = ((t - 0.6) % 2.6 + 2.6) % 2.6
    const iw = t >= 0.6 ? 8 * Math.exp(-5 * iu) * Math.sin(2 * Math.PI * 3.8 * iu) : 0
    const ih = t >= 0.6 && iu < 0.34 ? Math.sin(Math.PI * iu / 0.34) : 0
    przIcon.style.transform = 'translateY(' + (-6 * ih) + 'px) rotate(' + iw + 'deg) scale(' + (1 + 0.05 * ih) + ')'
    const su = ((t - 0.9) % 3.2 + 3.2) % 3.2
    const sx = t >= 0.9 && su < 0.75 ? -60 + (banBandW + 104) * smooth(su / 0.75) : -60   // across the whole fitted band
    przShine.style.transform = 'translateX(' + sx + 'px) skewX(-20deg)'
  }
  // the pointer
  {
    const [px, py] = pointerAt(t)
    const a = Math.min(smooth((t - T_PIN) / 0.15), 1 - smooth((t - T_PLEAVE - 0.22) / 0.3))
    ptr.style.opacity = String(a)
    ptr.style.transform = 'translate(' + (px - 2) + 'px,' + (py - 2) + 'px)'
  }
  // Day 1's gift loop at its own 38.4 fps
  for (const lc of loopCards) {
    const f = ((lc.start + Math.floor(t * LOOP_FPS)) % LOOP_N + LOOP_N) % LOOP_N
    lc.ctx.clearRect(0, 0, 300, 300); lc.ctx.drawImage(loopFrames[f], 0, 0)
  }
  // the top bar's gift: every 2 s a little hop and a damped wiggle about its base, its badge popping with it
  {
    const T0 = 0.35, PER = 2.0
    const u = ((t - T0) % PER + PER) % PER
    const wig = t < T0 ? 0 : 11 * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 4.2 * u)
    const hop = u < 0.32 && t >= T0 ? Math.sin(Math.PI * u / 0.32) : 0
    tbGift.style.transform = 'translateY(' + (-3 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.06 * hop) + ')'
    const pop = u > 0.05 && u < 0.35 && t >= T0 ? Math.sin(Math.PI * (u - 0.05) / 0.3) : 0
    tbBadge.style.transform = 'scale(' + (1 + 0.18 * pop) + ')'
  }
  // the invite row's mystery gift: a softer hop and wiggle every 2.4 s, out of step with the top bar's
  {
    const u = ((t - 1.15) % 2.4 + 2.4) % 2.4
    const on = t >= 1.15
    const wig = on ? 7 * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 3.6 * u) : 0
    const hop = on && u < 0.36 ? Math.sin(Math.PI * u / 0.36) : 0
    invGift.style.transform = 'translateY(' + (-5 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.04 * hop) + ')'
  }
  hatEl.style.transform = 'rotate(' + 5 * Math.sin(2 * Math.PI * t / 2.2) + 'deg)'
  // every day's countdown ticks down one second per film second
  const txt = clock(TIMER0 - Math.floor(t))
  for (const tm of timers) tm.el.textContent = tm.prefix + txt
}

window.DUR = DUR
// The live clock (in place of the page's requestAnimationFrame loop): the renderer, ?t= and ?driven=1 drive seek
// themselves; the poster frame is the film's at 0.8 s.
startLive({ dur: DUR, posterT: 0.8, seek })
`;export{e as default};