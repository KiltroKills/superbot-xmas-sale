var e=`// The phone reward sheet film, in TypeScript (the App films tab's "Reward sheet, phone").
//
// A port of films/reward-sheet-scroll/index.html's script, line for line: the same constants, beats, springs, seeded
// snow and draw order, so seek(t) paints the same frame as the rendered MP4 at every t. The markup and styles are
// ts/reward-sheet-scroll/index.html's (the film page's own); startLive() plays it on a 16.4 s loop, the length of
// public/screens/superbot-xmas-reward-sheet.mp4, its poster at 2.8 s.
//
// The superbot app's Xmas reward sheet: the PRIZES row loops left at the top of the sheet, the user's pointer rests on
// +10,000 Credits and its tooltip shows, then the sheet scrolls Days 1 to 10 in tier steps and lands on Invite a friend.
//
// The claim flow (ts/claim-flow) loads this page in a same-origin iframe as ../reward-sheet-scroll/index.html?driven=1,
// drives it through window.seek (awaiting its promise) and then restyles its nodes by id and class (Day 1's .btn, the
// canvas.gift, #giftBadge, the .btn.locked and .mid countdown spans): every id, class and the DOM structure stay the
// original's.

import { spring, mulberry32, PRESETS } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

type Point = [x: number, y: number]

/** A gift tier's art and its size at the art's common scale. */
interface Tier {
  readonly src: string
  readonly w: number
  readonly h: number
}

/** A locked day's countdown: the span it writes and the "nD " in front of it (Day 3 on). */
interface Timer {
  readonly el: HTMLSpanElement
  readonly prefix: string
}

/** Day 1's animated gift box: the canvas it is drawn on and the loop frame it shows at t = 0. */
interface LoopCard {
  readonly ctx: CanvasRenderingContext2D
  readonly start: number
}

/** A prize in the PRIZES row: its box and its art. */
interface PrizeItem {
  readonly d: HTMLDivElement
  readonly im: HTMLImageElement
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

// ---- the film's constants -------------------------------------------------------
const DUR = 16.4                    // ~1.3 s on Days 9-10 and the invite section once the landing settles; the PRIZES row holds until T_DAYS
const S = 942 / 720                 // mockup (834-wide canvas) px -> app-phone px
const OX = 58, OY = 44              // phone's top-left in the mockup canvas
const PHONE_H = 1670
const SNOW = 375                    // mean bottom of the snow edge, app px
// The XMas Sale cards that opened the sheet were taken out (the owner, 2026-12-15): the PRIZES heading and row sit where
// they were, at the top of the sheet, and every day moves up with them
const PRZ_Y = 392                   // the PRIZES heading's top (its cat's head at y 388, where the sale card's frame began)
const PRIZE_H = 172                 // the PRIZES heading and row (y PRZ_Y to PRZ_Y + 168) and the gap under them
const TOP_DY = PRIZE_H + 33        // PRIZES push every day down (Day 1's header 31 px under the row, as before)
// the invite section sits under Day 10; it was laid out at y 833.5-1173.3 and is moved down as one block
const INV_GAP = 48, INV_TOP = 833.5, INV_BOTTOM = 1173.3
const INV_DY = 3160 + TOP_DY + INV_GAP - INV_TOP          // Day 10's card ends at 3160 + TOP_DY
const CONTENT_END = 3238 + TOP_DY + INV_GAP + (INV_BOTTOM - INV_TOP)   // + image 1's bottom gap under the invite section
const MAX_S = (CONTENT_END - OY) * S - PHONE_H
// Gift tiers 1-5: Classic, Duo, Stacked, Pile, Heap (one art set, all cut from 1254 squares at one scale).
// w/h = the cut's pixels x 177/545 (Classic keeps its old 177 px width); Heap is capped at 305 tall, the
// tallest a gift can be at GIFT_K 0.42 and stay inside its frame. Bottom 12px above the button, as in image 1.
const TIERS: readonly Tier[] = [
  { src: 'assets/t1-classic.png', w: 177, h: 203 },
  { src: 'assets/t2-duo.png',     w: 201, h: 212 },
  { src: 'assets/t3-stacked.png', w: 186, h: 281 },
  { src: 'assets/t4-pile.png',    w: 346, h: 300 },
  { src: 'assets/t5-heap.png',    w: 302, h: 305 },
]
const GIFT_K = 0.42
const CLEAR = document.documentElement.dataset.cut === 'clear'   // clear cut: locked gifts unblurred, per-frame timers, no pill
const TIMER0 = 14 * 3600 + 22 * 60 + 8   // 14:22:08, image 1's Day 2 timer

const lock = (fill: string, hole: string, size: number): string => '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" style="flex:none;display:block"><path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="' + fill + '" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="2.6" fill="' + fill + '"/><circle cx="12" cy="15.2" r="1.7" fill="' + hole + '"/></svg>'

// the Day #n header row: one day every 280 px, Day 1 too since its Free / Plus labels went with the Plus tier
const dayTop = (n: number): number => 386 + (n - 1) * 280 + TOP_DY
const frameTop = (n: number): number => dayTop(n) + 44

// ---- scroll stops: the screen at rest, then each pair of days (one tier) centred ----
const viewCentre = (SNOW + PHONE_H) / 2
const pairCentre = (k: number): number => {           // days 2k+1 and 2k+2, k = 1..4
  const top = dayTop(2 * k + 1), bottom = frameTop(2 * k + 2) + 210
  return ((top + bottom) / 2 - OY) * S
}
// Opening: Day 1's one present pops in at XP_T + 0.2 s and its count goes 0/1 to 1/1 (see seek).
const XP_T = 0.05
// Scroll in tier steps, as a person demoing the calendar would: each move is a critically
// damped spring (k 120, d 22, z 1.0) that lands one pair of days (one gift tier) centred and
// rests there ~0.5 s; the last reaches the end of the sheet and rubber-bands (d 15.8, z 0.72,
// ~4% overshoot) before it settles. Each step's spring is averaged over a 0.12 s window (a
// finger ramping up), so a move eases in instead of jumping to speed on its first frame.
const STEP = { k: 120, d: 22 } as const
const LAND = { k: 120, d: 15.8 } as const
const RAMP = 0.12, TAPS = 9
const eased = (u: number, k: number, d: number): number => { let s = 0; for (let j = 0; j < TAPS; j++) s += spring(u - (RAMP * j) / (TAPS - 1), k, d); return s / TAPS }
const rest = (k: number): number => Math.min(MAX_S, pairCentre(k) - viewCentre)
const T_DAYS = 10.6                 // holds on the PRIZES row looping (the pointer's hover on +10,000 Credits) and Day 1 until 10.6 s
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
const timers: Timer[] = []   // [{el, prefix}]
const loopCards: LoopCard[] = [] // Day 1's animated gift
const LOOP_N = 218, LOOP_FPS = 192 / 5, LOOP_PX = 138
const LOOP_START = 40   // frame shown at t = 0: the lid pops ~1 s in, the cat is up ~2.1-3.4 s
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
// present row sizing (owner, 2026-12-13: no prize gift box in the row, and the presents you collect a size up): each
// present's slot hugs its gift body (542x621), as tall as the 32 px row, with a gap of SLOT_GAP of its width between
// them; SLOT_SPACE is the width left for slots once "Day #10" (108), "0/10" (~43) and the row's two 14 px gaps are taken
// from 584, which fits Day 10's ten at full size. The earned one is present-glow.png, the same body with a 190 px glow
// all round (922x1001), drawn over the slot
const SLOT_H = 32, SLOT_RATIO = 542 / 621, SLOT_W = SLOT_H * SLOT_RATIO, SLOT_GAP = 0.45, SLOT_SPACE = 584 - 108 - 43 - 4 - 2 * 14
const BODY = 1

const GIFT_RATIO = 542 / 621, GLOW_W = 922 / 542, GLOW_H = 1001 / 621, GLOW_X = 190 / 542, GLOW_Y = 190 / 621
for (let n = 1; n <= 10; n++) {
  const tier = TIERS[Math.ceil(n / 2) - 1]
  const locked = n > 1
  const prefix = n >= 3 ? (n - 2) + 'D ' : ''
  // the day's progress after "Day #n": n presents (grey until earned) and an 0/n count. Presents keep their full
  // size while n slots fit the row (all ten days at these sizes) and would shrink evenly past that, so the count
  // always ends inside the 584 px row
  const hw = Math.min(SLOT_W, SLOT_SPACE / (n + (n - 1) * SLOT_GAP)), hh = hw / SLOT_RATIO
  const bh = hh * BODY, bw = bh * GIFT_RATIO, bx = (hw - bw) / 2, by = (hh - bh) / 2   // the gift body, centred in the slot
  const grey = 'left:' + bx.toFixed(2) + 'px;top:' + by.toFixed(2) + 'px;width:' + bw.toFixed(2) + 'px;height:' + bh.toFixed(2) + 'px'
  const glow = 'left:' + (bx - bw * GLOW_X).toFixed(2) + 'px;top:' + (by - bh * GLOW_Y).toFixed(2) + 'px;width:' + (bw * GLOW_W).toFixed(2) + 'px;height:' + (bh * GLOW_H).toFixed(2) + 'px'
  el('div', 'inl', 'top:' + dayTop(n) + 'px',
    '<span class="day" style="color:' + (locked ? '#A8A8A8' : '#E8E8E8') + '">Day #' + n + '</span>' +
    '<div class="pres" style="gap:' + (hw * SLOT_GAP).toFixed(2) + 'px">' + Array.from({ length: n }, (_, i) => '<span class="ps" style="width:' + hw.toFixed(2) + 'px;height:' + hh.toFixed(2) + 'px"><img class="pg" src="assets/present/present-grey.png" alt="" style="' + grey + '">' +
      (locked ? '' : '<img class="pc" data-k="' + i + '" src="assets/present/present-glow.png" alt="" style="' + glow + ';opacity:0">') + '</span>').join('') + '</div>' +
    '<span class="hcount tab"' + (locked ? '' : ' id="xplabel"') + ' style="color:' + (locked ? '#B0B0B0' : '#FFFFFF') + '">0/' + n + '</span>')
  // one reward a day (the owner, 2026-12-14: no more Plus tier, their image 1): one card across the row, its gift
  // centred over a CLAIM as wide as the card, 16 px in from its sides and bottom
  const ft = frameTop(n)
  el('div', 'frame', 'left:126px;top:' + ft + 'px;width:584px;height:210px')
  if (n === 1) {
    // the XMas Sale page's animated gift box (opens, the cat peeks out, closes), 138px square:
    // the box's bottom sits 12px above CLAIM like the other gifts, the lid's highest point stays inside the card
    const c = el('canvas', 'gift', 'left:' + (418 - LOOP_PX / 2) + 'px;top:' + (ft + 130 - 0.907 * LOOP_PX) + 'px;width:' + LOOP_PX + 'px;height:' + LOOP_PX + 'px')
    c.width = c.height = 300
    loopCards.push({ ctx: c.getContext('2d') as CanvasRenderingContext2D, start: LOOP_START })
  } else {
    const gw = tier.w * GIFT_K, gh = tier.h * GIFT_K
    const g = el('img', 'gift' + (locked && !CLEAR ? ' blur' : ''),
      'left:' + (418 - gw / 2) + 'px;top:' + (ft + 130 - gh) + 'px;width:' + gw + 'px;height:' + gh + 'px')
    g.src = tier.src; g.alt = ''
  }
  const bt = ft + 142
  if (!locked) el('div', 'btn', 'left:142px;top:' + bt + 'px;width:552px;height:52px', 'CLAIM')
  else {
    const b = el('div', 'btn locked tab' + (CLEAR ? ' sharp' : ''), 'left:142px;top:' + bt + 'px;width:552px;height:52px', lock('#D6D6D6', '#26262A', 20) + '<span></span>')
    timers.push({ el: b.querySelector('span') as HTMLSpanElement, prefix })
  }
  if (locked && !CLEAR) {
    const p = el('div', 'mid tab', 'left:418px;top:' + (ft + 105) + 'px', lock('#F4F4F4', '#141418', 22) + '<span></span>')
    timers.push({ el: p.querySelector('span') as HTMLSpanElement, prefix })
  }
}


// ---- PRIZES at the top of the sheet, above Day 1 (refs/prizes-strip.png, the owner's image 1, odds left out) ----
// The ribbon heading with the gift box cat over the prizes of the Xmas presents in one row that runs left in a seamless
// loop: PRZ_N slots PRZ_P apart, each prize contain-fitted bottom-aligned in a PRZ_W x PRZ_H box, faded at the phone's
// edges. The row is weighted the way the presents pay out (the owner, 2026-12-14): the eight small prizes (1,000, 2,000
// and 5,000 Credits, 1 Day and 3 Days of Plus, image tiers 1-3) fill 28 of the 36 slots, three or four times each, and the eight
// big ones (10,000 and 20,000 Credits, 7 Days, 1 Month and 3 Months of Plus, image tiers 4-6) one slot each, never two
// side by side, so of the ~11 prizes that pass while the sheet holds two are big. At T_PIN the user's pointer glides in and rests on +10,000 Credits: the row eases
// to a stop under it, the prize lifts, the others dim and a tooltip (the owner's base.png:
// a snug striped card, "+10,000" over "Credits") appears over it at once; at T_TIPOUT it is gone at once, the pointer leaves and the row runs on until T_DAYS.
const PRZ: readonly string[] = [
  'credits-1000', 'images-1', 'plus-day', 'credits-2000', 'images-2', 'plus-3-days', 'credits-10000', 'credits-5000', 'images-3',
  'credits-1000', 'images-5', 'plus-day', 'credits-2000', 'images-1', 'plus-3-days', 'plus-week', 'credits-5000', 'images-2',
  'credits-1000', 'images-6', 'plus-day', 'images-3', 'credits-2000', 'plus-1-month', 'credits-5000', 'images-1', 'plus-3-days',
  'credits-20000', 'credits-1000', 'images-2', 'plus-day', 'images-4', 'credits-2000', 'images-3', 'plus-3-days', 'plus-3-months',
]
const PRZ_P = 116, PRZ_W = 110, PRZ_H = 84, PRZ_N = PRZ.length, PRZ_LOOP = PRZ_N * PRZ_P
const PRZ_VX = OX, PRZ_VW = 720            // the row runs the phone's full width
const PRZ_VT = PRZ_Y + 62, PRZ_BOTTOM = PRZ_Y + 168   // the row's viewport top (room for the lifted prize); every box sits on PRZ_BOTTOM
const PRZ_PAD = 12                         // slot 0's left edge at t = 0: six prizes centred, as in image 1
const PRZ_V = 84.06                        // mockup px/s: half the first cut's 168 (the owner, 2026-12-14)
const HOV = PRZ.indexOf('credits-10000')
// the hovered prize comes to rest on the sheet's middle (x 418): the row starts slowing at T_STOP0 so it does, and the
// pointer's beats hang off that moment
const D_STOP = 0.35, D_GO = 0.55
const OFF_STOP = HOV * PRZ_P + PRZ_PAD + PRZ_P / 2 - (418 - PRZ_VX)
const T_STOP0 = OFF_STOP / PRZ_V - D_STOP / 2                  // ~4.66 s
const T_PIN = T_STOP0 - 0.45, T_ARRIVE = T_STOP0 + 0.3, T_LIFT = T_STOP0 + 0.28, T_TIP = T_STOP0 + 0.38
const T_TIPOUT = T_TIP + 2.32, T_PLEAVE = T_TIPOUT - 0.08, T_GO = T_TIPOUT + 0.05
const iss = (x: number): number => x <= 0 ? 0 : x >= 1 ? x - 0.5 : x * x * x - x * x * x * x / 2   // the integral of smoothstep
const prizeOff = (t: number): number => PRZ_V * (t - D_STOP * iss((t - T_STOP0) / D_STOP) + D_GO * iss((t - T_GO) / D_GO))
const prizeX = (i: number, off: number): number => ((((i * PRZ_P - off + PRZ_P) % PRZ_LOOP) + PRZ_LOOP) % PRZ_LOOP) - PRZ_P + PRZ_PAD + (PRZ_P - PRZ_W) / 2



const BAN_MAXW = 664   // the phone shows mockup x 58-778: 28 px clear either side
// The ribbon heading (the owner, 2026-12-14: "BIGGER PRESENTS = BETTER PRIZES" in place of "PRIZES"): the gift box cat over
// a purple band with a folded tail either side. The band fits its words with clean padding, BAN_PAD clear of the cat on
// the left and BAN_PAD on the right; the right tail follows the band's end and the heading stays centred on the sheet. The type
// keeps the old 28 px unless the heading would be wider than BAN_MAXW, when it shrinks to fit. Sized in fitBanner() once
// the fonts have loaded.
const BAN_TEXT = 'BIGGER PRESENTS = BETTER PRIZES', BAN_PAD = 20, BAN_ICON_R = 82   // the cat's right edge, banner px
const przBan = el('div', null, 'top:' + PRZ_Y + 'px;height:84px'); przBan.id = 'przBan'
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
  const tail = (pts: readonly Point[]): string => pts.map(([x, y]) => (x + d) + ',' + y).join(' ')
  svg.innerHTML = '<polygon points="64,42 28,42 39,60 28,78 64,78" fill="#5C16A6"/><polygon points="64,70 50,70 50,78" fill="#38096B"/>' +
    '<polygon points="' + tail([[272, 42], [308, 42], [297, 60], [308, 78], [272, 78]]) + '" fill="#5C16A6"/>' +
    '<polygon points="' + tail([[272, 70], [286, 70], [286, 78]]) + '" fill="#38096B"/>'
  przBan.style.width = W + 'px'
  przBan.style.left = (418 - W / 2) + 'px'
}
const przVP = el('div', null, 'left:' + PRZ_VX + 'px;top:' + PRZ_VT + 'px;width:' + PRZ_VW + 'px;height:' + (PRZ_BOTTOM - PRZ_VT + 6) + 'px'); przVP.id = 'przVP'
const przItems: PrizeItem[] = PRZ.map((id) => {
  const d = document.createElement('div'); d.className = 'przI'
  const im = document.createElement('img'); im.src = 'assets/prizes/' + id + '.png'; im.alt = ''
  d.appendChild(im); przVP.appendChild(d)
  return { d, im }
})
const PRZ_TOP = PRZ_BOTTOM - PRZ_VT - PRZ_H
const tip = el('div', null, null, '<span class="big">+10,000</span><span class="sm">Credits</span><i class="arrow"></i>')
tip.id = 'tip'
const ptr = el('div', null, null, null); ptr.id = 'ptr'
const PTR_FROM: Point = [652, PRZ_BOTTOM + 202], PTR_TO_OUT: Point = [292, PRZ_BOTTOM + 270]   // in over Day 1's card, out down-left
let ptrAt: Point = [418, PRZ_BOTTOM - 36], tipLeft = 0, tipTop = 0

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

const clock = (s: number): string => Math.floor(s / 3600) + 'H ' + (Math.floor(s / 60) % 60) + 'M ' + (s % 60) + 'S'   // 14H 22M 8S; Day n>=3 prefixes "nD "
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
const giftImg = document.getElementById('giftImg') as HTMLImageElement
const giftBadge = document.getElementById('giftBadge') as unknown as SVGSVGElement
// top-bar gift: every 2 s a little hop and a damped wiggle about its base, the badge popping with it
const GIFT_T0 = 0.35, GIFT_P = 2.0

const ready: Promise<void> = (async () => {
  layout(innerWidth, innerHeight)
  await Promise.all([...document.images, ...loopFrames].map((i) => i.decode()))
  await document.fonts.ready
  fitBanner()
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
  // the pointer rests on the hovered prize's art; the tooltip's arrow points at the top of it, lifted
  const hovIm = przItems[HOV].im
  const restX = PRZ_VX + prizeX(HOV, OFF_STOP) + PRZ_W / 2      // 418, the sheet's middle
  ptrAt = [restX + 8, PRZ_BOTTOM - hovIm.offsetHeight / 2 + 8]
  tipLeft = restX - tip.offsetWidth / 2
  tipTop = PRZ_BOTTOM - hovIm.offsetHeight * 1.12 - 5 - 11 - tip.offsetHeight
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

// the film's length, as the original page publishes it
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

  // PRIZES: the row runs left (eased to a stop under the pointer while it hovers), the hovered prize lifts and the
  // others dim, the tooltip appears over it at once (no animation); the heading's cat hops every 2.6 s and a shine crosses the ribbon every 3.2 s
  {
    const off = prizeOff(t)
    const hov = smooth((t - T_LIFT) / 0.18) * (1 - smooth((t - T_TIPOUT) / 0.2))
    const lift = (t > T_LIFT ? spring(t - T_LIFT, 260, 18) : 0) * (1 - smooth((t - T_TIPOUT) / 0.22))
    przItems.forEach((it, i) => {
      const x = prizeX(i, off)
      if (i === HOV) {
        it.d.style.transform = 'translate(' + x + 'px,' + (PRZ_TOP - 5 * lift) + 'px) scale(' + (1 + 0.12 * lift) + ')'
        it.d.style.filter = lift > 0.002 ? 'drop-shadow(0 0 ' + (10 * lift).toFixed(2) + 'px rgba(196,120,255,' + (0.85 * lift).toFixed(3) + '))' : 'none'
      } else {
        it.d.style.transform = 'translate(' + x + 'px,' + PRZ_TOP + 'px)'
        it.d.style.opacity = String(1 - 0.45 * hov)
      }
    })
    // the tooltip is instant (the owner, 2026-12-14): full size and opacity from the first frame at T_TIP, gone on the
    // first frame at T_TIPOUT, no fade, pop or shrink
    tip.style.visibility = t >= T_TIP && t < T_TIPOUT ? 'visible' : 'hidden'
    tip.style.transform = 'translate(' + tipLeft + 'px,' + tipTop + 'px)'
    // the pointer: fades in over Day 1's card, glides on a slight arc to the prize, rests, then glides off and fades
    let px: number, py: number, pa: number, ps = 1
    if (t < T_PLEAVE) {
      const u = Math.min(1, Math.max(0, (t - T_PIN) / (T_ARRIVE - T_PIN)))
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
      const arc = 46 * Math.sin(Math.PI * e)
      px = PTR_FROM[0] + (ptrAt[0] - PTR_FROM[0]) * e + arc * 0.55
      py = PTR_FROM[1] + (ptrAt[1] - PTR_FROM[1]) * e + arc * 0.25
      pa = Math.min(1, Math.max(0, (t - T_PIN) / 0.15))
      ps = 0.7 + 0.3 * smooth((t - T_PIN) / 0.2)
    } else {
      const u = Math.min(1, (t - T_PLEAVE) / 0.55)
      const e = u * u * (3 - 2 * u)
      px = ptrAt[0] + (PTR_TO_OUT[0] - ptrAt[0]) * e
      py = ptrAt[1] + (PTR_TO_OUT[1] - ptrAt[1]) * e
      pa = 1 - smooth((t - T_PLEAVE - 0.22) / 0.3)
    }
    ptr.style.opacity = String(pa)
    ptr.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + ps + ')'
    ptr.style.boxShadow = '0 3px 10px rgba(0,0,0,.5),0 0 0 ' + (7 * hov).toFixed(2) + 'px rgba(255,255,255,' + (0.16 * hov).toFixed(3) + ')'
    const iu = ((t - 0.6) % 2.6 + 2.6) % 2.6
    const iw = t >= 0.6 ? 8 * Math.exp(-5 * iu) * Math.sin(2 * Math.PI * 3.8 * iu) : 0
    const ih = t >= 0.6 && iu < 0.34 ? Math.sin(Math.PI * iu / 0.34) : 0
    przIcon.style.transform = 'translateY(' + (-6 * ih) + 'px) rotate(' + iw + 'deg) scale(' + (1 + 0.05 * ih) + ')'
    const su = ((t - 0.9) % 3.2 + 3.2) % 3.2
    const sx = t >= 0.9 && su < 0.75 ? -60 + (banBandW + 104) * smooth(su / 0.75) : -60   // across the whole fitted band
    przShine.style.transform = 'translateX(' + sx + 'px) skewX(-20deg)'
  }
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
    giftImg.style.transform = 'translateY(' + (-4.5 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.06 * hop) + ')'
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
  // live countdown: every timer ticks down one second per film second
  const left = TIMER0 - Math.floor(t)
  const txt = clock(left)
  for (const tm of timers) tm.el.textContent = tm.prefix + txt
  // iOS scroll indicator: in as the first move starts, out after the last settles
  const a = Math.min(smooth((t - MOVES[0]) / 0.12), 1 - smooth((t - SETTLE + 0.25) / 0.3))
  sbar.style.opacity = String(a)
  sbar.style.top = TRACK_TOP + Math.min(1, Math.max(0, y / MAX_S)) * (TRACK_LEN - BAR_LEN) + 'px'
}

// the original's requestAnimationFrame loop (seek((now - t0) mod DUR) unless window.__RENDER__) is the runtime's live
// clock: nothing under the renderer, one held frame under ?t=, none under ?driven=1 (the claim flow drives seek)
startLive({ dur: DUR, posterT: 2.8, seek })
`;export{e as default};