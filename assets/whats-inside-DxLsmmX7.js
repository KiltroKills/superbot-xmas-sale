var e=`// The phone reward sheet's What's inside cut, in TypeScript only (the Typescript tab; no film page or MP4 behind it).
//
// The owner's ask of 2026-12-16: "Remake image 1 to match image 2", image 1 being the phone reward sheet film
// (ts/reward-sheet-scroll/index.html, played by index.ts) and image 2 their phone mockup (films/reward-sheet-scroll/refs/
// whats-inside-phone.png). This page is index.ts with two changes, everything else kept as it is there (the top bar, the
// wordmark and its swaying hat, the falling flakes, the white wave, the grabber, the day header rows, Day 1's gift box loop
// over CLAIM, the invite row, the 16.4 s loop and its beats):
//
//   - In place of the PRIZES ribbon, the prize row, its pointer and its tooltip: image 2's "What's inside / How it works"
//     card, its carousel arrows and the row of snowflakes under it (whats-inside/card.ts, laid out in whats-inside/layout.ts).
//   - The locked days (2 to 10) as image 2 draws Day #2: the day's gift grey and sharp under a padlock, over a dark pill with
//     a clock and the time left ("23h 59m", "1d 23h 59m" ...), static (whats-inside/locked.ts); no blurred bar under it.
//     Their cards are image 2's 186 px, the rows 11.5 px under the card above, so the sheet is shorter and the scroll
//     distances follow (they are computed from the layout, so the sheet still lands on the invite row).
//
// startLive() plays it on its 16.4 s loop, the poster at 1.0 s (the opening hold, the frame held against image 2).

import { spring, mulberry32, PRESETS } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'
import { appTopBarReady, buildAppTopBar } from '../runtime/app-top-bar.ts'
import { buildWhatsInside } from './whats-inside/card.ts'
import { DAY1_H, HEAD_H, LOCK_H, LOCKED, ROW_GAP, TOP_DY } from './whats-inside/layout.ts'
import { clockSvg, padlockSvg, timeLeft } from './whats-inside/locked.ts'


/** Day 1's animated gift box: the canvas it is drawn on and the loop frame it shows at t = 0. */
interface LoopCard {
  readonly ctx: CanvasRenderingContext2D
  readonly start: number
}

/** A line of the invite section, sized once the fonts load from its mockup cap height and width. */
interface InvText {
  readonly d: HTMLDivElement
  readonly s: HTMLSpanElement
  readonly baseline: number
  readonly F: number
  readonly maxW: number
}

type FlakeKind = 'big' | 'small' | 'dot'

/** A falling snowflake: drawn once from the fixed seed, every position closed-form in t. */
interface Flake {
  readonly node: HTMLElement
  readonly kind: FlakeKind
  readonly x0: number
  readonly y0: number
  readonly v: number
  readonly amp: number
  readonly f: number
  readonly ph: number
  readonly rot0: number
  readonly spin: number
}

// ---- the film's constants (index.ts's, the days re-laid as image 2) ----------------------------
const DUR = 16.4
const S = 942 / 720                 // mockup (834-wide canvas) px -> app-phone px
const OX = 58, OY = 44              // phone's top-left in the mockup canvas
const PHONE_H = 1670
const SNOW = 375                    // mean bottom of the snow edge, app px
// the day rows: Day 1's header at 800 (386 + TOP_DY) over its 210 px card, then every locked day's header ROW_GAP under the
// card above it, over a LOCK_H card
const dayTop = (n: number): number => 386 + TOP_DY + (n === 1 ? 0 : HEAD_H + DAY1_H + ROW_GAP + (n - 2) * (HEAD_H + LOCK_H + ROW_GAP))
const frameTop = (n: number): number => dayTop(n) + HEAD_H
const frameH = (n: number): number => (n === 1 ? DAY1_H : LOCK_H)
const DAY10_END = frameTop(10) + LOCK_H
// the invite section sits under Day 10; it was laid out at y 833.5-1173.3 and is moved down as one block
const INV_GAP = 48, INV_TOP = 833.5, INV_BOTTOM = 1173.3
const INV_DY = DAY10_END + INV_GAP - INV_TOP
const CONTENT_END = DAY10_END + 78 + INV_GAP + (INV_BOTTOM - INV_TOP)   // + image 1's bottom gap under the invite section
const MAX_S = (CONTENT_END - OY) * S - PHONE_H
// A locked day's gift is image 2's Day #2: Day 1's gift box with the cat peeking out under its tilted lid, grey. It is the
// gift loop's frame at the poster moment (LOOP_START + 1.0 s of the loop: f140.png, the pose Day 1 holds in image 2),
// held still, drawn at image 2's size for it (about 0.86 of Day 1's), its box's foot on LOCKED.giftFoot like the Classic
// gift it replaced (the owner's ask, "match image 2"; the run review of 2026-12-16 read Day #2's art).
const LOCKED_SRC = 'assets/giftloop/f140.png'
const LOCKED_PX = 119

// ---- scroll stops: the screen at rest, then each pair of days (one tier) centred ----
const viewCentre = (SNOW + PHONE_H) / 2
const pairCentre = (k: number): number => {           // days 2k+1 and 2k+2, k = 1..4
  const top = dayTop(2 * k + 1), bottom = frameTop(2 * k + 2) + frameH(2 * k + 2)
  return ((top + bottom) / 2 - OY) * S
}
// Opening: Day 1's one present pops in at XP_T + 0.2 s and its count goes 0/1 to 1/1 (see seek).
const XP_T = 0.05
// Scroll in tier steps, as a person demoing the calendar would: each move is a critically damped spring (k 120, d 22,
// z 1.0) that lands one pair of days (one gift tier) centred and rests there ~0.5 s; the last reaches the end of the
// sheet and rubber-bands (d 15.8, z 0.72, ~4% overshoot) before it settles. Each step's spring is averaged over a 0.12 s
// window (a finger ramping up), so a move eases in instead of jumping to speed on its first frame.
const STEP = { k: 120, d: 22 } as const
const LAND = { k: 120, d: 15.8 } as const
const RAMP = 0.12, TAPS = 9
const eased = (u: number, k: number, d: number): number => { let s = 0; for (let j = 0; j < TAPS; j++) s += spring(u - (RAMP * j) / (TAPS - 1), k, d); return s / TAPS }
const rest = (k: number): number => Math.min(MAX_S, pairCentre(k) - viewCentre)
const T_DAYS = 10.6                 // holds on the What's inside card and Day 1 until 10.6 s
const STEPS: readonly (readonly [t0: number, y: number])[] = [[T_DAYS, rest(1)], [T_DAYS + 1.15, rest(2)], [T_DAYS + 2.4, rest(3)]]
const T_LAND = T_DAYS + 3.6         // lands on Days 9-10 and the invite section under them
function scrollAt(t: number): number {
  let y = 0, prev = 0
  for (const [t0, x] of STEPS) { y += (x - prev) * eased(t - t0, STEP.k, STEP.d); prev = x }
  return y + (MAX_S - prev) * eased(t - T_LAND, LAND.k, LAND.d)
}
const MOVES = [STEPS[0][0]]
const SETTLE = T_LAND + 0.9

// ---- build the sheet once ---------------------------------------------------------
const content = document.getElementById('content') as HTMLDivElement
content.style.transform = 'scale(' + S + ') translate(' + (-OX) + 'px,' + (-OY) + 'px)'
const loopCards: LoopCard[] = [] // Day 1's animated gift
const LOOP_N = 218, LOOP_FPS = 192 / 5, LOOP_PX = 138
const LOOP_START = 101  // frame shown at t = 0 (index.ts: 40): the cat is up ~0.5-1.8 s, peeking at the poster frame as in image 2
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string | null, style: string | null, html?: string | null): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (style) e.style.cssText = style
  if (html != null) e.innerHTML = html
  content.appendChild(e)
  return e
}
// the sheet's grabber stays put at the top of the sheet while the days scroll under it
const grab = document.createElement('div'); grab.className = 'grab'
const pinned = document.getElementById('pinned') as HTMLDivElement
pinned.style.transform = content.style.transform
pinned.appendChild(grab)

// ---- the What's inside card, its arrows and the snowflake row (where the PRIZES heading and row were) ----
const whatsInside = buildWhatsInside(content, DUR)

// present row sizing (owner, 2026-12-13: no prize gift box in the row, and the presents you collect a size up): each
// present's slot hugs its gift body (542x621), as tall as the 32 px row, with a gap of SLOT_GAP of its width between
// them; SLOT_SPACE is the width left for slots once "Day #10" (108), "0/10" (~43) and the row's two 14 px gaps are taken
// from 584, which fits Day 10's ten at full size. The earned one is present-glow.png, the same body with a 190 px glow
// all round (922x1001), drawn over the slot
const SLOT_H = 32, SLOT_RATIO = 542 / 621, SLOT_W = SLOT_H * SLOT_RATIO, SLOT_GAP = 0.45, SLOT_SPACE = 584 - 108 - 43 - 4 - 2 * 14
const BODY = 1

const GIFT_RATIO = 542 / 621, GLOW_W = 922 / 542, GLOW_H = 1001 / 621, GLOW_X = 190 / 542, GLOW_Y = 190 / 621
for (let n = 1; n <= 10; n++) {
  const locked = n > 1
  // the day's progress after "Day #n": n presents (grey until earned) and an 0/n count. Presents keep their full
  // size while n slots fit the row (all ten days at these sizes) and would shrink evenly past that, so the count
  // always ends inside the 584 px row. Image 2 draws a locked day's "Day #n" and count as bright as Day 1's
  const hw = Math.min(SLOT_W, SLOT_SPACE / (n + (n - 1) * SLOT_GAP)), hh = hw / SLOT_RATIO
  const bh = hh * BODY, bw = bh * GIFT_RATIO, bx = (hw - bw) / 2, by = (hh - bh) / 2   // the gift body, centred in the slot
  const grey = 'left:' + bx.toFixed(2) + 'px;top:' + by.toFixed(2) + 'px;width:' + bw.toFixed(2) + 'px;height:' + bh.toFixed(2) + 'px'
  const glow = 'left:' + (bx - bw * GLOW_X).toFixed(2) + 'px;top:' + (by - bh * GLOW_Y).toFixed(2) + 'px;width:' + (bw * GLOW_W).toFixed(2) + 'px;height:' + (bh * GLOW_H).toFixed(2) + 'px'
  el('div', 'inl', 'top:' + dayTop(n) + 'px',
    '<span class="day">Day #' + n + '</span>' +
    '<div class="pres" style="gap:' + (hw * SLOT_GAP).toFixed(2) + 'px">' + Array.from({ length: n }, (_, i) => '<span class="ps" style="width:' + hw.toFixed(2) + 'px;height:' + hh.toFixed(2) + 'px"><img class="pg" src="assets/present/present-grey.png" alt="" style="' + grey + '">' +
      (locked ? '' : '<img class="pc" data-k="' + i + '" src="assets/present/present-glow.png" alt="" style="' + glow + ';opacity:0">') + '</span>').join('') + '</div>' +
    '<span class="hcount tab"' + (locked ? '' : ' id="xplabel"') + ' style="color:#FFFFFF">0/' + n + '</span>')
  // one reward a day: one card across the row
  const ft = frameTop(n)
  el('div', 'frame', 'left:126px;top:' + ft + 'px;width:584px;height:' + frameH(n) + 'px')
  if (n === 1) {
    // the XMas Sale page's animated gift box (opens, the cat peeks out, closes), 138px square:
    // the box's bottom sits 12px above CLAIM like the other gifts, the lid's highest point stays inside the card
    const c = el('canvas', 'gift', 'left:' + (418 - LOOP_PX / 2) + 'px;top:' + (ft + 130 - 0.907 * LOOP_PX) + 'px;width:' + LOOP_PX + 'px;height:' + LOOP_PX + 'px')
    c.width = c.height = 300
    loopCards.push({ ctx: c.getContext('2d') as CanvasRenderingContext2D, start: LOOP_START })
    el('div', 'btn', 'left:142px;top:' + (ft + 142) + 'px;width:552px;height:52px', 'CLAIM')
  } else {
    // image 2's locked day: the open gift box with the cat peeking, grey (not blurred), a padlock on its front, the clock pill under it
    const g = el('img', 'gift grey', 'left:' + (418 - LOCKED_PX / 2) + 'px;top:' + (ft + LOCKED.giftFoot - 0.907 * LOCKED_PX).toFixed(2) + 'px;width:' + LOCKED_PX + 'px;height:' + LOCKED_PX + 'px')
    g.src = LOCKED_SRC; g.alt = ''
    el('div', 'lock', 'left:' + (418 - LOCKED.lockW / 2) + 'px;top:' + (ft + LOCKED.lockTop) + 'px;width:' + LOCKED.lockW + 'px;height:' + LOCKED.lockH + 'px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))', padlockSvg())
    el('div', 'pill tab', 'left:418px;top:' + (ft + LOCKED.pillTop) + 'px;height:' + LOCKED.pillH + 'px;padding:0 ' + LOCKED.pillPad + 'px;transform:translateX(-50%)',
      clockSvg() + '<span>' + timeLeft(n) + '</span>')
  }
}

// ---- "Invite a friend, get a mystery gift" under Day 10 (the user's mockup, rebuilt in mockup px) ----
const invBox = el('div', null, 'position:absolute;left:0;top:' + INV_DY + 'px;width:834px;height:0')
function elI<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string | null, style: string | null, html?: string | null): HTMLElementTagNameMap[K] { const n = el(tag, cls, style, html); invBox.appendChild(n); return n }
const invTexts: InvText[] = []
function invText(txt: string, x: number, baseline: number, F: number, maxW: number, color: string, weight: number, left?: boolean): HTMLDivElement {
  const d = elI('div', 'invT' + (left ? ' l' : ''), (left ? 'left:' + x + 'px' : 'left:' + (x - 400) + 'px;width:800px') + ';color:' + color + ';font-weight:' + weight, null)
  const s = document.createElement('span'); s.textContent = txt; d.appendChild(s)
  invTexts.push({ d, s, baseline, F, maxW }); return d
}
function invImg(src: string, x: number, y: number, w: number, h: number, id?: string): HTMLImageElement { const i = elI('img', 'invI', 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px'); i.src = src; i.alt = ''; if (id) i.id = id; return i }
invText('Invite a friend, get a mystery gift', 418, 858.1, 33.8, 572, '#FFFFFF', 800)
const invGift = invImg('assets/t1-classic.png', 140.6, 879.8, 141, 161.6, 'invGift')
for (const [x, w] of [[307.4, 119.1], [445.4, 119.5], [583.8, 119.1]] as const) elI('div', 'invTile', 'left:' + x + 'px;top:899.2px;width:' + w + 'px;height:118.1px')
invImg('assets/invite/inv-coin.png', 334, 916, 66, 54)
invImg('assets/sale/sale-stack.png', 466.2, 910, 78, 62)
invImg('assets/invite/inv-crown.png', 607.4, 914, 72, 56)
invText('Credits', 367, 1001.3, 24.5, 104, '#FFFFFF', 800)
invText('Images', 505.2, 1001.3, 24.5, 104, '#FFFFFF', 800)
invText('Plus', 643.4, 1001.3, 24.5, 104, '#FFFFFF', 800)
elI('div', 'invDash', 'left:126px;top:1053.7px;width:284.4px;height:57.7px', '<svg viewBox="0 0 284.4 57.7" width="284.4" height="57.7" style="display:block;overflow:visible"><rect x="0.9" y="0.9" width="282.6" height="55.9" rx="13.3" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-dasharray="7 3.9"/></svg>')
invText('SUPER-7K2Q', 268.2, 1096.7, 37, 216, '#FFFFFF', 800)
elI('div', 'invBtn fill', 'left:421.3px;top:1055.6px;width:135.1px;height:53.4px')
invText('COPY', 488.9, 1090.4, 25.3, 80, '#111111', 800)
elI('div', 'invBtn line', 'left:568.3px;top:1056.1px;width:141.7px;height:53.4px')
invText('SHARE', 639.2, 1090.9, 25.3, 92, '#FFFFFF', 800)
elI('div', 'invBtn line', 'left:126px;top:1120.8px;width:430.4px;height:52.4px;background:rgba(0,0,0,.25)')
invText("Enter a friend's code", 150.1, 1155.7, 25.3, 250, 'rgb(147,146,147)', 700, true)
elI('div', 'invBtn fill', 'left:567.8px;top:1121.7px;width:142.2px;height:51.6px')
invText('REDEEM', 638.9, 1156.2, 25.3, 106, '#111111', 800)

const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c) }

// ---- layout(w, h): fit the 1080x1920 stage to the viewport (and again on resize: the page plays in an iframe tile) ----
function layout(w: number, h: number): void {
  const k = Math.min(w / 1080, h / 1920)
  const stage = document.getElementById('stage') as HTMLDivElement
  stage.style.transform = 'scale(' + k + ')'
  stage.style.left = (w - 1080 * k) / 2 + 'px'
  stage.style.top = (h - 1920 * k) / 2 + 'px'
}
addEventListener('resize', () => layout(innerWidth, innerHeight))

const loopFrames: HTMLImageElement[] = []
for (let i = 1; i <= LOOP_N; i++) { const im = new Image(); im.src = 'assets/giftloop/f' + String(i).padStart(3, '0') + '.png'; loopFrames.push(im) }
// falling snow: constants drawn once from a fixed seed; every position is closed-form in t
const SNOW_H = 221, SNOW_SPAN = SNOW_H + 34
const SNOW_ALPHA = 0.45                // falling flakes at most 45% opaque
const snowEl = document.getElementById('snow') as HTMLDivElement
const flakes: Flake[] = (() => {
  const r = mulberry32(7), out: Flake[] = []
  for (let i = 0; i < 24; i++) {                       // 24 flakes (was 52)
    const kind: FlakeKind = i < 4 ? 'big' : i < 10 ? 'small' : 'dot'
    let node: HTMLElement
    if (kind === 'dot') { node = document.createElement('i'); const d = 2.6 + r() * 2.4; node.style.width = node.style.height = d + 'px' }
    else { const img = document.createElement('img'); img.src = 'assets/flake-' + kind + '.png'; img.alt = ''; const sc = kind === 'big' ? 0.75 + r() * 0.3 : 0.7 + r() * 0.35; img.style.width = (kind === 'big' ? 35 : 28) * sc + 'px'; node = img }
    snowEl.appendChild(node)
    out.push({ node, kind, x0: r() * 942, y0: r() * SNOW_SPAN, v: 0.7 * (kind === 'dot' ? 26 + r() * 22 : 18 + r() * 16),   // 30% slower
      amp: 3 + r() * 7, f: 0.18 + r() * 0.25, ph: r() * Math.PI * 2, rot0: r() * 60, spin: (r() - 0.5) * 50 })
  }
  return out
})()
const hatEl = document.getElementById('hat') as HTMLImageElement
// the app's top bar over the one header-bg.png carries: "New chat", incognito, the gift with its red "1" (ids giftIcon,
// giftImg and giftBadge, which the claim flow restyles), the palette, share and the context ring
const appBar = buildAppTopBar(document.getElementById('appbar') as HTMLDivElement, {
  title: 'New chat', incognito: true, giftArt: 'assets/t1-classic.png', fontUrl: '../present-collect-phone/assets/fonts/app-symbols.woff2', ids: true,
})
appBar.paint({ badge: true })
const giftImg = appBar.gift
const giftBadge = appBar.badge
// top-bar gift: every 2 s a little hop and a damped wiggle about its base, the badge popping with it
const GIFT_T0 = 0.35, GIFT_P = 2.0

const ready: Promise<void> = (async () => {
  layout(innerWidth, innerHeight)
  await Promise.all([...document.images, ...loopFrames].map((i) => i.decode()))
  await appTopBarReady()
  await document.fonts.ready
  // Day 1's count keeps the width of "1/1" while it counts (tabular digits, so it never shifts anyway)
  xplabel.textContent = '1/1'
  xplabel.style.minWidth = xplabel.offsetWidth + 'px'
  // invite section text: size from the mockup's cap heights, shrunk only if wider than the mockup's text
  for (const it of invTexts) {
    let F = it.F
    it.d.style.fontSize = F + 'px'
    const w = it.s.offsetWidth
    if (w > it.maxW) { F = F * it.maxW / w; it.d.style.fontSize = F + 'px' }
    it.d.style.top = (it.baseline - 0.8633 * F) + 'px'
  }
})()

const scroller = document.getElementById('scroller') as HTMLDivElement
// the striped sheet runs past the end of the content by more than the landing's rubber-band overshoot
scroller.style.height = Math.ceil(MAX_S + PHONE_H + 600) + 'px'
const sbar = document.getElementById('sbar') as HTMLDivElement
const cam = document.getElementById('cam') as HTMLDivElement
const dayOnePresents = [...document.querySelectorAll<HTMLImageElement>('img.pc[data-k]')]
const xplabel = document.getElementById('xplabel') as HTMLSpanElement
cam.style.transform = 'translate(' + (1080 - 942 * 1920 / PHONE_H) / 2 + 'px,0) scale(' + 1920 / PHONE_H + ')'
const TRACK_TOP = SNOW + 8, TRACK_LEN = PHONE_H - 14 - TRACK_TOP
const BAR_LEN = TRACK_LEN * (PHONE_H - SNOW) / (MAX_S + PHONE_H - SNOW)
sbar.style.height = BAR_LEN + 'px'

// the film's length, as the film pages publish it
;(window as Window & { DUR?: number }).DUR = DUR

/** Paints the instant t (s) from scratch, once the art and fonts are in; the promise resolves when it is painted. */
async function seek(t: number): Promise<void> {
  await ready
  // Day 1 earns its one present, popping in on the playful spring over its grey place
  let earned = 0
  dayOnePresents.forEach((im, i) => {
    const ti = XP_T + 0.2 + i * 0.16
    if (t >= ti) earned++
    im.style.opacity = String(t >= ti ? Math.min(1, (t - ti) / 0.05) : 0)
    im.style.transform = 'scale(' + (0.55 + 0.45 * spring(t - ti, PRESETS.playful.k, PRESETS.playful.d)) + ')'
  })
  xplabel.textContent = earned + '/' + dayOnePresents.length
  // the What's inside card, its arrows and the snowflake row
  whatsInside.seek(t)
  // Day 1's gift loop at its own 38.4 fps
  for (const lc of loopCards) {
    const f = ((lc.start + Math.floor(t * LOOP_FPS)) % LOOP_N + LOOP_N) % LOOP_N
    lc.ctx.clearRect(0, 0, 300, 300); lc.ctx.drawImage(loopFrames[f], 0, 0)
  }
  // snow falls behind the title, fading in under the top bar and out into the snow drift
  for (const s of flakes) {
    const yy = ((s.y0 + s.v * t) % SNOW_SPAN) - 22
    const xx = s.x0 + s.amp * Math.sin(2 * Math.PI * s.f * t + s.ph)
    const a = Math.min(smooth((yy - 4) / 26), smooth((SNOW_H - 4 - yy) / 34))   // fade in clear of the top bar, so no half-flakes sit under it
    s.node.style.opacity = String(SNOW_ALPHA * a)
    s.node.style.transform = 'translate(' + xx + 'px,' + yy + 'px)' + (s.kind === 'dot' ? '' : ' translate(-50%,-50%) rotate(' + (s.rot0 + s.spin * t) + 'deg)')
  }
  {
    const u = ((t - GIFT_T0) % GIFT_P + GIFT_P) % GIFT_P
    const wig = t < GIFT_T0 ? 0 : 11 * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 4.2 * u)
    const hop = u < 0.32 && t >= GIFT_T0 ? Math.sin(Math.PI * u / 0.32) : 0
    giftImg.style.transform = 'translateY(' + (-4.5 / 2.325926 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.06 * hop) + ')'   // the bar's CSS px: 4.5 of the phone's
    const pop = u > 0.05 && u < 0.35 && t >= GIFT_T0 ? Math.sin(Math.PI * (u - 0.05) / 0.3) : 0
    giftBadge.style.transform = 'scale(' + (1 + 0.18 * pop) + ')'
  }
  {
    // the invite section's mystery gift: a softer hop and wiggle every 2.4 s, out of step with the top-bar gift
    const u = ((t - 1.15) % 2.4 + 2.4) % 2.4
    const on = t >= 1.15
    const wig = on ? 7 * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 3.6 * u) : 0
    const hop = on && u < 0.36 ? Math.sin(Math.PI * u / 0.36) : 0
    invGift.style.transform = 'translateY(' + (-7 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.04 * hop) + ')'
  }
  // the title's Santa hat (worn art, assets/hat.png) sways on its brim
  hatEl.style.transform = 'rotate(' + 5 * Math.sin(2 * Math.PI * t / 2.2) + 'deg)'
  const y = scrollAt(t)
  scroller.style.transform = 'translate3d(0,' + (-y) + 'px,0)'
  // iOS scroll indicator: in as the first move starts, out after the last settles
  const a = Math.min(smooth((t - MOVES[0]) / 0.12), 1 - smooth((t - SETTLE + 0.25) / 0.3))
  sbar.style.opacity = String(a)
  sbar.style.top = TRACK_TOP + Math.min(1, Math.max(0, y / MAX_S)) * (TRACK_LEN - BAR_LEN) + 'px'
}

// the runtime's live clock: nothing under the renderer, one held frame under ?t=, none under ?driven=1
startLive({ dur: DUR, posterT: 1.0, seek })
`;export{e as default};