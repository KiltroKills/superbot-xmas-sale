var e=`// The prize roll film, in TypeScript (films/gift-open-roll/index.html, "Gift box opening, prize roll").
//
// A port of films/gift-open-roll/index.html's script, line for line: the same constants, beats, springs, seeded randoms
// and draw order, so seek(t) paints the same frame as the original page at every t. The markup and styles are
// ts/gift-open-roll/index.html's (the film page's own); startLive() plays it on its own clock (9.05 s by default; ?hold=
// shortens the hold and so the loop). Not a tile of its own: the claim flow film loads it in a same-origin iframe as
// ../gift-open-roll/index.html?tap=0&hold=1.7&land=credits-10000&driven=1 and drives it through window.seek, reading
// window.FILM.T_LAND for its time map.
//
// A film as a pure function of time: seek(t) paints frame t from scratch. docs/shotlist.md has the states.
// The box, its opening, the words and every piece of art are ../gift-open-reward's (the same sticker box, the same
// prizes); what is new is the roll: the prizes flash through in place, slow down and land on ?land=<id>.

import { spring, mulberry32 } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

type Pt = [x: number, y: number]
type Rgb = [r: number, g: number, b: number]
type Ink = [x0: number, y0: number, x1: number, y1: number]
/** The token a prize bursts out when it is won. */
type TokenKind = 'coin' | 'photo-card' | 'play' | 'plus'

const W = 1080, H = 1080, FPS = 60
const ART = '../gift-open-reward/assets/'
const cv = document.getElementById('film') as HTMLCanvasElement
const g = cv.getContext('2d') as CanvasRenderingContext2D
const Q = new URLSearchParams(location.search)
const NO_TAP = Q.get('tap') === '0'   // ?tap=0: no "Tap to Continue!" (the claim flow film draws its own CLAIM button there)

// ---- the box, as ../gift-open-reward measured it (assets/geom.json) -----------------------------------------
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
const BS = 1.25                  // the box on screen: 463 x 531
const BX = 540, BY = 838         // the box's bottom centre
const PX = 540, PY = 600         // where the prize stands
const PS = 0.5                   // the reward art's base scale (a credit pile's 2048 px -> about 1016 on screen)

// ---- the prizes ---------------------------------------------------------------------------------------------
// Every prize the gift films open into: five credit piles, five Free Plus lengths, seven image packs, seven video
// packs. file, image size, ink box (measured with magick -trim), s = its size once won (x PS, the gift films' own
// scale), rarity (the colour of the light behind it), the token that bursts out when it is won (n of them), words.
interface PrizeSpec {
  file: string
  w: number
  h: number
  ink: Ink
  s: number
  /** rarity: 0 common, 1 rare, 2 epic, 3 legendary */
  r: number
  p: TokenKind
  n: number
  big: string
  small: string
}
/** A prize with what the roll works out from its spec once (its id, ink centre, won and roll scales, light colour). */
interface Prize extends PrizeSpec {
  id: string
  c: Pt
  full: number
  roll: number
  col: Rgb
}
const PRIZE_SPECS: Record<string, PrizeSpec> = {
  'credits-1000': { file: 'reward-pile-1000.png', w: 719, h: 648, ink: [22, 22, 698, 629], s: 1, r: 0, p: 'coin', n: 8, big: '+1,000', small: 'Credits' },
  'credits-2000': { file: 'reward-pile-2000.png', w: 1325, h: 764, ink: [22, 23, 1302, 741], s: 1, r: 0, p: 'coin', n: 13, big: '+2,000', small: 'Credits' },
  'credits-5000': { file: 'reward-pile.png', w: 2048, h: 1120, ink: [72, 60, 1958, 1077], s: 1, r: 1, p: 'coin', n: 18, big: '+5,000', small: 'Credits' },
  'credits-10000': { file: 'reward-pile-10000.png', w: 2048, h: 1120, ink: [9, 16, 2043, 1108], s: 1, r: 2, p: 'coin', n: 23, big: '+10,000', small: 'Credits' },
  'credits-20000': { file: 'reward-pile-20000.png', w: 2048, h: 1120, ink: [5, 6, 2046, 1115], s: 1, r: 3, p: 'coin', n: 28, big: '+20,000', small: 'Credits' },
  'plus-day': { file: 'prize-plus-day.png', w: 1065, h: 847, ink: [14, 18, 1049, 847], s: 1.3, r: 0, p: 'plus', n: 8, big: '1 Day', small: 'Free Plus' },
  'plus-3-days': { file: 'prize-plus-3-days.png', w: 920, h: 817, ink: [22, 22, 898, 794], s: 1.46, r: 1, p: 'plus', n: 11, big: '3 Days', small: 'Free Plus' },
  'plus-week': { file: 'prize-plus-week.png', w: 2042, h: 1120, ink: [24, 0, 2018, 1105], s: 1, r: 1, p: 'plus', n: 18, big: '1 Week', small: 'Free Plus' },
  'plus-1-month': { file: 'prize-plus-1-month.png', w: 2048, h: 1120, ink: [8, 6, 2039, 1105], s: 0.95, r: 2, p: 'plus', n: 20, big: '1 Month', small: 'Free Plus' },
  'plus-3-months': { file: 'prize-plus-3-months.png', w: 2048, h: 1120, ink: [4, 7, 2046, 1111], s: 1, r: 3, p: 'plus', n: 28, big: '3 Months', small: 'Free Plus' },
  'image-pack-10': { file: 'prize-image-pack-10.png', w: 1182, h: 1065, ink: [24, 23, 1158, 1041], s: 0.6, r: 0, p: 'photo-card', n: 8, big: '+10', small: 'Images' },
  'image-pack-25': { file: 'prize-image-pack-25.png', w: 1323, h: 1076, ink: [24, 24, 1306, 1052], s: 0.671, r: 0, p: 'photo-card', n: 11, big: '+25', small: 'Images' },
  'image-pack-50': { file: 'prize-image-pack-50.png', w: 1344, h: 1113, ink: [24, 16, 1331, 1090], s: 0.78, r: 1, p: 'photo-card', n: 14, big: '+50', small: 'Images' },
  'image-pack-100': { file: 'prize-image-pack-100.png', w: 1342, h: 1144, ink: [24, 17, 1330, 1120], s: 0.881, r: 1, p: 'photo-card', n: 17, big: '+100', small: 'Images' },
  'image-pack-250': { file: 'prize-image-pack-250.png', w: 1315, h: 964, ink: [11, 24, 1311, 941], s: 0.985, r: 2, p: 'photo-card', n: 21, big: '+250', small: 'Images' },
  'image-pack-500': { file: 'prize-image-pack-500.png', w: 1310, h: 1191, ink: [8, 24, 1310, 1184], s: 1.0, r: 2, p: 'photo-card', n: 25, big: '+500', small: 'Images' },
  'image-pack-1000': { file: 'prize-image-pack-1000.png', w: 1383, h: 1083, ink: [24, 24, 1380, 1059], s: 1.121, r: 3, p: 'photo-card', n: 28, big: '+1,000', small: 'Images' },
  'video-pack-5': { file: 'prize-video-pack-5.png', w: 546, h: 477, ink: [24, 23, 522, 453], s: 1.44, r: 0, p: 'play', n: 8, big: '+5', small: 'Videos' },
  'video-pack-10': { file: 'prize-video-pack-10.png', w: 676, h: 622, ink: [24, 24, 652, 598], s: 1.44, r: 0, p: 'play', n: 11, big: '+10', small: 'Videos' },
  'video-pack-25': { file: 'prize-video-pack-25.png', w: 918, h: 657, ink: [24, 24, 894, 633], s: 1.44, r: 1, p: 'play', n: 15, big: '+25', small: 'Videos' },
  'video-pack-50': { file: 'prize-video-pack-50.png', w: 1085, h: 754, ink: [24, 24, 1061, 730], s: 1.44, r: 1, p: 'play', n: 18, big: '+50', small: 'Videos' },
  'video-pack-100': { file: 'prize-video-pack-100.png', w: 1117, h: 756, ink: [24, 24, 1093, 733], s: 1.44, r: 2, p: 'play', n: 21, big: '+100', small: 'Videos' },
  'video-pack-250': { file: 'prize-video-pack-250.png', w: 1224, h: 766, ink: [24, 23, 1200, 742], s: 1.44, r: 2, p: 'play', n: 25, big: '+250', small: 'Videos' },
  'video-pack-500': { file: 'prize-video-pack-500.png', w: 1254, h: 854, ink: [12, 24, 1242, 830], s: 1.44, r: 3, p: 'play', n: 28, big: '+500', small: 'Videos' },
}
// rarity light, the owner's colours (2026-12-14): common grey, rare blue (#3357E8), epic and legendary purple (#B53AE8; no red)
const RARITY: Rgb[] = [[160, 160, 170], [51, 87, 232], [181, 58, 232], [181, 58, 232]]
const POP_COL: Rgb = [128, 40, 230]  // the gift films' purple, the light's colour before the first flash
const ROLL_FIT = 600 * 420       // a prize in the roll covers about this much screen...
const ROLL_MAX: Pt = [660, 470]  // ...inside this box, and never much more than its won size
const PRIZES: Record<string, Prize> = {}
for (const [id, spec] of Object.entries(PRIZE_SPECS)) {
  const [x0, y0, x1, y1] = spec.ink
  const iw = x1 - x0, ih = y1 - y0
  const full = PS * spec.s
  const fit = Math.min(Math.sqrt(ROLL_FIT / (iw * ih)), ROLL_MAX[0] / iw, ROLL_MAX[1] / ih)
  PRIZES[id] = {
    ...spec,
    id,
    c: [(x0 + x1) / 2, (y0 + y1) / 2],
    full,
    roll: Math.min(fit, Math.max(full, 0.8 * fit)),   // a small prize reads smaller, never lost in the light
    col: RARITY[spec.r],
  }
}
const isPrizeId = (id: string | null): id is string => id !== null && Object.hasOwn(PRIZES, id)

// ---- the roll -----------------------------------------------------------------------------------------------
// What flashes, in order, and how many 60 fps frames each holds: eight at the top speed (15 a second), then each step
// a little longer, a gold 3 Months going by, a near stop on +1,000 Credits, then the click over to the win.
const LAND_Q = Q.get('land')
const LAND: string = isPrizeId(LAND_Q) ? LAND_Q : 'credits-10000'
const ROLL: string[] = ['image-pack-50', 'credits-2000', 'plus-week', 'video-pack-100', 'credits-20000', 'image-pack-10', 'plus-day', 'video-pack-25',
  'credits-5000', 'image-pack-500', 'plus-1-month', 'video-pack-5', 'credits-1000', 'image-pack-1000', 'plus-3-days', 'video-pack-250',
  'credits-2000', 'image-pack-100', 'video-pack-10', 'plus-3-months', 'image-pack-25', 'video-pack-50', 'credits-1000']
if (ROLL[ROLL.length - 1] === LAND) ROLL[ROLL.length - 1] = 'image-pack-10'
const STEPS: readonly number[] = [4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 6, 6, 7, 8, 9, 10, 12, 14, 17, 21, 26, 36]
const F_ROLL = 97                 // the frame the first prize rises out of the box
const STARTS: number[] = []
{ let f = F_ROLL; for (const s of STEPS) { STARTS.push(f / FPS); f += s } STARTS.push(f / FPS) }
const SEQ: Prize[] = ROLL.map((id) => PRIZES[id]).concat([PRIZES[LAND]])
const WIN: Prize = PRIZES[LAND]

// ---- the clock ----------------------------------------------------------------------------------------------
interface Hop {
  t: number
  a: number
  dir: number
}
const HOPS: Hop[] = [{ t: 0.15, a: 0.45, dir: -1 }, { t: 0.49, a: 0.72, dir: 1 }, { t: 0.83, a: 1.0, dir: -1 }]
const HD = 0.32                  // one hop
const T_CH = 1.17                // the charge squash begins
const T_POP = 1.40               // the lid goes
const T_ROLL = STARTS[0]         // the first prize rises out of the box; the roll is on
const T_LAND = STARTS[ROLL.length]   // the click over to the win (5.25 s)
const T_TAP = T_LAND + 0.70      // "Tap to Continue!"
const T_SH = T_LAND + 1.05       // the shine sweep
const T_EXIT = T_LAND + (Number(Q.get('hold')) || 2.5)   // the win gathers and goes (7.75 s; ?hold=<s> shortens the hold)
const T_GONE = T_EXIT + 0.34
const T_BACK = T_EXIT + 0.5      // a new box pops in
const DUR = T_BACK + 0.8         // 9.05 s
/** The frame held under reduced motion and before the first play: the charge, the closed box squashed low with its
 *  seam blazing (the original names no poster). */
const POSTER_T = 1.3

// ---- the words ----------------------------------------------------------------------------------------------
const FONT = 'InterSB'
const NUM_Y = 196                // the big line's baseline
const TAP_Y = 975

// ---- helpers ------------------------------------------------------------------------------------------------
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const smooth = (e0: number, e1: number, x: number): number => { const u = clamp01((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u) }
const inCubic = (u: number): number => u * u * u
const inOutCubic = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const bump = (u: number): number => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u))
const DEG = Math.PI / 180
const rgba = (c: readonly number[], a: number): string => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + Math.max(0, a) + ')'

const load = (src: string): Promise<HTMLImageElement> => new Promise((res, rej) => {
  const im = new Image()
  im.onload = () => im.decode().then(() => res(im), () => res(im))
  im.onerror = () => rej(new Error('cannot load ' + src))
  im.src = src
})

/** A prize's art cut down once to the most it is ever drawn at, and how far it was cut (x, y). */
interface PrizePic {
  im: HTMLCanvasElement
  kx: number
  ky: number
}
interface Art {
  'box-full': HTMLImageElement
  'box-lid': HTMLImageElement
  'box-back': HTMLImageElement
  'box-front': HTMLImageElement
  tok: Record<TokenKind, HTMLImageElement>
  /** each prize file as loaded */
  orig: Record<string, HTMLImageElement>
  /** each prize (by id) cut down */
  pic: Record<string, PrizePic>
  /** the shine's scratch canvas, half the win's art */
  off: HTMLCanvasElement
}
let A!: Art
const ready: Promise<void> = (async () => {
  const face = new FontFace(FONT, 'url(' + ART + 'InterVariable.ttf)', { weight: '100 900' })
  document.fonts.add(await face.load())
  const names = ['box-full', 'box-lid', 'box-back', 'box-front', 'coin', 'particle-photo-card', 'particle-play', 'particle-plus'] as const
  const ims = await Promise.all(names.map((n) => load(ART + n + '.png')))
  const im = Object.fromEntries(names.map((n, i) => [n, ims[i]])) as Record<(typeof names)[number], HTMLImageElement>
  const files = [...new Set(Object.values(PRIZES).map((p) => p.file))]
  const pics = await Promise.all(files.map((f) => load(ART + f)))
  const orig: Record<string, HTMLImageElement> = Object.fromEntries(files.map((f, i) => [f, pics[i]]))
  // each prize's art cut down once to the most it is ever drawn at (the rise's overshoot and a swap's punch on its roll
  // size, or its won size for the win), so a frame never filters a 2048 px picture down
  const pic: Record<string, PrizePic> = {}
  for (const P of Object.values(PRIZES)) {
    const src = orig[P.file]
    const k = Math.min(1, Math.max(1.25 * P.roll, P === WIN ? 1.15 * P.full : 0))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k))
    const o = c.getContext('2d') as CanvasRenderingContext2D
    o.imageSmoothingQuality = 'high'
    o.drawImage(src, 0, 0, c.width, c.height)
    pic[P.id] = { im: c, kx: c.width / src.width, ky: c.height / src.height }
  }
  const off = document.createElement('canvas')
  off.width = Math.round(WIN.w / 2); off.height = Math.round(WIN.h / 2)
  A = {
    'box-full': im['box-full'], 'box-lid': im['box-lid'], 'box-back': im['box-back'], 'box-front': im['box-front'],
    tok: { coin: im.coin, 'photo-card': im['particle-photo-card'], play: im['particle-play'], plus: im['particle-plus'] },
    orig, pic, off,
  }
  await document.fonts.ready
})()

// ---- the box's pose (../gift-open-reward) -------------------------------------------------------------------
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
  if (t >= T_POP) sq += -0.15 + 0.15 * spring(t - T_POP, 260, 13)
  const sy = 1 + sq, sx = 1 - 0.7 * sq
  return { sx, sy, dx, dy, rot }
}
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
function boxToScreen(p: Pose, x: number, y: number): Pt {
  const u = (x - BOX.anchor[0]) * BS * p.sx, v = (y - BOX.anchor[1]) * BS * p.sy
  const c = Math.cos(p.rot), si = Math.sin(p.rot)
  return [BX + p.dx + u * c - v * si, BY + p.dy + u * si + v * c]
}

// ---- light --------------------------------------------------------------------------------------------------
function glow(x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0 || r <= 0) return
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')')
  gr.addColorStop(0.35, 'rgba(' + rgb + ',' + a * 0.45 + ')')
  gr.addColorStop(1, 'rgba(' + rgb + ',0)')
  g.fillStyle = gr
  g.fillRect(x - r, y - r, 2 * r, 2 * r)
}
const glowC = (x: number, y: number, r: number, c: readonly number[], a: number): void => glow(x, y, r, Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]), a)

function glint(x: number, y: number, r: number, rot: number, a: number): void {
  if (a <= 0.003 || r <= 0.5) return
  g.save()
  g.globalCompositeOperation = 'lighter'
  glow(x, y, r * 1.7, '214,150,255', 0.55 * a)
  g.translate(x, y); g.rotate(rot)
  g.globalAlpha = a
  g.fillStyle = '#fff'
  g.beginPath()
  for (let k = 0; k < 4; k++) {
    const a0 = (k * Math.PI) / 2, a1 = a0 + Math.PI / 2
    const tip: Pt = [Math.cos(a0) * r, Math.sin(a0) * r], nxt: Pt = [Math.cos(a1) * r, Math.sin(a1) * r]
    const mid = a0 + Math.PI / 4, ci = r * 0.13
    if (k === 0) g.moveTo(tip[0], tip[1])
    g.quadraticCurveTo(Math.cos(mid) * ci, Math.sin(mid) * ci, nxt[0], nxt[1])
  }
  g.closePath(); g.fill()
  g.restore()
}

// ---- the roll's state at t ------------------------------------------------------------------------------------
/** What the roll shows at t: the step k, its prize, the time since it came up, the step's length in frames, how far
 *  the roll has turned (in prizes) and whether it has landed. */
interface RollState {
  k: number
  item: Prize
  since: number
  step: number
  pos: number
  landed: boolean
}
// The flash on screen steps once per 60 fps frame, so the motion-blur subframes of one frame all show one prize and a
// swap is a clean cut, never a blend of two.
function rollAt(t: number): RollState | null {
  const tq = Math.floor(t * FPS + 1e-6) / FPS
  if (tq < STARTS[0]) return null
  let k = ROLL.length
  for (let i = 0; i < ROLL.length; i++) if (tq < STARTS[i + 1]) { k = i; break }
  const t0 = STARTS[k], t1 = k < ROLL.length ? STARTS[k + 1] : null
  const pos = t1 === null ? k : k + clamp01((t - t0) / (t1 - t0))   // how far the roll has turned, in prizes
  return { k, item: SEQ[k], since: Math.max(0, t - t0), step: t1 === null ? 0 : (t1 - t0) * FPS, pos, landed: k === ROLL.length }
}
// The light behind takes each prize's rarity colour through a 0.12 s low-pass (a sum of step responses, so it is
// closed form in t): the fast flashes blend instead of strobing, the slow ones read.
function rarityLight(t: number): number[] {
  const c: number[] = POP_COL.slice()
  for (let i = 0; i < SEQ.length; i++) {
    const t0 = STARTS[i]
    if (t < t0) break
    const prev = i === 0 ? POP_COL : SEQ[i - 1].col
    const k = 1 - Math.exp(-(t - t0) / 0.12)
    for (let j = 0; j < 3; j++) c[j] += (SEQ[i].col[j] - prev[j]) * k
  }
  return c
}
// the rays' angle: they turn with the roll, so they race at the start and slow as it slows, then drift once it lands
function rayAngle(t: number, R: RollState | null): number {
  const posLand = ROLL.length
  if (!R) return 0
  if (!R.landed) return 0.2 * R.pos
  const dt = t - T_LAND
  return 0.2 * posLand + 0.35 * dt + 0.5 * (1 - Math.exp(-dt / 0.35))
}
function rays(cx: number, cy: number, len: number, ang: number, col: readonly number[], a: number): void {
  if (a <= 0.003) return
  const N = 16, half = 0.085
  g.save()
  g.globalCompositeOperation = 'lighter'
  const gr = g.createRadialGradient(cx, cy, 40, cx, cy, len)
  const hi = [lerp(col[0], 255, 0.45), lerp(col[1], 255, 0.45), lerp(col[2], 255, 0.45)]
  gr.addColorStop(0, rgba(hi, a))
  gr.addColorStop(0.45, rgba(col, a * 0.55))
  gr.addColorStop(1, rgba(col, 0))
  g.fillStyle = gr
  g.beginPath()
  for (let i = 0; i < N; i++) {
    const th = ang + (i * 2 * Math.PI) / N
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(th - half) * len, cy + Math.sin(th - half) * len)
    g.lineTo(cx + Math.cos(th + half) * len, cy + Math.sin(th + half) * len)
    g.closePath()
  }
  g.fill()
  g.restore()
}

// ---- the tokens ---------------------------------------------------------------------------------------------
// At the pop, every prize's token bursts out together (it could be anything): cat coins, photo cards, play coins,
// Plus crowns, out of the box in arcs like the gift films' coins.
const POP_TOKENS: readonly TokenKind[] = ['coin', 'photo-card', 'play', 'plus']
function popBurst(t: number, launch: Pt, front: boolean): void {
  if (t < T_POP) return
  const rnd = mulberry32(7331)
  for (let i = 0; i < 20; i++) {
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd(), r7 = rnd()
    if ((i % 3 === 0) !== front) continue
    const tau = t - (T_POP + 0.012 + 0.16 * r7)
    if (tau <= 0) continue
    const th = -Math.PI / 2 + (r1 - 0.5) * 2.1
    const v = 1150 + 700 * r2
    const x = launch[0] + (r3 - 0.5) * 150 + Math.cos(th) * v * tau
    const y = launch[1] + 20 + Math.sin(th) * v * tau + 0.5 * 2500 * tau * tau
    if (y > H + 120) continue
    token(A.tok[POP_TOKENS[i % 4]], x, y, 58 + 56 * r4, tau, r1, r5, r6, 1)
  }
}
function token(im: HTMLImageElement, x: number, y: number, size: number, tau: number, r1: number, r5: number, r6: number, a: number): void {
  const grow = 0.35 + 0.65 * smooth(0, 0.08, tau)
  const spin = (7 + 8 * r5) * (r6 < 0.5 ? -1 : 1)
  const flip = Math.cos(spin * tau + r6 * 6.283)
  const sx = Math.sign(flip || 1) * Math.max(0.1, Math.abs(flip))
  g.save()
  g.globalAlpha = a
  g.translate(x, y)
  g.rotate((r1 - 0.5) * 0.8 + 0.9 * tau * Math.sign(spin))
  g.scale(sx * grow, grow)
  g.drawImage(im, -size / 2, -size / 2, size, size)
  g.restore()
}
// At the win, its own token bursts out all round it.
function winBurst(t: number, cx: number, cy: number, front: boolean): void {
  const tau = t - T_LAND
  if (tau <= 0 || tau > 2.2) return
  const rnd = mulberry32(4242)
  for (let i = 0; i < WIN.n; i++) {
    const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), r5 = rnd(), r6 = rnd(), r7 = rnd()
    if ((i % 3 === 0) !== front) continue
    const tt = tau - 0.04 * r7
    if (tt <= 0) continue
    const th = (i / WIN.n) * 2 * Math.PI + (r1 - 0.5) * 0.5
    const v = 820 + 620 * r2
    const r0 = 150 + 90 * r3
    const x = cx + Math.cos(th) * (r0 * 0.9 + v * tt)
    const y = cy + Math.sin(th) * (r0 * 0.55 + v * tt * 0.8) + 0.5 * 1900 * tt * tt
    if (y > H + 120 || x < -120 || x > W + 120) continue
    token(A.tok[WIN.p], x, y, 54 + 50 * r4, tt, r1, r5, r6, 1 - smooth(1.4, 2.0, tt))
  }
}

// ---- words: drawn like the stickers (white, a cyan offset up-left, a magenta one down-right, a dark-violet shadow)
function stickerText(str: string, x: number, y: number, px: number, weight: number, a: number, off: number, fill = '#ffffff'): void {
  if (a <= 0.003) return
  g.save()
  g.font = weight + ' ' + px + 'px ' + FONT
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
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

function words(tIn: number, R: RollState | null): void {
  const t = Math.floor(tIn * FPS + 1e-6) / FPS
  if (!R) return
  const out = 1 - smooth(T_EXIT - 0.1, T_EXIT + 0.14, t)
  if (out <= 0) return
  const it = R.item
  const inA = smooth(T_ROLL, T_ROLL + 0.1, t) * out
  // the roll's words: one size down, the same punch as the prize on every swap; at the win they spring up to full
  const land = R.landed ? spring(t - T_LAND, 220, 15) : 0
  const big = lerp(100, 132, land), small = lerp(44, 54, land)
  const punch = 1 + (R.landed ? 0.12 : 0.06) * Math.exp(-R.since / (R.landed ? 0.09 : 0.045))
  const y = NUM_Y
  g.save()
  g.translate(PX, y); g.scale(punch, punch); g.translate(-PX, -y)
  stickerText(it.big, PX, y, big, 800, inA, lerp(4, 5, land))
  g.restore()
  const sy = y + lerp(58, 70, land)
  stickerText(it.small, PX, sy, small, 700, inA, lerp(2, 2.5, land))
  // a glint either side as it lands
  const tg = t - T_LAND
  if (R.landed && tg > 0 && tg < 0.5) {
    const r = 46 * bump(tg / 0.5)
    glint(PX - 330, NUM_Y - 100, r, 2 * tg, out)
    glint(PX + 330, NUM_Y - 20, r * 0.7, -2 * tg, out)
  }
  const tt = t - T_TAP
  if (tt > 0 && !NO_TAP) {
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const a = smooth(0, 0.3, tt) * (0.7 + 0.3 * pulse) * out
    stickerText('Tap to Continue!', PX, TAP_Y + 14 * (1 - spring(tt, 170, 26)), 54, 700, a, 2, '#ededf0')
  }
}

function drawPrize(P: Prize, x: number, y: number, s: number, rot: number, a = 1): void {
  if (s <= 0.001 || a <= 0) return
  g.save()
  g.globalAlpha = a
  const pic = A.pic[P.id]
  g.translate(x, y); g.rotate(rot); g.scale(s, s); g.translate(-P.c[0], -P.c[1]); g.scale(1 / pic.kx, 1 / pic.ky)
  g.drawImage(pic.im, 0, 0)
  g.restore()
}

// the shine: a bright band across the won prize, inside its own silhouette
function shine(t: number, x: number, y: number, s: number, rot: number): void {
  const u = (t - T_SH) / 0.62
  if (u <= 0 || u >= 1) return
  const o = A.off.getContext('2d') as CanvasRenderingContext2D
  const ow = A.off.width, oh = A.off.height
  o.setTransform(1, 0, 0, 1, 0, 0)
  o.globalCompositeOperation = 'source-over'
  o.clearRect(0, 0, ow, oh)
  o.drawImage(A.orig[WIN.file], 0, 0, ow, oh)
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
  g.translate(x, y); g.rotate(rot); g.scale(s * WIN.w / ow, s * WIN.h / oh); g.translate(-WIN.c[0] * ow / WIN.w, -WIN.c[1] * oh / WIN.h)
  g.drawImage(A.off, 0, 0)
  g.restore()
}


// The win, behind the prize: a flash at its centre in white and its rarity colour (no ring: the owner had the ring of
// light taken out on 2026-12-14).
function winFlash(t: number): void {
  const tw = t - T_LAND
  if (tw <= 0 || tw >= 0.7 || t >= T_EXIT) return
  const I = Math.exp(-tw / 0.14) * clamp01(tw / 0.02)
  g.save(); g.globalCompositeOperation = 'lighter'
  glow(PX, PY, 460, '255,244,220', 0.8 * I)
  glowC(PX, PY, 760, WIN.col, 0.4 * I)
  g.restore()
}

/** Glints round the won prize: fractions of its ink box (x, y) and a size. */
const GLINT_AT: readonly (readonly [fx: number, fy: number, s: number])[] = [[0.06, 0.35, 0.6], [0.95, 0.25, 0.55], [0.52, 0.0, 0.5], [0.22, 0.05, 0.45], [0.82, 0.02, 0.5], [0.99, 0.72, 0.45], [0.01, 0.8, 0.45]]

// ---- the frame ----------------------------------------------------------------------------------------------
async function seek(tIn: number): Promise<void> {
  await ready
  const t = ((tIn % DUR) + DUR) % DUR
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, H)

  // camera: a kick at the pop and a smaller one at the win
  const tk = t - T_POP, tw = t - T_LAND
  const kick = tk > 0 && tk < 0.4 ? Math.exp(-tk / 0.07) : 0
  const kick2 = tw > 0 && tw < 0.4 ? 0.7 * Math.exp(-tw / 0.07) : 0
  g.translate(11 * kick * Math.sin(2 * Math.PI * 31 * tk) + 11 * kick2 * Math.sin(2 * Math.PI * 29 * tw + 1.1),
    9 * kick * Math.cos(2 * Math.PI * 27 * tk + 0.6) + 9 * kick2 * Math.cos(2 * Math.PI * 25 * tw))

  const p = boxPose(t)
  const S = seamLight(t)
  const R = t < T_EXIT + 0.5 ? rollAt(t) : null
  const open0 = boxToScreen(boxPose(T_POP), OPEN_C[0], OPEN_C[1])

  // the prize on screen: it rises out of the box with the first flash, holds in place through the roll, grows to its
  // won size at the win, floats, then gathers and shrinks away
  const pileOn = !!R && t < T_GONE
  let ps = 0, px = PX, py = PY, prot = 0
  if (R && pileOn) {
    const tr = t - T_ROLL
    const it = R.item
    const rise = spring(tr, 220, 15)
    const m = spring(tr, 170, 26)
    px = lerp(open0[0], PX, m)
    py = lerp(open0[1] + 70, PY, m)
    let base = it.roll
    if (R.landed) base = lerp(WIN.roll, WIN.full, spring(t - T_LAND, 220, 15))
    const punch = 1 + (R.landed ? 0.06 : 0.07) * Math.exp(-R.since / (R.landed ? 0.08 : 0.045))
    ps = base * (0.12 + 0.88 * rise) * punch
    py += 8 * Math.sin((2 * Math.PI * (t - T_LAND - 0.45)) / 1.8) * smooth(T_LAND + 0.3, T_LAND + 0.9, t) * (1 - smooth(T_EXIT, T_EXIT + 0.1, t))
    if (t >= T_EXIT) {
      const gth = bump(clamp01((t - T_EXIT) / 0.16))
      const sh = inCubic(clamp01((t - (T_EXIT + 0.08)) / (T_GONE - T_EXIT - 0.08)))
      ps *= (1 + 0.06 * gth) * (1 - sh)
      prot = -7 * DEG * sh
      py -= 24 * sh
    }
  }
  const presence = R && pileOn && R.landed ? smooth(T_LAND, T_LAND + 0.25, t) * (1 - smooth(T_EXIT + 0.05, T_GONE, t)) : 0

  // warm light round the closed box as the seam lights up
  if (S > 0) {
    g.save(); g.globalCompositeOperation = 'lighter'
    const c = boxToScreen(p, BOX.center[0], BOX.center[1])
    glow(c[0], c[1] - 40, 430, '255,170,70', 0.32 * S)
    g.restore()
  }

  // the light behind the prize: the glow takes the rarity colour, the rays turn with the roll
  const lightA = smooth(T_POP, T_POP + 0.12, t) * (1 - smooth(T_EXIT + 0.05, T_EXIT + 0.4, t))
  if (lightA > 0) {
    const m = spring(t - T_POP, 170, 26)
    const cx = lerp(open0[0], PX, m), cy = lerp(open0[1], PY - 20, m)
    const col = rarityLight(t)
    const R2 = 760 * spring(t - T_POP, 90, 20)
    const slow = R && !R.landed ? clamp01((R.step - 8) / 24) : 0
    const thump = R && !R.landed ? 0.12 * slow * Math.exp(-R.since / 0.08) : 0
    const flare = R && R.landed ? Math.exp(-(t - T_LAND) / 0.5) : 0
    g.save(); g.globalCompositeOperation = 'lighter'
    glowC(cx, cy, 600 * (0.4 + 0.6 * R2 / 760) * (1 + 0.15 * flare), col, (0.5 + thump + 0.25 * flare) * lightA)
    glow(cx, cy, 300, '255,200,120', 0.16 * lightA)
    g.restore()
    const rayA = smooth(T_ROLL - 0.1, T_ROLL + 0.35, t) * lightA
    const len = R && R.landed ? lerp(640, 860, spring(t - T_LAND, 120, 18)) : 640
    rays(cx, cy, len, rayAngle(t, R), col, (0.13 + 0.2 * flare + thump * 0.5) * rayA)
  }

  const boxOpen = t >= T_POP && t < T_BACK
  if (!boxOpen) {
    let extra: Extra | null = null
    if (t >= T_BACK) {
      const k = spring(t - T_BACK, 260, 18)
      extra = { s: k, dy: -(BOX.anchor[1] - BOX.center[1]) * BS * (1 - k) }
      p.rot += -12 * DEG * (1 - k)
    }
    g.save(); boxTransform(g, p, extra); g.drawImage(A['box-full'], 0, 0); g.restore()
    if (S > 0) {
      g.save(); boxTransform(g, p); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'
      const passes: [w: number, rgb: string, a: number][] = [[34, '255,190,80', 0.16], [16, '255,214,120', 0.4], [6, '255,246,214', 0.95]]
      for (const [w, rgb, a] of passes) {
        g.strokeStyle = 'rgba(' + rgb + ',' + clamp01(a * S) + ')'
        g.lineWidth = w * (0.6 + 0.4 * S)
        g.beginPath(); BOX.seam.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
      }
      g.restore()
    }
  } else {
    // the open box: once the first prize is out it drops away behind it; for the prize's first moments a second copy
    // of the front wall sits over it, so it comes up out of the box
    const tb = Math.max(0, t - T_ROLL)
    const extra: Extra = { s: 1 - 0.35 * smooth(0, 0.4, tb), dy: 0.5 * 3200 * tb * tb }
    const baseA = 1 - smooth(0.12, 0.30, tb)
    const overA = 1 - smooth(T_ROLL + 0.04, T_ROLL + 0.12, t)
    if (baseA > 0) {
      g.save(); g.globalAlpha = baseA; boxTransform(g, p, extra); g.drawImage(A['box-back'], 0, 0)
      const beam = (smooth(T_POP, T_POP + 0.05, t) * (1 - 0.45 * smooth(T_POP + 0.1, T_POP + 0.4, t))) * (1 - smooth(T_ROLL + 0.15, T_ROLL + 0.45, t))
      if (beam > 0) {
        g.globalCompositeOperation = 'lighter'
        const o = BOX.opening
        g.beginPath(); o.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath()
        const gi = g.createLinearGradient(0, 280, 0, 200)
        gi.addColorStop(0, 'rgba(255,200,90,' + 0.9 * beam + ')'); gi.addColorStop(1, 'rgba(255,240,200,' + beam + ')')
        g.fillStyle = gi; g.fill()
        const top = -620
        g.beginPath(); g.moveTo(o[0][0], o[0][1]); g.lineTo(o[2][0], o[2][1]); g.lineTo(o[2][0] + 150, top); g.lineTo(o[0][0] - 150, top); g.closePath()
        const gb = g.createLinearGradient(0, 260, 0, top)
        gb.addColorStop(0, 'rgba(255,236,170,' + 0.85 * beam + ')')
        gb.addColorStop(0.45, 'rgba(255,200,90,' + 0.35 * beam + ')')
        gb.addColorStop(1, 'rgba(255,190,80,0)')
        g.fillStyle = gb; g.fill()
      }
      g.restore()
    }
    popBurst(t, open0, false)
    if (baseA > 0) { g.save(); g.globalAlpha = baseA; boxTransform(g, p, extra); g.drawImage(A['box-front'], 0, 0); g.restore() }
    if (R && pileOn) {
      winFlash(t)
      winBurst(t, px, py, false)
      drawPrize(R.item, px, py, ps, prot)
      winBurst(t, px, py, true)
    }
    popBurst(t, open0, true)
    if (overA > 0 && baseA > 0) { g.save(); g.globalAlpha = overA * baseA; boxTransform(g, p, extra); g.drawImage(A['box-front'], 0, 0); g.restore() }
    // the lid, launched from where it sat at the pop
    const tl = t - T_POP
    if (tl >= 0 && tl < 0.75) {
      const p0 = boxPose(T_POP)
      const c0 = boxToScreen(p0, BOX.lidC[0], BOX.lidC[1])
      const x = c0[0] + 240 * tl, y = c0[1] - 1900 * tl + 0.5 * 1500 * tl * tl
      const k = spring(tl, 260, 18)
      g.save()
      g.translate(x, y); g.rotate(p0.rot + 3.2 * tl); g.scale(BS * lerp(p0.sx, 1.15, k), BS * lerp(p0.sy, 1.15, k))
      g.translate(-BOX.lidC[0], -BOX.lidC[1])
      g.drawImage(A['box-lid'], 0, 0)
      g.restore()
    }
    if (R && pileOn && R.landed) shine(t, px, py, ps, prot)
  }

  // glints round the won prize
  if (presence > 0) {
    const [x0, y0, x1, y1] = WIN.ink
    const rnd = mulberry32(99)
    GLINT_AT.slice(0, Math.min(7, 3 + WIN.r * 1 + 1)).forEach(([fx, fy, s], i) => {
      const period = 1.1 + 0.7 * rnd(), phase = rnd() * period
      const u = ((((t - T_LAND - phase) % period) + period) % period) / period
      const pulse = Math.pow(bump(u), 2)
      const qx = px + (x0 + fx * (x1 - x0) - WIN.c[0]) * ps, qy = py + (y0 + fy * (y1 - y0) - WIN.c[1]) * ps
      glint(qx, qy, 40 * pulse * s * (ps / PS), 0.6 * t + i, presence * pulse)
    })
  }

  // over the win, only a soft white lift that clears in a tenth of a second
  if (tw > 0 && tw < 0.4 && t < T_EXIT) {
    g.save(); g.globalCompositeOperation = 'lighter'
    glow(PX, PY, 380, '255,244,220', 0.22 * Math.exp(-tw / 0.06) * clamp01(tw / 0.02))
    g.restore()
  }

  words(t, R)
  // the flash at the pop
  if (tk > 0 && tk < 0.6) {
    g.save(); g.globalCompositeOperation = 'lighter'
    const I = Math.exp(-tk / 0.16) * clamp01(tk / 0.02)
    glow(open0[0], open0[1] - 30, 380, '255,244,220', 0.95 * I)
    glow(open0[0], open0[1] - 30, 700, '255,190,90', 0.35 * I)
    g.restore()
  }
  // the glint the win shrinks into
  const tv = t - (T_GONE - 0.1)
  if (tv > 0 && tv < 0.34) glint(PX, PY - 24, 150 * bump(tv / 0.34) * (1 - 0.3 * tv), 2.2 * tv, 1)
}

/** What the claim flow film reads off this page (window.FILM.T_LAND sets its time map), as the original sets it. */
export interface RollFilmInfo {
  STARTS: number[]
  T_LAND: number
  DUR: number
}
const win = window as Window & { DURATION?: number; FILM?: RollFilmInfo }
win.DURATION = DUR
win.FILM = { STARTS, T_LAND, DUR }
startLive({ dur: DUR, posterT: POSTER_T, seek })
`;export{e as default};