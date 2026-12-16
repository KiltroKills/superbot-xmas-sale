var e=`// The gift box reward film, in TypeScript (films/gift-open-reward/index.html, "Gift box opening, reward reveal").
//
// A port of films/gift-open-reward/index.html's script, line for line: the same constants, beats, springs, seeded
// randoms and draw order, so seek(t) paints the same frame as the original page at every t. The markup and styles are
// ts/gift-open-reward/index.html's (the film page's own); startLive() plays it on its own clock (8.0 s by default; ?exit=
// moves the exit and so the loop). Every query parameter the original reads still works: ?credits=N, ?present=K,
// ?prize=<id>, ?deal=70, ?price=6&was=20, ?tap=0 and ?exit=<s>. Not a tile of its own: the claim flow film loads it in a
// same-origin iframe as ../gift-open-reward/index.html?prize=video-pack-5&tap=0&exit=30&driven=1 and drives it through
// window.seek.
//
// A film as a pure function of time: seek(t) paints frame t from scratch. See docs/shotlist.md for the states.

import { spring, mulberry32 } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

type Pt = [x: number, y: number]
type Ink = [x0: number, y0: number, x1: number, y1: number]
/** A glint's place in the reward's own pixels (x, y) and its size. */
type Spark = [x: number, y: number, s: number]

const W = 1080, H = 1080
const cv = document.getElementById('film') as HTMLCanvasElement
const g = cv.getContext('2d') as CanvasRenderingContext2D

// ---- geometry, from assets/geom.json (written by scripts/prep_assets.py) -------------------------------------
interface BoxGeom {
  anchor: Pt
  center: Pt
  lidC: Pt
  seam: Pt[]
  opening: Pt[]
}
const BOX: BoxGeom = { anchor: [266, 463], center: [266, 250], lidC: [266, 157],
  seam: [[86, 244.5], [96, 244.5], [338, 275.5], [434, 232.0]],
  opening: [[102.0, 245.3], [338.0, 275.5], [430.0, 233.8], [194.0, 203.6]] }
const OPEN_C: Pt = [266, 239.5]
// ---- layout ------------------------------------------------------------------------------------------------
const BS = 1.25                 // the box: 544 x 528 source, ink 370 x 425 -> 463 x 531 on screen
const BX = 540, BY = 838        // where the box's bottom centre stands
const PS = 0.5                  // the pile: 2048 px wide, ink 1881 -> 940 on screen
const PX = 540, PY = 600        // where the pile's centre settles (low enough to leave the top for the credits)

// ---- the present ---------------------------------------------------------------------------------------------
// ?present=1 is the one box. 2 to 5 are the owner's arrangements of the same box for the bigger tiers (two boxes, a
// stack of two, a cluster of four, a pyramid of six), measured on their reference pictures: each box's centre x, bottom
// y and ink width in those pictures' pixels, the order they are drawn (back first) and the order their lids pop.
const Q = new URLSearchParams(location.search)
const NO_TAP = Q.get('tap') === '0'   // ?tap=0: no "Tap to Continue!" (the claim flow film draws its own GIFT button there)
interface Arrangement {
  /** each box: centre x, bottom y, ink width (the reference picture's pixels), back first */
  boxes: [cx: number, by: number, w: number][]
  /** the order the lids pop (indices into boxes) */
  pop: number[]
}
const ARRANGE: Record<number, Arrangement> = {
  2: { boxes: [[231.5, 335, 227], [142.5, 347, 105]], pop: [1, 0] },
  3: { boxes: [[221, 492, 238], [223.5, 318, 167]], pop: [1, 0] },
  4: { boxes: [[277.5, 400, 235], [129, 385, 138], [433, 392, 150], [276, 450, 168]], pop: [1, 2, 3, 0] },
  5: { boxes: [[223, 225, 158], [150.5, 350, 147], [299, 350, 150], [82, 478, 150], [227, 482, 150], [372, 478, 150]], pop: [0, 1, 2, 3, 4, 5] },
}
const PRESENT_Q = Number(Q.get('present'))
const PRESENT = Object.hasOwn(ARRANGE, PRESENT_Q) ? PRESENT_Q : 1
const NB = PRESENT === 1 ? 1 : ARRANGE[PRESENT].boxes.length
const STAG = 0.1                // between one lid and the next
const D = (NB - 1) * STAG       // everything after the pops waits for the last one

// ---- the clock ---------------------------------------------------------------------------------------------
interface Hop {
  t: number
  a: number
  dir: number
}
const HOPS: Hop[] = [{ t: 0.15, a: 0.45, dir: -1 }, { t: 0.49, a: 0.72, dir: 1 }, { t: 0.83, a: 1.0, dir: -1 }]
const HD = 0.32                 // one hop
const T_CH = 1.17               // the charge squash begins
const T_POP = 1.40              // the lid goes
const T_REV = 1.62 + D          // the pile starts out of the box
const T_NUM = 2.05 + D          // the credits number leaves the pile and flies up, counting
const T_LAND = 2.85 + D         // it lands at the top and the count is full
const T_TAP = 3.10 + D          // "Tap to Continue!" comes up under the pile
const T_SH = 3.60 + D            // the shine sweep
const T_EXIT = Number(Q.get('exit')) || 6.70   // the pile gathers and goes (?exit=<s> holds it longer, as the claim flow film does)
const T_GONE = T_EXIT + 0.34    // 7.04
const T_BACK = T_EXIT + 0.5     // 7.20: a new box pops in, after the glint the pile went into
const DUR = T_BACK + 0.8        // 8.0
/** The frame held under reduced motion and before the first play: the charge, the closed box squashed low with its
 *  seam blazing (the original names no poster). */
const POSTER_T = 1.3

// ---- the words ------------------------------------------------------------------------------------------------
// Inter, the face of the superbot wordmark (Inter Display at these sizes: the canvas sets the optical size from the
// pixel size). The amount is one of the Xmas presents' credit drops (1,000 to 20,000, xmas-mistletoe/README.md).
const CREDITS = Number(new URLSearchParams(location.search).get('credits')) || 5000
const NUM_Y = 196               // the number's baseline once it lands
const TAP_Y = 975               // "Tap to Continue!" baseline
const FONT = 'InterSB'

/** What a reward's art needs: its file and size, and either its ink box and glint count (worked into glints) or its
 *  own centre, sparkles and glints. s draws a prize larger as it grows. */
interface PileSource {
  file: string
  w: number
  h: number
  ink?: Ink
  glints?: number
  c?: Pt
  sparkles?: Spark[]
  extra?: Spark[]
  s?: number
}
// The reward pile for each tier. 5,000 is the owner's pile (image 2, upscaled); the others are the same art drawn smaller
// or bigger (scripts/prep_tiers.py trims them and measured these boxes: image size, ink box). Every pile is drawn at the
// same scale (PS), so a coin is the same size in every tier and a bigger reward is a bigger pile.
const TIERS: Record<number, PileSource> = {
  1000: { file: 'reward-pile-1000.png', w: 719, h: 648, ink: [24,24,694,623], glints: 3 },
  2000: { file: 'reward-pile-2000.png', w: 1325, h: 764, ink: [24,24,1300,739], glints: 4 },
  5000: { file: 'reward-pile.png', w: 2048, h: 1120, c: [1014.5, 568.5],
    sparkles: [[794, 193, 1.0], [1454, 222, 1.05], [1785, 505, 0.6]],
    extra: [[250, 470, 0.55], [1990, 780, 0.5], [1000, 20, 0.45], [520, 1020, 0.5]] },
  10000: { file: 'reward-pile-10000.png', w: 2048, h: 1120, ink: [9,16,2042,1107], glints: 6 },
  20000: { file: 'reward-pile-20000.png', w: 2048, h: 1120, ink: [5,6,2044,1114], glints: 7 },
}
// glints round a generated pile, as fractions of its ink box (x, y) and a size
const GLINT_AT: readonly (readonly [fx: number, fy: number, s: number])[] = [[0.06, 0.35, 0.6], [0.95, 0.25, 0.55], [0.52, 0.0, 0.5], [0.22, 0.05, 0.45], [0.82, 0.02, 0.5], [0.99, 0.72, 0.45], [0.01, 0.8, 0.45]]
// ---- the prizes ------------------------------------------------------------------------------------------------
// ?prize=<id> swaps the credits for one of the XMas Sale's other rewards: Plus days, image packs and videos. Each has
// its own reward art (scripts/prep_prizes.py trims it and measured these boxes), drawn larger (s) as the prize grows,
// its own particle in place of the coins (n of them), and its own words: a big line that counts up (count) or holds
// (big), and a small line under it.
interface PrizeSpec extends PileSource {
  ink: Ink
  s: number
  glints: number
  /** assets/particle-<particle>.png bursts out in place of the coins */
  particle: string
  n: number
  /** the big line counts up to this... */
  count?: number
  /** ...or holds these words */
  big?: string
  small: string
}
const PRIZES: Record<string, PrizeSpec> = {
  'plus-day': { file: 'prize-plus-day.png', w: 1065, h: 847, ink: [24,24,1040,846], s: 1.3, glints: 3, particle: 'plus', n: 8, big: '1 Day', small: 'Free Plus' },
  'plus-week': { file: 'prize-plus-week.png', w: 2042, h: 1120, ink: [24,0,2017,1104], s: 1, glints: 6, particle: 'plus', n: 18, big: '1 Week', small: 'Free Plus' },
  'plus-3-days': { file: 'prize-plus-3-days.png', w: 920, h: 817, ink: [24,24,895,792], s: 1.46, glints: 4, particle: 'plus', n: 11, big: '3 Days', small: 'Free Plus' },
  'plus-7-days': { file: 'prize-plus-week.png', w: 2042, h: 1120, ink: [24,0,2017,1104], s: 0.87, glints: 5, particle: 'plus', n: 14, big: '7 Days', small: 'Free Plus' },
  'plus-1-month': { file: 'prize-plus-1-month.png', w: 2048, h: 1120, ink: [8,6,2038,1104], s: 0.95, glints: 6, particle: 'plus', n: 20, big: '1 Month', small: 'Free Plus' },
  'plus-3-months': { file: 'prize-plus-3-months.png', w: 2048, h: 1120, ink: [4,7,2044,1110], s: 1, glints: 7, particle: 'plus', n: 28, big: '3 Months', small: 'Free Plus' },
  'images-3': { file: 'prize-images-3.png', w: 1490, h: 820, ink: [24,24,1465,795], s: 0.83, glints: 3, particle: 'image', n: 8, big: '+3', small: 'Images' },
  'images-10': { file: 'prize-images-10.png', w: 2048, h: 1013, ink: [7,24,2041,988], s: 0.73, glints: 4, particle: 'image', n: 12, count: 10, small: 'Images' },
  'images-20': { file: 'prize-images-20.png', w: 1988, h: 1011, ink: [24,24,1963,986], s: 0.88, glints: 5, particle: 'image', n: 16, count: 20, small: 'Images' },
  'images-50': { file: 'prize-images-50.png', w: 2048, h: 1108, ink: [4,24,2047,1083], s: 0.93, glints: 6, particle: 'image', n: 22, count: 50, small: 'Images' },
  'images-100': { file: 'prize-images-100.png', w: 2048, h: 1120, ink: [7,5,2035,1114], s: 1, glints: 7, particle: 'image', n: 28, count: 100, small: 'Images' },
  'videos-1': { file: 'prize-videos-1.png', w: 1091, h: 757, ink: [24,24,1066,732], s: 0.96, glints: 3, particle: 'video', n: 8, big: '+1', small: 'Video' },
  'videos-3': { file: 'prize-videos-3.png', w: 1923, h: 972, ink: [24,24,1898,947], s: 0.85, glints: 4, particle: 'video', n: 12, big: '+3', small: 'Videos' },
  'videos-5': { file: 'prize-videos-5.png', w: 2030, h: 1120, ink: [24,21,2005,1114], s: 1, glints: 6, particle: 'video', n: 16, big: '+5', small: 'Videos' },
  // The seven video packs: the owner's seven-tier video set (scripts/prep_video_packs.py cut each pile out of its card with
  // its own pixels and measured it), every pile at one scale like the credit tiers (0.72 of the card's pixels), so a coin
  // is the same size in every tier and a bigger pack is a bigger pile. Play coins burst out in place of the cat coins;
  // the white stars round each pile (sparkles, in the pile's pixels, with a size) twinkle as glints.
  'video-pack-5': { file: 'prize-video-pack-5.png', w: 546, h: 477, ink: [24,24,521,452], s: 1.44, glints: 2, sparkles: [[160.5, 35.8, 0.28], [464.8, 117.9, 0.25]], particle: 'play', n: 8, count: 5, small: 'Videos' },
  'video-pack-10': { file: 'prize-video-pack-10.png', w: 676, h: 622, ink: [24,24,651,597], s: 1.44, glints: 2, sparkles: [[566, 138.1, 0.46], [124.7, 107.4, 0.36], [326.4, 13, 0.23]], particle: 'play', n: 11, count: 10, small: 'Videos' },
  'video-pack-25': { file: 'prize-video-pack-25.png', w: 918, h: 657, ink: [24,24,893,632], s: 1.44, glints: 3, sparkles: [[716.8, 107.5, 0.41], [273, 92.4, 0.38], [460.1, 14.8, 0.31]], particle: 'play', n: 15, count: 25, small: 'Videos' },
  'video-pack-50': { file: 'prize-video-pack-50.png', w: 1085, h: 754, ink: [24,24,1060,729], s: 1.44, glints: 3, sparkles: [[795.8, 108.8, 0.53], [349.6, 97.7, 0.39], [534.2, 605.4, 0.29], [514, 31, 0.27], [955.2, 285.9, 0.26]], particle: 'play', n: 18, count: 50, small: 'Videos' },
  'video-pack-100': { file: 'prize-video-pack-100.png', w: 1117, h: 756, ink: [24,24,1092,731], s: 1.44, glints: 4, sparkles: [[791.1, 97.5, 0.38], [337.9, 144.2, 0.33], [984.2, 258.6, 0.27], [376.4, 45.4, 0.26]], particle: 'play', n: 21, count: 100, small: 'Videos' },
  'video-pack-250': { file: 'prize-video-pack-250.png', w: 1224, h: 766, ink: [24,24,1199,741], s: 1.44, glints: 4, sparkles: [[789, 66.4, 0.32], [1034.8, 230.4, 0.31], [375.8, 99.1, 0.29], [185.9, 232.9, 0.27], [425.8, 22.3, 0.26]], particle: 'play', n: 25, count: 250, small: 'Videos' },
  'video-pack-500': { file: 'prize-video-pack-500.png', w: 1254, h: 854, ink: [12,24,1241,829], s: 1.44, glints: 5, sparkles: [[1132.7, 303.4, 0.35], [782.7, 69.7, 0.35], [970, 161, 0.34], [408.4, 112, 0.32], [228.1, 191.1, 0.29], [861.8, 108.9, 0.21], [467.9, 47.4, 0.17], [444.9, 163.9, 0.16]], particle: 'play', n: 28, count: 500, small: 'Videos' },
  // The seven image packs: the owner's seven-tier image set (photo-card decks with the white cat peeking out of a gift
  // box, one deck up to a mound; scripts/prep_image_packs.py cut each and measured it). The tiers were drawn each to its
  // own frame, so s sets each pile on screen growing from 340 to 760 px wide and at most 580 tall, like the video packs'
  // piles. Photo cards (one top card, drawn from tier 1) burst out in place of the coins; "+N" counts up over "Images".
  'image-pack-10': { file: 'prize-image-pack-10.png', w: 1182, h: 1065, ink: [24,24,1157,1040], s: 0.6, glints: 2, particle: 'photo-card', n: 8, count: 10, small: 'Images' },
  'image-pack-25': { file: 'prize-image-pack-25.png', w: 1323, h: 1076, ink: [24,24,1305,1051], s: 0.671, glints: 2, particle: 'photo-card', n: 11, count: 25, small: 'Images' },
  'image-pack-50': { file: 'prize-image-pack-50.png', w: 1344, h: 1113, ink: [24,16,1330,1088], s: 0.78, glints: 3, particle: 'photo-card', n: 14, count: 50, small: 'Images' },
  'image-pack-100': { file: 'prize-image-pack-100.png', w: 1342, h: 1144, ink: [24,18,1329,1119], s: 0.881, glints: 3, particle: 'photo-card', n: 17, count: 100, small: 'Images' },
  'image-pack-250': { file: 'prize-image-pack-250.png', w: 1315, h: 964, ink: [11,24,1309,939], s: 0.985, glints: 4, particle: 'photo-card', n: 21, count: 250, small: 'Images' },
  'image-pack-500': { file: 'prize-image-pack-500.png', w: 1310, h: 1191, ink: [8,24,1309,1183], s: 1.0, glints: 4, particle: 'photo-card', n: 25, count: 500, small: 'Images' },
  'image-pack-1000': { file: 'prize-image-pack-1000.png', w: 1383, h: 1083, ink: [24,24,1379,1058], s: 1.121, glints: 5, particle: 'photo-card', n: 28, count: 1000, small: 'Images' },
}
const PRIZE_Q = Q.get('prize')
const PRIZE: PrizeSpec | null = PRIZE_Q !== null && Object.hasOwn(PRIZES, PRIZE_Q) ? PRIZES[PRIZE_Q] : null
// ?deal=70 turns a Plus prize from free into that much off: the small line reads "70% Off Plus" and the app's own CLAIM
// button (the reward sheet's, assets/claim-button.png) takes the place of "Tap to Continue!".
const DEAL = Number(Q.get('deal')) || 0
// &price=6&was=20 puts the deal's price on the CLAIM button: "CLAIM", "$20" struck through, then "$6".
const PRICE = Q.get('price'), WAS = Q.get('was')
const CLAIM_Y = 958, CLAIM_W = PRICE ? 560 : 500   // the button's centre and width on screen (767 x 162 as cut)

/** The reward on screen: its art, centre, sparkles (twinkling on the art's own stars) and extra glints round its edge. */
interface Pile {
  file: string
  w: number
  h: number
  c: Pt
  sparkles: Spark[]
  extra: Spark[]
  s?: number
}
const PILE: Pile = (() => {
  const t: PileSource = PRIZE || TIERS[CREDITS] || TIERS[5000]
  if (t.c) return { ...t, c: t.c, sparkles: t.sparkles ?? [], extra: t.extra ?? [] }
  // every source without its own centre carries an ink box (the [0, 0, w, h] fallback is never reached)
  const [x0, y0, x1, y1] = t.ink ?? [0, 0, t.w, t.h]
  return { ...t, c: [(x0 + x1) / 2, (y0 + y1) / 2], sparkles: t.sparkles || [],
    extra: GLINT_AT.slice(0, t.glints).map(([fx, fy, s]): Spark => [x0 + fx * (x1 - x0), y0 + fy * (y1 - y0), s]) }
})()


// ---- helpers -----------------------------------------------------------------------------------------------
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const smooth = (e0: number, e1: number, x: number): number => { const u = clamp01((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u) }
const inCubic = (u: number): number => u * u * u
const inOutCubic = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const bump = (u: number): number => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u))
const DEG = Math.PI / 180

const load = (src: string): Promise<HTMLImageElement> => new Promise((res, rej) => {
  const im = new Image()
  im.onload = () => im.decode().then(() => res(im), () => res(im))
  im.onerror = () => rej(new Error('cannot load ' + src))
  im.src = src
})
interface Art {
  'box-full': HTMLImageElement
  'box-lid': HTMLImageElement
  'box-back': HTMLImageElement
  'box-front': HTMLImageElement
  /** the token that bursts out: the cat coin, or the prize's particle */
  coin: HTMLImageElement
  'reward-pile': HTMLImageElement
  /** the CLAIM button (?deal=), with its price painted on under &price=&was= */
  claim?: HTMLImageElement | HTMLCanvasElement
  /** the shine's scratch canvas, half the pile's art */
  off: HTMLCanvasElement
}
let A!: Art
const ready: Promise<void> = (async () => {
  const face = new FontFace(FONT, 'url(assets/InterVariable.ttf)', { weight: '100 900' })
  document.fonts.add(await face.load())
  const names = ['box-full', 'box-lid', 'box-back', 'box-front', 'coin'] as const
  const ims = await Promise.all(names.map((n) => load('assets/' + n + '.png')))
  const im = Object.fromEntries(names.map((n, i) => [n, ims[i]])) as Record<(typeof names)[number], HTMLImageElement>
  const pile = await load('assets/' + PILE.file)
  const coin = PRIZE ? await load('assets/particle-' + PRIZE.particle + '.png') : im.coin
  let claim: HTMLImageElement | HTMLCanvasElement | undefined
  if (DEAL) claim = await load('assets/claim-button.png')
  if (DEAL && PRICE && WAS && claim) claim = priceButton(claim as HTMLImageElement, PRICE, WAS)
  const off = document.createElement('canvas')
  off.width = Math.round(PILE.w / 2); off.height = Math.round(PILE.h / 2)
  A = {
    'box-full': im['box-full'], 'box-lid': im['box-lid'], 'box-back': im['box-back'], 'box-front': im['box-front'],
    coin, 'reward-pile': pile, claim, off,
  }
})()

/** One run of the price button's label: its words, size, weight, colour, the gap before it, whether it is struck
 *  through, and its measured width. */
interface PricePart {
  s: string
  px: number
  w: number
  fill: string
  gap: number
  strike?: boolean
  width: number
}
// The CLAIM button with the deal's price on it (&price=6&was=20): the app's button as cut, its label painted out with its
// own white, then "CLAIM", the full price in grey struck through and the price, like the app's "BUY $70 $10" button
// (one size, heavy black, the old price mid-grey), in Inter at the original label's cap height (53 of 162 px), shrunk to fit if it would crowd the button's ends. Drawn once at 2x.
function priceButton(im: HTMLImageElement, price: string, was: string): HTMLCanvasElement {
  const k = 2, c = document.createElement('canvas')
  c.width = im.width * k; c.height = im.height * k
  const o = c.getContext('2d') as CanvasRenderingContext2D
  o.drawImage(im, 0, 0, c.width, c.height)
  o.fillStyle = '#ffffff'
  o.fillRect(40 * k, 30 * k, (im.width - 80) * k, (im.height - 60) * k)
  const base = 108 * k
  let big = (53 * k) / 0.727
  const parts = (b: number): PricePart[] => [
    { s: 'CLAIM', px: b, w: 800, fill: '#111111', gap: 0, width: 0 },
    { s: '$' + was, px: b, w: 800, fill: '#787878', gap: 0.3 * b, strike: true, width: 0 },
    { s: '$' + price, px: b, w: 800, fill: '#111111', gap: 0.3 * b, width: 0 },
  ]
  const measure = (ps: PricePart[]): number => ps.reduce((sum, p) => { o.font = p.w + ' ' + p.px + 'px ' + FONT; p.width = o.measureText(p.s).width; return sum + p.gap + p.width }, 0)
  let ps = parts(big), total = measure(ps)
  if (total > 0.82 * c.width) { big *= (0.82 * c.width) / total; ps = parts(big); total = measure(ps) }
  let x = (c.width - total) / 2
  o.textBaseline = 'alphabetic'
  for (const p of ps) {
    x += p.gap
    o.font = p.w + ' ' + p.px + 'px ' + FONT
    o.fillStyle = p.fill
    o.fillText(p.s, x, base)
    if (p.strike) { const t = 0.11 * 0.727 * p.px; o.fillRect(x - 3 * k, base - 0.727 * p.px * 0.5 - t / 2, p.width + 6 * k, t) }
    x += p.width
  }
  return c
}

// ---- the box's pose ----------------------------------------------------------------------------------------
/** The closed box's squash (sx, sy), lift, sway and tilt at t, about its bottom centre. */
interface Pose {
  sx: number
  sy: number
  dx: number
  dy: number
  rot: number
}
/** An extra scale and drop on top of the pose (the open box falling away, the new box popping in). */
interface Extra {
  s: number
  dy: number
}
// Returns the squash (sy, sx), lift, tilt and tremble of the closed box at t, anchored at its bottom centre.
function boxPose(t: number): Pose {
  let sq = 0, dy = 0, rot = 0, dx = 0
  for (const h of HOPS) {
    const u = (t - h.t) / HD
    if (u <= 0 || u >= 1) continue
    if (u < 0.22) sq += -0.10 * h.a * bump(u / 0.22)
    else if (u < 0.82) {
      const v = (u - 0.22) / 0.6
      dy += -52 * h.a * 4 * v * (1 - v)
      sq += 0.06 * h.a * bump(v)
      rot += h.dir * 8 * h.a * bump(v) * DEG
    } else sq += -0.08 * h.a * bump((u - 0.82) / 0.18)
  }
  if (t >= T_CH && t < T_POP) {
    const c = smooth(T_CH, T_POP, t)
    sq += -0.15 * c
    dx += 5 * c * Math.sin(2 * Math.PI * 23 * t)
    rot += 1.4 * c * Math.sin(2 * Math.PI * 17 * t + 1.3) * DEG
  }
  if (t >= T_POP) sq += -0.15 + 0.15 * spring(t - T_POP, 260, 13)   // released: it stretches up past rest and settles
  const sy = 1 + sq, sx = 1 - 0.7 * sq
  return { sx, sy, dx, dy, rot }
}

// The seam's light: brighter after each hop, full at the charge, flickering.
function seamLight(t: number): number {
  if (t >= T_POP) return 0
  let s = 0
  HOPS.forEach((h) => { s += 0.26 * smooth(h.t + 0.08, h.t + 0.26, t) })
  s += (1 - 0.78) * smooth(T_CH, T_POP, t)
  return s * (0.86 + 0.14 * Math.sin(2 * Math.PI * 9.3 * t) * Math.sin(2 * Math.PI * 3.1 * t + 0.7))
}

function boxTransform(ctx: CanvasRenderingContext2D, p: Pose, extra?: Extra | null): void {
  ctx.translate(BX + p.dx, BY + p.dy)
  if (extra) { ctx.translate(0, extra.dy); ctx.scale(extra.s, extra.s) }
  ctx.rotate(p.rot)
  ctx.scale(BS * p.sx, BS * p.sy)
  ctx.translate(-BOX.anchor[0], -BOX.anchor[1])
}
// A point in box pixels -> screen, for the pose p.
function boxToScreen(p: Pose, x: number, y: number, extra?: Extra): Pt {
  const s = extra ? extra.s : 1, ody = extra ? extra.dy : 0
  const u = (x - BOX.anchor[0]) * BS * p.sx, v = (y - BOX.anchor[1]) * BS * p.sy
  const c = Math.cos(p.rot), si = Math.sin(p.rot)
  const rx = u * c - v * si, ry = u * si + v * c
  return [BX + p.dx + s * rx, BY + p.dy + ody + s * ry]
}

// ---- several boxes (?present=2..5) --------------------------------------------------------------------------
// The same box drawn several times inside one group that hops, squashes and trembles as the one box does. Each box
// pops its own lid in turn (ARRANGE pop order, STAG apart), lets out a flash and its share of the coins, and its open
// base shrinks away; the pile then rises from the middle of the group.
/** One box of a group: its offset from the group's bottom centre, its scale, when its lid pops and whether it is the
 *  last to pop. */
interface GroupBox {
  ox: number
  oy: number
  bs: number
  popAt: number
  last: boolean
}
interface Group {
  boxes: GroupBox[]
  /** the group's centre, above its bottom (negative) */
  cy: number
  w: number
  h: number
}
const GROUP: Group | null = (() => {
  if (NB === 1) return null
  const AR = ARRANGE[PRESENT], BW = 370, BH = 425   // the box's ink at scale 1
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (const [cx, by, w] of AR.boxes) {
    x0 = Math.min(x0, cx - w / 2); x1 = Math.max(x1, cx + w / 2)
    y0 = Math.min(y0, by - (w * BH) / BW); y1 = Math.max(y1, by)
  }
  const K = Math.min(700 / (x1 - x0), 600 / (y1 - y0))   // the group fits 700 x 600, standing where the box stands
  const gcx = (x0 + x1) / 2
  const boxes: GroupBox[] = AR.boxes.map(([cx, by, w]) => ({ ox: (cx - gcx) * K, oy: (by - y1) * K, bs: (K * w) / BW, popAt: 0, last: false }))
  AR.pop.forEach((bi, k) => { boxes[bi].popAt = T_POP + k * STAG; boxes[bi].last = k === AR.pop.length - 1 })
  return { boxes, cy: (-(y1 - y0) * K) / 2, w: (x1 - x0) * K, h: (y1 - y0) * K }
})()

function boxTransformI(ctx: CanvasRenderingContext2D, p: Pose, b: GroupBox, extra?: Extra | null, pf?: Extra): void {
  ctx.translate(BX + p.dx, BY + p.dy)
  if (extra) { ctx.translate(0, extra.dy); ctx.scale(extra.s, extra.s) }
  ctx.rotate(p.rot)
  ctx.scale(p.sx, p.sy)
  ctx.translate(b.ox, b.oy)
  if (pf) { ctx.translate(0, pf.dy); ctx.scale(pf.s, pf.s) }
  ctx.scale(b.bs, b.bs)
  ctx.translate(-BOX.anchor[0], -BOX.anchor[1])
}
function boxToScreenI(p: Pose, b: GroupBox, x: number, y: number): Pt {
  const u = ((x - BOX.anchor[0]) * b.bs + b.ox) * p.sx, v = ((y - BOX.anchor[1]) * b.bs + b.oy) * p.sy
  const c = Math.cos(p.rot), si = Math.sin(p.rot)
  return [BX + p.dx + u * c - v * si, BY + p.dy + u * si + v * c]
}

/** The seam's light passes: stroke width, colour, alpha. */
const SEAM_PASSES: readonly (readonly [w: number, rgb: string, a: number])[] = [[34, '255,190,80', 0.16], [16, '255,214,120', 0.4], [6, '255,246,214', 0.95]]

function seamGlowI(p: Pose, b: GroupBox, S: number, extra: Extra | null): void {
  if (S <= 0) return
  g.save(); boxTransformI(g, p, b, extra); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [w, rgb, a] of SEAM_PASSES) {
    g.strokeStyle = 'rgba(' + rgb + ',' + clamp01(a * S) + ')'
    g.lineWidth = w * (0.6 + 0.4 * S)
    g.beginPath(); BOX.seam.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
  }
  g.restore()
}

// the coins: coin j comes out of box j % NB when its lid goes
function coinsMulti(t: number, front: boolean): void {
  const GR = GROUP as Group
  const rnd = mulberry32(7331)
  for (let i = 0; i < N_COINS; i++) {
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd(), r7 = rnd()
    if ((i % 3 === 0) !== front) continue
    const b = GR.boxes[i % NB]
    const tau = t - (b.popAt + 0.012 + 0.1 * r7)
    if (tau <= 0) continue
    const L = boxToScreenI(boxPose(b.popAt), b, OPEN_C[0], OPEN_C[1])
    const th = -Math.PI / 2 + (r1 - 0.5) * 2.1
    const v = 1150 + 700 * r2
    const x = L[0] + (r3 - 0.5) * 150 * (b.bs / BS) + Math.cos(th) * v * tau
    const y = L[1] + 20 + Math.sin(th) * v * tau + 0.5 * 2500 * tau * tau
    if (y > H + 120) continue
    const size = 58 + 56 * r4
    const grow = 0.35 + 0.65 * smooth(0, 0.08, tau)
    const spin = (7 + 8 * r5) * (r6 < 0.5 ? -1 : 1)
    const flip = Math.cos(spin * tau + r6 * 6.283)
    const sx = Math.sign(flip || 1) * Math.max(0.1, Math.abs(flip))
    g.save()
    g.translate(x, y)
    g.rotate((r1 - 0.5) * 0.8 + 0.9 * tau * Math.sign(spin))
    g.scale(sx * grow, grow)
    g.drawImage(A.coin, -size / 2, -size / 2, size, size)
    g.restore()
  }
}

/** The pile's state for this frame: whether it is on screen, where, how big and its tilt. */
interface PileState {
  on: boolean
  x: number
  y: number
  s: number
  rot: number
}
function drawGroup(t: number, p: Pose, S: number, pile: PileState): void {
  const GR = GROUP as Group
  const bs = GR.boxes
  const C0: Pt = [BX + p.dx, BY + p.dy + GR.cy]
  if (S > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(C0[0], C0[1] - 20, 430 * (GR.h / 531), '255,170,70', 0.32 * S); g.restore() }
  // closed, or the new box popping in at the end
  if (t < T_POP || t >= T_BACK) {
    let extra: Extra | null = null
    const q: Pose = { ...p }
    if (t >= T_BACK) {
      const k = spring(t - T_BACK, 260, 18)
      extra = { s: k, dy: GR.cy * (1 - k) }
      q.rot += -12 * DEG * (1 - k)
    }
    for (const b of bs) { g.save(); boxTransformI(g, q, b, extra); g.drawImage(A['box-full'], 0, 0); g.restore() }
    if (S > 0) for (const b of bs) seamGlowI(p, b, S, null)
    if (pile.on && t < T_BACK) drawPile(t, pile.x, pile.y, pile.s, pile.rot)
    return
  }
  // between the first pop and the new box: each box closed until its own pop, then open and shrinking away
  for (const b of bs) {
    if (t < b.popAt) {
      g.save(); boxTransformI(g, p, b); g.drawImage(A['box-full'], 0, 0); g.restore()
      seamGlowI(p, b, 0.85 + 0.15 * Math.sin(2 * Math.PI * 9.3 * t), null)
      continue
    }
    const e = inCubic(clamp01((t - b.popAt - 0.1) / 0.26))
    if (e >= 1) continue
    const pf: Extra = { s: 1 - 0.45 * e, dy: 60 * e }
    g.save(); g.globalAlpha = 1 - e; boxTransformI(g, p, b, null, pf); g.drawImage(A['box-back'], 0, 0)
    const beam = smooth(b.popAt, b.popAt + 0.05, t) * (1 - smooth(b.popAt + 0.12, b.popAt + 0.36, t))
    if (beam > 0) {
      g.globalCompositeOperation = 'lighter'
      const o = BOX.opening
      g.beginPath(); o.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath()
      g.fillStyle = 'rgba(255,230,170,' + beam + ')'; g.fill()
      g.beginPath(); g.moveTo(o[0][0], o[0][1]); g.lineTo(o[2][0], o[2][1]); g.lineTo(o[2][0] + 150, -620); g.lineTo(o[0][0] - 150, -620); g.closePath()
      const gb = g.createLinearGradient(0, 260, 0, -620)
      gb.addColorStop(0, 'rgba(255,236,170,' + 0.8 * beam + ')'); gb.addColorStop(0.45, 'rgba(255,200,90,' + 0.3 * beam + ')'); gb.addColorStop(1, 'rgba(255,190,80,0)')
      g.fillStyle = gb; g.fill()
      g.globalCompositeOperation = 'source-over'
    }
    g.drawImage(A['box-front'], 0, 0)
    g.restore()
  }
  coinsMulti(t, false)
  if (pile.on) drawPile(t, pile.x, pile.y, pile.s, pile.rot)
  coinsMulti(t, true)
  // the lids, each launched outward from where it sat when it popped
  for (const b of bs) {
    const tl = t - b.popAt
    if (tl < 0 || tl >= 0.75) continue
    const p0 = boxPose(b.popAt)
    const c0 = boxToScreenI(p0, b, BOX.lidC[0], BOX.lidC[1])
    const vx = 240 * Math.sign(b.ox || 1) * 0.6 + b.ox * 1.6
    const x = c0[0] + vx * tl, y = c0[1] - 1900 * tl + 0.5 * 1500 * tl * tl
    const k = spring(tl, 260, 18)
    g.save()
    g.translate(x, y); g.rotate(p0.rot + 3.2 * tl * Math.sign(b.ox || 1)); g.scale(b.bs * lerp(p0.sx, 1.15, k), b.bs * lerp(p0.sy, 1.15, k))
    g.translate(-BOX.lidC[0], -BOX.lidC[1])
    g.drawImage(A['box-lid'], 0, 0)
    g.restore()
  }
  // a flash at each pop, the last one full size
  for (const b of bs) {
    const tf = t - b.popAt
    if (tf <= 0 || tf >= 0.6) continue
    const O = boxToScreenI(boxPose(b.popAt), b, OPEN_C[0], OPEN_C[1])
    const sz = b.last ? 1 : 0.45 + 0.4 * (b.bs / BS)
    const I = Math.exp(-tf / 0.16) * clamp01(tf / 0.02)
    g.save(); g.globalCompositeOperation = 'lighter'
    glow(O[0], O[1] - 30 * sz, 380 * sz, '255,244,220', 0.95 * I * (b.last ? 1 : 0.8))
    glow(O[0], O[1] - 30 * sz, 700 * sz, '255,190,90', 0.35 * I)
    g.restore()
  }
}

// ---- light ------------------------------------------------------------------------------------------------
function glow(x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0 || r <= 0) return
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')')
  gr.addColorStop(0.35, 'rgba(' + rgb + ',' + a * 0.45 + ')')
  gr.addColorStop(1, 'rgba(' + rgb + ',0)')
  g.fillStyle = gr
  g.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// A four-point glint like the reward's own sparkles: a soft violet halo and a white star with concave sides.
function glint(x: number, y: number, r: number, rot: number, a: number): void {
  if (a <= 0.003 || r <= 0.5) return
  g.save()
  g.globalCompositeOperation = 'lighter'
  glow(x, y, r * 1.7, '214,150,255', 0.55 * a)
  g.translate(x, y)
  g.rotate(rot)
  g.globalAlpha = a
  g.fillStyle = '#fff'
  g.beginPath()
  for (let k = 0; k < 4; k++) {
    const a0 = (k * Math.PI) / 2, a1 = a0 + Math.PI / 2
    const tip: Pt = [Math.cos(a0) * r, Math.sin(a0) * r]
    const nxt: Pt = [Math.cos(a1) * r, Math.sin(a1) * r]
    const mid = a0 + Math.PI / 4, ci = r * 0.13
    if (k === 0) g.moveTo(tip[0], tip[1])
    g.quadraticCurveTo(Math.cos(mid) * ci, Math.sin(mid) * ci, nxt[0], nxt[1])
  }
  g.closePath()
  g.fill()
  g.restore()
}

// ---- the coins that burst out ------------------------------------------------------------------------------
// more credits, more coins out of the box: 8 at 1,000 up to 28 at 20,000 (log scale)
const N_COINS = PRIZE ? PRIZE.n : Math.round(8 + 20 * Math.log(Math.max(1, CREDITS / 1000)) / Math.log(20))
const PSK = PS * (PILE.s || 1)   // the reward's scale: a prize is drawn larger as it grows
function coins(t: number, launch: Pt, front: boolean): void {
  if (t < T_POP) return
  const rnd = mulberry32(7331)
  for (let i = 0; i < N_COINS; i++) {
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd(), r7 = rnd()
    const isFront = i % 3 === 0
    if (isFront !== front) continue
    const t0 = T_POP + 0.012 + 0.16 * r7
    const tau = t - t0
    if (tau <= 0) continue
    const th = -Math.PI / 2 + (r1 - 0.5) * 2.1
    const v = 1150 + 700 * r2
    const x = launch[0] + (r3 - 0.5) * 150 + Math.cos(th) * v * tau
    const y = launch[1] + 20 + Math.sin(th) * v * tau + 0.5 * 2500 * tau * tau
    if (y > H + 120) continue
    const size = 58 + 56 * r4
    const grow = 0.35 + 0.65 * smooth(0, 0.08, tau)
    const spin = (7 + 8 * r5) * (r6 < 0.5 ? -1 : 1)
    const flip = Math.cos(spin * tau + r6 * 6.283)
    const sx = Math.sign(flip || 1) * Math.max(0.1, Math.abs(flip))
    g.save()
    g.translate(x, y)
    g.rotate((r1 - 0.5) * 0.8 + 0.9 * tau * Math.sign(spin))
    g.scale(sx * grow, grow)
    g.drawImage(A.coin, -size / 2, -size / 2, size, size)
    g.restore()
  }
}

// ---- words ---------------------------------------------------------------------------------------------------
// Drawn like the stickers: white, a cyan offset up and left, a magenta one down and right, over a soft dark-violet
// shadow so they read on the glow.
function stickerText(str: string, x: number, y: number, px: number, weight: number, a: number, off: number, fill = '#ffffff'): void {
  if (a <= 0.003) return
  g.save()
  g.font = weight + ' ' + px + 'px ' + FONT
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  // figures on one fixed advance, so a counting number does not jitter
  const fig = Math.max(...'0123456789'.split('').map((c) => g.measureText(c).width))
  const adv = (c: string): number => (c >= '0' && c <= '9' ? fig : g.measureText(c).width)
  const total = [...str].reduce((s, c) => s + adv(c), 0)
  const pass = (dx: number, dy: number, style: string, alpha: number, blur: number): void => {
    g.globalAlpha = a * alpha
    g.fillStyle = style
    g.shadowColor = blur ? 'rgba(30,0,60,0.85)' : 'transparent'
    g.shadowBlur = blur
    let cx = x - total / 2 + dx
    for (const c of str) {
      const w = adv(c)
      g.fillText(c, cx + (w - g.measureText(c).width) / 2, y + dy)
      cx += w
    }
  }
  pass(0, off * 0.6, '#1a0030', 0.9, px * 0.35)
  pass(-off, -off, '#5fcee7', 1, 0)
  pass(off, off, '#ea43eb', 1, 0)
  pass(0, 0, fill, 1, 0)
  g.restore()
}

const fmt = (n: number): string => '+' + n.toLocaleString('en-US')

function words(tIn: number): void {
  // words step once per 60 fps frame: the two motion-blur subframes of a frame draw them in the same place, so
  // they stay sharp instead of doubling
  const t = Math.floor(tIn * 60 + 1e-6) / 60
  const out = 1 - smooth(T_EXIT - 0.1, T_EXIT + 0.14, t)
  const tn = t - T_NUM
  if (tn > 0 && out > 0) {
    // the number: out of the front coin, up to the top on a heavy spring, popping to size and counting up as it goes
    const m = spring(tn, 120, 20)
    const y = lerp(PY + 95, NUM_Y, m)
    const s = (0.3 + 0.7 * spring(tn, 220, 15)) * (1 + 0.1 * bump((t - T_LAND) / 0.28)) * (1 - 0.25 * (1 - out))
    const n = Math.round(CREDITS * (1 - Math.pow(1 - clamp01(tn / (T_LAND - T_NUM)), 3)))
    const a = smooth(0, 0.06, tn) * out
    g.save()
    g.translate(PX, y); g.scale(s, s); g.translate(-PX, -y)
    const big = !PRIZE ? fmt(n) : PRIZE.count ? fmt(Math.round(PRIZE.count * (1 - Math.pow(1 - clamp01(tn / (T_LAND - T_NUM)), 3)))) : PRIZE.big ?? ''
    stickerText(big, PX, y, 132, 800, a, 5)
    g.restore()
    // "Credits" under it, once it has landed
    const tl = t - (T_LAND - 0.12)
    if (tl > 0) {
      const ly = NUM_Y + 70 + 16 * (1 - spring(tl, 170, 26))
      stickerText(PRIZE ? (DEAL ? DEAL + '% Off Plus' : PRIZE.small) : 'Credits', PX, ly, 54, 700, smooth(0, 0.22, tl) * out, 2.5)
    }
    // a glint either side as it lands
    const tg = t - T_LAND
    if (tg > 0 && tg < 0.5) {
      const r = 46 * bump(tg / 0.5)
      glint(PX - 330, NUM_Y - 100, r, 2 * tg, out)
      glint(PX + 330, NUM_Y - 20, r * 0.7, -2 * tg, out)
    }
  }
  const tt = t - T_TAP
  if (tt > 0 && out > 0 && DEAL) {
    // the CLAIM button pops up under the pile on a soft glow and breathes
    const claim = A.claim as HTMLImageElement | HTMLCanvasElement   // loaded whenever ?deal= is set
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const a = smooth(0, 0.2, tt) * out
    const s = (0.6 + 0.4 * spring(tt, 220, 15)) * (1 + 0.035 * (1 - pulse))
    const y = CLAIM_Y + 14 * (1 - spring(tt, 170, 26))
    const bh = CLAIM_W * claim.height / claim.width
    g.save(); g.globalCompositeOperation = 'lighter'
    glow(PX, y, 300, '140,80,255', 0.24 * a * (0.7 + 0.3 * (1 - pulse)))
    g.restore()
    g.save(); g.globalAlpha = a; g.translate(PX, y); g.scale(s, s)
    g.drawImage(claim, -CLAIM_W / 2, -bh / 2, CLAIM_W, bh)
    g.restore()
  } else if (tt > 0 && out > 0 && !NO_TAP) {
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const a = smooth(0, 0.3, tt) * (0.7 + 0.3 * pulse) * out
    const y = TAP_Y + 14 * (1 - spring(tt, 170, 26))
    stickerText('Tap to Continue!', PX, y, 54, 700, a, 2, '#ededf0')
  }
}

// ---- the frame ---------------------------------------------------------------------------------------------
async function seek(tIn: number): Promise<void> {
  await ready
  const t = ((tIn % DUR) + DUR) % DUR
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, H)

  // camera: a kick at the pop
  const tk = t - (T_POP + D)      // the kick comes with the last pop
  const kick = tk > 0 && tk < 0.4 ? Math.exp(-tk / 0.07) : 0
  g.translate(W / 2 + 11 * kick * Math.sin(2 * Math.PI * 31 * tk), H / 2 + 9 * kick * Math.cos(2 * Math.PI * 27 * tk + 0.6))
  g.translate(-W / 2, -H / 2)

  const p = boxPose(t)
  const S = seamLight(t)

  // the pile's presence and pose
  const tr = t - T_REV
  const pileOn = t >= T_REV && t < T_GONE
  const open0: Pt = GROUP ? [BX, BY + GROUP.cy] : boxToScreen(boxPose(T_POP), OPEN_C[0], OPEN_C[1])
  let ps = 0, px = PX, py = PY, prot = 0
  if (pileOn) {
    const k = spring(tr, 220, 15)
    ps = PSK * (0.12 + 0.88 * k)
    const m = spring(tr, 170, 26)
    px = lerp(open0[0], PX, m)
    py = lerp(open0[1] + 70, PY, m)
    py += 8 * Math.sin((2 * Math.PI * (t - 2.2)) / 1.8) * smooth(2.0, 2.6, t) * (1 - smooth(T_EXIT, T_EXIT + 0.1, t))
    if (t >= T_EXIT) {
      const gth = bump(clamp01((t - T_EXIT) / 0.16))
      const sh = inCubic(clamp01((t - (T_EXIT + 0.08)) / (T_GONE - T_EXIT - 0.08)))
      ps *= (1 + 0.06 * gth) * (1 - sh)
      prot = -7 * DEG * sh
      py -= 24 * sh
    }
  }
  const presence = pileOn ? smooth(T_REV, T_REV + 0.25, t) * (1 - smooth(T_EXIT + 0.05, T_GONE, t)) : 0

  // warm light round the closed box as the seam lights up
  if (S > 0 && !GROUP) {
    g.save(); g.globalCompositeOperation = 'lighter'
    const c = boxToScreen(p, BOX.center[0], BOX.center[1])
    glow(c[0], c[1] - 40, 430, '255,170,70', 0.32 * S)
    g.restore()
  }

  // the purple glow behind the pile
  const rayA = smooth(T_POP, T_POP + 0.12, t) * (1 - smooth(T_EXIT + 0.05, T_EXIT + 0.4, t))
  if (rayA > 0) {
    const m = spring(t - T_POP, 170, 26)
    const cx = lerp(open0[0], PX, m), cy = lerp(open0[1], PY - 20, m)
    const R = 760 * spring(t - T_POP, 90, 20)
    g.save()
    g.globalCompositeOperation = 'lighter'
    glow(cx, cy, 600 * (0.4 + 0.6 * R / 760), '128,40,230', 0.5 * rayA)
    glow(cx, cy, 300, '255,200,120', 0.16 * rayA)
    g.restore()
  }

  const boxOpen = t >= T_POP && t < T_BACK
  if (GROUP) {
    drawGroup(t, p, S, { on: pileOn, x: px, y: py, s: ps, rot: prot })
  } else if (!boxOpen) {
    // the closed box: the sticker's own pixels
    let extra: Extra | null = null
    if (t >= T_BACK) {
      const k = spring(t - T_BACK, 260, 18)
      extra = { s: k, dy: -(BOX.anchor[1] - BOX.center[1]) * BS * (1 - k) }
      p.rot += -12 * DEG * (1 - spring(t - T_BACK, 260, 18))
    }
    g.save(); boxTransform(g, p, extra); g.drawImage(A['box-full'], 0, 0); g.restore()
    if (S > 0) {
      // light leaking from the lid's seam
      g.save(); boxTransform(g, p); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'
      for (const [w, rgb, a] of SEAM_PASSES) {
        g.strokeStyle = 'rgba(' + rgb + ',' + clamp01(a * S) + ')'
        g.lineWidth = w * (0.6 + 0.4 * S)
        g.beginPath(); BOX.seam.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
      }
      g.restore()
    }
  } else {
    // the open box. Once the pile is out it drops away behind it; for the pile's first moments a second copy of the
    // front wall sits over it, so the pile comes up out of the box, then that copy fades in 0.08 s.
    const tb = Math.max(0, t - T_REV)
    const extra: Extra = { s: 1 - 0.35 * smooth(0, 0.4, tb), dy: 0.5 * 3200 * tb * tb }
    const baseA = 1 - smooth(0.12, 0.30, tb)
    const overA = 1 - smooth(T_REV + 0.04, T_REV + 0.12, t)
    if (baseA > 0) {
      g.save(); g.globalAlpha = baseA; boxTransform(g, p, extra); g.drawImage(A['box-back'], 0, 0)
      // the inside lit, and a beam up out of it
      const beam = (smooth(T_POP, T_POP + 0.05, t) * (1 - 0.45 * smooth(T_POP + 0.1, T_POP + 0.4, t))) * (1 - smooth(T_REV + 0.15, T_REV + 0.45, t))
      if (beam > 0) {
        g.globalCompositeOperation = 'lighter'
        const o = BOX.opening
        g.beginPath(); o.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath()
        const gi = g.createLinearGradient(0, 280, 0, 200)
        gi.addColorStop(0, 'rgba(255,200,90,' + 0.9 * beam + ')'); gi.addColorStop(1, 'rgba(255,240,200,' + beam + ')')
        g.fillStyle = gi; g.fill()
        const top = -620
        g.beginPath()
        g.moveTo(o[0][0], o[0][1]); g.lineTo(o[2][0], o[2][1])
        g.lineTo(o[2][0] + 150, top); g.lineTo(o[0][0] - 150, top); g.closePath()
        const gb = g.createLinearGradient(0, 260, 0, top)
        gb.addColorStop(0, 'rgba(255,236,170,' + 0.85 * beam + ')')
        gb.addColorStop(0.45, 'rgba(255,200,90,' + 0.35 * beam + ')')
        gb.addColorStop(1, 'rgba(255,190,80,0)')
        g.fillStyle = gb; g.fill()
      }
      g.restore()
    }
    coins(t, open0, false)
    if (baseA > 0) { g.save(); g.globalAlpha = baseA; boxTransform(g, p, extra); g.drawImage(A['box-front'], 0, 0); g.restore() }
    if (pileOn) drawPile(t, px, py, ps, prot)
    coins(t, open0, true)
    if (overA > 0 && baseA > 0) { g.save(); g.globalAlpha = overA * baseA; boxTransform(g, p, extra); g.drawImage(A['box-front'], 0, 0); g.restore() }

    // the lid, launched from where it sat at the pop
    const tl = t - T_POP
    if (tl >= 0 && tl < 0.75) {
      const p0 = boxPose(T_POP)
      const c0 = boxToScreen(p0, BOX.lidC[0], BOX.lidC[1])
      const x = c0[0] + 240 * tl, y = c0[1] - 1900 * tl + 0.5 * 1500 * tl * tl
      const k = spring(tl, 260, 18)
      const sx = lerp(p0.sx, 1.15, k), sy = lerp(p0.sy, 1.15, k)
      g.save()
      g.translate(x, y); g.rotate(p0.rot + 3.2 * tl); g.scale(BS * sx, BS * sy)
      g.translate(-BOX.lidC[0], -BOX.lidC[1])
      g.drawImage(A['box-lid'], 0, 0)
      g.restore()
    }
  }
  if (!GROUP && !boxOpen && pileOn) drawPile(t, px, py, ps, prot)

  // glints on the pile's sparkles and round its edge
  if (presence > 0) {
    const toS = (x: number, y: number): Pt => {
      const u = (x - PILE.c[0]) * ps, v = (y - PILE.c[1]) * ps
      const c = Math.cos(prot), s = Math.sin(prot)
      return [px + u * c - v * s, py + u * s + v * c]
    }
    const all: { s: Spark; base: boolean; i: number }[] = PILE.sparkles.map((s, i) => ({ s, base: true, i })).concat(PILE.extra.map((s, i) => ({ s, base: false, i: i + 3 })))
    const rnd = mulberry32(99)
    for (const { s, base, i } of all) {
      const period = 1.1 + 0.7 * rnd(), phase = rnd() * period
      const u = (((t - T_REV - phase) % period) + period) % period / period
      const pulse = Math.pow(bump(u), 2)
      const q = toS(s[0], s[1])
      const r = (base ? 34 + 30 * pulse : 40 * pulse) * s[2] * (ps / PS)
      glint(q[0], q[1], r, 0.6 * t + i, presence * (base ? 0.55 + 0.45 * pulse : pulse))
    }
  }

  words(t)

  // the flash at the pop
  if (!GROUP && tk > 0 && tk < 0.6) {
    g.save(); g.globalCompositeOperation = 'lighter'
    const I = Math.exp(-tk / 0.16) * clamp01(tk / 0.02)
    glow(open0[0], open0[1] - 30, 380, '255,244,220', 0.95 * I)
    glow(open0[0], open0[1] - 30, 700, '255,190,90', 0.35 * I)
    g.restore()
  }
  // the glint the pile shrinks into
  const tv = t - (T_GONE - 0.1)
  if (tv > 0 && tv < 0.34) {
    const r = 150 * bump(tv / 0.34) * (1 - 0.3 * tv)
    glint(PX, PY - 24, r, 2.2 * tv, 1)
  }
}

function drawPile(t: number, x: number, y: number, s: number, rot: number): void {
  if (s <= 0.001) return
  g.save()
  g.translate(x, y); g.rotate(rot); g.scale(s, s); g.translate(-PILE.c[0], -PILE.c[1])
  g.drawImage(A['reward-pile'], 0, 0)
  g.restore()
  // the shine: a bright band across the pile, inside its own silhouette
  const u = (t - T_SH) / 0.62
  if (u > 0 && u < 1) {
    const o = A.off.getContext('2d') as CanvasRenderingContext2D
    o.setTransform(1, 0, 0, 1, 0, 0)
    o.globalCompositeOperation = 'source-over'
    const ow = A.off.width, oh = A.off.height
    o.clearRect(0, 0, ow, oh)
    o.drawImage(A['reward-pile'], 0, 0, ow, oh)
    o.globalCompositeOperation = 'source-in'
    const bx = lerp(-260, ow + 260, inOutCubic(u))
    const gr = o.createLinearGradient(bx - 120, 0, bx + 120, 0)
    gr.addColorStop(0, 'rgba(255,255,255,0)')
    gr.addColorStop(0.5, 'rgba(255,255,255,0.75)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    o.setTransform(1, 0, -0.45, 1, 0, 0)
    o.fillStyle = gr
    o.fillRect(-400, 0, ow + 800 + oh, oh)
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = 0.55 * bump(u) ** 0.5
    g.translate(x, y); g.rotate(rot); g.scale(s * PILE.w / ow, s * PILE.h / oh); g.translate(-PILE.c[0] * ow / PILE.w, -PILE.c[1] * oh / PILE.h)
    g.drawImage(A.off, 0, 0)
    g.restore()
  }
}

;(window as Window & { DURATION?: number }).DURATION = DUR
startLive({ dur: DUR, posterT: POSTER_T, seek })
`;export{e as default};