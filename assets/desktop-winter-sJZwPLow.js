var e=`// The desktop reward sheet film's winter story cut, in TypeScript (the App films tab's "Reward sheet, desktop, winter
// story", public/screens/superbot-xmas-reward-sheet-desktop-winter.mp4).
//
// A port of films/reward-sheet-scroll/desktop-winter.html's script, line for line: the same constants, beats, springs,
// seeded randoms (mulberry32(1225), drawn in the same order) and draw order, so seek(t) paints the same frame as the
// rendered MP4 at every t. The markup and styles are ts/reward-sheet-scroll/desktop-winter.html's (the film page's own);
// startLive() plays it on a 20 s loop, the length of the film on the page, its poster the frame at 15.6 s.
//
// The desktop cut of the reward sheet film (desktop.html) with its PRIZES heading and prize grid taken out and, in their
// place, an animated winter scene on the owner's winter panorama: the superbot cats, sticker heads with no feet or hands,
// use superbot on their phones ("Use Superbot!"), take presents from the peeking present mound and carry them close
// ("Get Presents!"), and open them into big 3D credits coins that land round them on the snow ("Open Them!"), while a toy
// train with the mascots riding in it goes round the snowy scene. Under it the 5 x 2 grid of day cards and the invite row.

import { spring, PRESETS, mulberry32, type SpringParams } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

declare global {
  interface Window {
    /** The film's loop length in seconds, as the film page sets it. */
    DUR?: number
  }
}

/** An element with an inline style: an HTML element or an svg. */
type Styled = HTMLElement | SVGElement
type Point = [x: number, y: number]

// ---- the film's constants (mockup px, image 1's 1487 x 1058 frame) ---------------------------
const DUR = 20.0                        // one loop: every motion in the film is a whole number of periods of it
const SW = 1487, SH = 1058
// The two XMas Sale cards that stood under the wordmark (y 106-415) were taken out (the owner, 2026-12-15), and the PRIZES
// heading and the prize grid that took their place became the winter scene (y 106-464); the day cards take the height
// left down to 30 px over the invite row
// the days: a 5 x 2 grid under the winter scene
// each day's header is two lines over its card: "Day #n", then its row of n presents and n/N (as the phone film's day rows)
const GX = 284, GW = 1176, DG = 15, DW = (GW - 4 * DG) / 5, DH = 174
const HY = [488, 488 + 32 + DH + 30], PY = HY.map((y) => y + 20), DT = HY.map((y) => y + 32)   // the grid ends at y 930
const colX = (c: number): number => GX + c * (DW + DG)
const TIMER0 = 14 * 3600 + 21 * 60 + 57  // image 1's Day 2 timer, 14H 21M 57S
interface Tier {
  src: string
  w: number
  h: number
}
const TIERS: readonly Tier[] = [
  { src: 'assets/t1-classic.png', w: 177, h: 203 },
  { src: 'assets/t2-duo.png',     w: 201, h: 212 },
  { src: 'assets/t3-stacked.png', w: 186, h: 281 },
  { src: 'assets/t4-pile.png',    w: 346, h: 300 },
  { src: 'assets/t5-heap.png',    w: 302, h: 305 },
]
const GIFT_K = 100 / 203                 // Classic 100 px tall, about Day 1's closed gift box; bigger tiers capped to fit the card
const LOOP_N = 218, LOOP_FPS = LOOP_N * 4 / DUR, LOOP_PX = 112, LOOP_START = 40   // the closed box ~90 px tall; four times through per loop (43.6 fps, its own is 38.4)

const sheet = document.getElementById('sheet') as HTMLDivElement
const stage = document.getElementById('stage') as HTMLDivElement
function el(tag: string, cls: string | null, style: string | null, html?: string | null, parent?: HTMLElement): HTMLElement {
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


// ---- the winter scene: where the PRIZES heading and the prize grid were --------------------------------
// The owner (2026-12-15, their images): that whole area becomes an animated winter scene on their winter panorama (a log
// cabin, snowy hills and pines, a decorated tree with presents at the right), with the page's own art drawn in the vector
// stickers' look, a story read left to right under three of the page's purple ribbons. The superbot cats are their
// sticker heads alone, no feet and no hands: they hop in from the left and stand in front of the cabin on their phones,
// which pop up pictures of classy, cute Christmas pets ("Use Superbot!"); the peeking present mound in the middle
// tosses each of them a present, which they carry close ("Get Presents!"); they set it down, it wiggles, the lid pops
// off onto the snow and a few big 3D credits coins spring out tumbling and land flat on the snow round them in a
// little heap, as the credits pile art lies ("Open Them!"); the coins hop back into the box and off they hop behind
// the tree, each coming back in from the left: six cats, one every 20/6 s. A toy train (the Santa cat driving, the
// elf, reindeer, gift box and plain cats riding a wagon each, their heads big over its sides) goes round the scene,
// the cabin's windows glow, its bulbs and the tree's lights twinkle, its chimney smokes, and snow falls in three layers.
// Every motion is a whole number of periods of the film's 20 s, so the film loops seamlessly.
const SC_X = GX, SC_Y = 106, SC_W = GW, SC_H = 358
const TAU = Math.PI * 2
const wrap = (x: number, p: number): number => ((x % p) + p) % p
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const ease = (u: number): number => { const c = clamp01(u); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2 }
const easeOut = (u: number): number => 1 - Math.pow(1 - clamp01(u), 3)
const easeIn = (u: number): number => Math.pow(clamp01(u), 2)
const bump = (u: number, a: number, b: number): number => (u > a && u < b) ? Math.sin(Math.PI * (u - a) / (b - a)) : 0
const pop = (u: number, p?: SpringParams): number => { const q = p || PRESETS.playful; return u <= 0 ? 0 : spring(u, q.k, q.d) }
const f2 = (v: number): string => v.toFixed(2)
const TR = (x: number, y: number, r?: number, sx?: number | null, sy?: number | null): string => 'translate(' + f2(x) + 'px,' + f2(y) + 'px)' + (r ? ' rotate(' + f2(r) + 'deg)' : '') +
  (sx == null ? '' : ' scale(' + sx.toFixed(4) + ',' + (sy == null ? sx : sy).toFixed(4) + ')')
const PER = (n: number, ph?: number): number => Math.sin(TAU * n * clock20 + (ph || 0))     // n whole cycles per loop, read through clock20 (set in seek)
let clock20 = 0

const scene = el('div', null, 'left:' + SC_X + 'px;top:' + SC_Y + 'px;width:' + SC_W + 'px;height:' + SC_H + 'px'); scene.id = 'scene'
const svgNS = 'http://www.w3.org/2000/svg'
function mk(tag: string, cls?: string | null, style?: string | null, parent?: HTMLElement | null, html?: string | null): HTMLElement {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (style) e.style.cssText = style
  if (html != null) e.innerHTML = html
  ;(parent || scene).appendChild(e)
  return e
}
// an image whose anchor (ax, ay) sits on its parent's origin: translate() then places the anchor
function pic(src: string, w: number, h: number, ax: number, ay: number, parent?: HTMLElement | null, extra?: string): HTMLImageElement {
  const i = mk('img', null, 'width:' + f2(w) + 'px;height:' + f2(h) + 'px;margin-left:' + f2(-ax) + 'px;margin-top:' + f2(-ay) + 'px;transform-origin:' + f2(ax) + 'px ' + f2(ay) + 'px' + (extra ? ';' + extra : ''), parent) as HTMLImageElement
  i.src = src; i.alt = ''
  return i
}
// an svg whose user-space origin sits on its parent's origin
function vec(inner: string, x0: number, y0: number, w: number, h: number, parent?: HTMLElement | null, cls?: string | null, style?: string): SVGSVGElement {
  const g = document.createElementNS(svgNS, 'svg')
  g.setAttribute('width', String(w)); g.setAttribute('height', String(h)); g.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + w + ' ' + h)
  if (cls) g.setAttribute('class', cls)
  g.style.cssText = 'margin-left:' + x0 + 'px;margin-top:' + y0 + 'px;transform-origin:' + (-x0) + 'px ' + (-y0) + 'px' + (style ? ';' + style : '')
  g.innerHTML = inner
  ;(parent || scene).appendChild(g)
  return g
}
const full = (inner: string, z: number): SVGSVGElement => vec(inner, 0, 0, SC_W, SC_H, scene, null, 'z-index:' + z)
const rnd = mulberry32(1225)
const n1 = (v: number): string => v.toFixed(1)

// the tree's string lights in scene px (tools/build_winter.py, assets/winter/geom.json)
const TREE_LIGHTS: readonly Point[] = [[1087.5,146.4],[1105.4,154.9],[1061.4,155.8],[1106.6,156.2],[1103.4,156.7],[1061.9,158.8],[1104.8,158],[1116,158.7],[1118.5,159.9],[1063.7,161.3],[1117.5,161.4],[1075.8,166.1],[1106.3,166.7],[1103.4,166.9],[1078.1,166.7],[1076.9,167.6],[1090.2,167.8],[1075.1,169.5],[1062.8,177.2],[1062.6,180.1],[1112.7,180.3],[1061.6,182.2],[1111.9,182.5],[1057.8,185.4],[1059.1,186.8],[1129.7,192.1],[1100.2,192.3],[1049.3,193.7],[1052.2,195.4],[1048.9,196.8],[1118.1,198.6],[1061.4,199.1],[1116.3,199.7],[1063.2,199.9],[1106.2,202.7],[1089.5,201.9],[1118,202.3],[1076.1,203.2],[1079.6,203.4],[1091.7,204],[1107,204.5],[1075.1,205.3],[1089.2,206.2],[1092.5,206],[1051.2,214.3],[1089,219.5],[1087.4,222],[1083.8,226.5],[1142.2,227.4],[1037.2,227.9],[1143.7,229.1],[1140.4,229],[1039.4,229.7],[1128.5,235.2],[1052.7,236.6],[1055.1,237.3],[1061.4,239.1],[1129.2,238.8],[1063.9,239.8],[1068.7,240.5],[1098.8,239.8],[1086.9,241.6],[1104.3,241.6],[1105.8,241.7],[1100.4,242],[1071,243],[1093.6,242.5],[1105.2,243.2],[1089.3,244.3],[1088,246.7],[1044.4,251.5],[1132.7,252.5],[1043.3,254.3],[1131.3,255.3],[1039,257.1],[1086.8,257],[1128.1,258.2],[1119.8,262.1],[1121.2,263.5],[1059.6,263.5],[1128.1,281.8],[1038.6,281.4],[1040.6,281.6],[1055.7,282.2],[1045.4,284],[1053,284.3],[1122.4,285.2],[1036,286.4],[1130.1,287.3],[1048,288.3],[1057.6,288.2],[1074.7,288.6],[1090.9,288.6],[1137.9,290.3],[1118.8,291.8],[1043.4,292.9],[1061.9,291.8],[1084.3,296.3],[1089.5,296.5],[1045.1,300],[1116.8,304.3],[1077.4,305.5],[1095.2,299],[1040.4,300],[1122,299.6],[1073.7,313]]


// -- the background: the owner's winter panorama (assets/winter/bg.webp, cut by tools/build_winter.py), cover-fit and
//    sat on the scene's foot; its tree at the right is cut out again as a layer of its own (assets/winter/tree.png) so the
//    train and the cats can pass behind it. Everything else in it is brought to life by the layers drawn over it.
const GEOM = { bg: { w: 1176, h: 391.7, cropY: 33.7 }, tree: { x: 999.78, y: 64.46, w: 176.22, h: 272.54 } } as const
const bgImg = mk('img', null, 'z-index:0;width:' + SC_W + 'px;height:' + GEOM.bg.h + 'px') as HTMLImageElement
bgImg.src = 'assets/winter/bg.webp'; bgImg.alt = ''
bgImg.style.transform = TR(0, -GEOM.bg.cropY)
// stars twinkling in its plain night sky (clear of its trees, mountains and the tree's star)
interface Twinkle {
  ph: number
  m: number
}
let sky = ''
const stars: Twinkle[] = []
for (let i = 0; i < 40; i++) {
  const x = 8 + rnd() * (SC_W - 16), y = 4 + rnd() * 62
  if ((x < 150 && y > 18) || (x > 1040 && x < 1140 && y > 56) || (x > 255 && x < 455 && y > 60)) continue
  stars.push({ ph: rnd() * TAU, m: 2 + Math.floor(rnd() * 5) })
  sky += '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + (0.6 + rnd() * 0.8).toFixed(2) + '" fill="#f3eeff"/>'
}
const svgSky = full('<g>' + sky + '</g>', 1)
const starEls = svgSky.querySelectorAll<SVGCircleElement>('g circle')
// the cabin: its windows glow and flicker, the string of bulbs along its eaves twinkles, its chimney smokes
const CABIN_WIN: readonly Point[] = [[308.8, 176.3], [414, 176]]
const winGlows = CABIN_WIN.map(([x, y]) => { const g = mk('div', 'glow', 'z-index:1;width:46px;height:46px;margin:-23px 0 0 -23px;background:radial-gradient(closest-side,rgba(255,200,90,.7),rgba(255,200,90,0))'); g.style.transform = TR(x, y); return g })
const doorGlow = mk('div', 'glow', 'z-index:1;width:120px;height:26px;margin:-13px 0 0 -60px;background:radial-gradient(closest-side,rgba(255,190,90,.55),rgba(255,190,90,0))')
doorGlow.style.transform = TR(352, 220)
const BULBS: readonly [x: number, y: number, color: string][] = [[293.8, 146.3, '#5fe3ff'], [307, 142.5, '#ffe14d'], [320.5, 135.5, '#ff5ce1'], [331.3, 128.3, '#4dff8a'], [343.3, 127.5, '#ff5a5a'], [355, 136.3, '#5fe3ff'], [368, 143, '#ffe14d'],
  [409.3, 158.8, '#ff5ce1'], [425, 157.5, '#ff5a5a'], [439.3, 155.5, '#5fe3ff']]
interface Light {
  g: HTMLElement
  m: number
  ph: number
}
const bulbGlows: Light[] = BULBS.map(([x, y, c], j) => { const g = mk('div', 'glow', 'z-index:1;width:16px;height:16px;margin:-8px 0 0 -8px;background:radial-gradient(closest-side,' + c + ',rgba(255,255,255,0))'); g.style.transform = TR(x, y); return { g, m: 3 + (j * 7) % 5, ph: j * 1.37 } })
const CHIMNEY: Point = [402.5, 77]
const chimneyPuffs = Array.from({ length: 6 }, () => mk('i', 'puff', 'z-index:1'))
// the tree at the right, in front of the train and the cats; its lights twinkle and its star shines
const treeEl = mk('img', null, 'z-index:' + (10 + 326) + ';width:' + GEOM.tree.w + 'px;height:' + GEOM.tree.h + 'px') as HTMLImageElement
treeEl.src = 'assets/winter/tree.png'; treeEl.alt = ''
treeEl.style.transform = TR(GEOM.tree.x, GEOM.tree.y)
const TREE_STAR: Point = [1088.5, 101]
const starGlow = mk('div', 'glow', 'z-index:' + (11 + 326) + ';width:90px;height:90px;margin:-45px 0 0 -45px;background:radial-gradient(closest-side,rgba(255,226,110,.55),rgba(255,226,110,0))')
starGlow.style.transform = TR(TREE_STAR[0], TREE_STAR[1])
const treeLights: Point[] = []
for (const p of TREE_LIGHTS) { if (!treeLights.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 7)) treeLights.push(p) }
const tlEls: Light[] = treeLights.map(([x, y], j) => { const g = mk('div', 'glow', 'z-index:' + (11 + 326) + ';width:9px;height:9px;margin:-4.5px 0 0 -4.5px;background:radial-gradient(closest-side,rgba(255,246,190,1),rgba(255,230,140,0))'); g.style.transform = TR(x, y); return { g, m: 2 + (j * 5) % 6, ph: rnd() * TAU } })
/** A sparkle that flashes now and then: its image, where, how many times per loop, its phase. */
interface Glint {
  e: HTMLImageElement
  x: number
  y: number
  m: number
  ph: number
}
const treeGlints: Glint[] = ([[1066, 186, 0], [1110, 232, 1], [1060, 262, 2], [1124, 270, 0], [1090, 210, 1]] as const).map(([x, y, k], j) => ({ e: pic('assets/sale/sale-spark-' + k + '.png', 24, 24, 12, 12, scene, 'z-index:' + (12 + 326) + ';mix-blend-mode:screen'), x, y, m: 3 + j, ph: j * 0.19 }))

// -- the toy train's oval track round the scene, across the snowfield in front of the cabin (its ends lie past the
//    scene's sides)
const TRK = { cx: 600, cy: 252, rx: 840, ry: 20 } as const
const trkS = (y: number): number => 0.68 + 0.24 * (y - (TRK.cy - TRK.ry)) / (2 * TRK.ry)    // depth scale: 0.68 at the back, 0.92 at the front
/** A sample of the track: its angle round the oval, where it is on screen, its depth scale, the world length to it. */
interface TrackSample {
  ph: number
  x: number
  y: number
  s: number
  L: number
}
/** A place on the track: on screen, its depth scale, on the front run or not, the heading in degrees. */
interface TrackPoint {
  x: number
  y: number
  s: number
  front: boolean
  ang: number
}
const TN = 2400, trkTab: TrackSample[] = []
{
  let L = 0
  for (let j = 0; j <= TN; j++) {
    const ph = TAU * j / TN, x = TRK.cx - TRK.rx * Math.cos(ph), y = TRK.cy + TRK.ry * Math.sin(ph), s = trkS(y)
    if (j > 0) { const p = trkTab[j - 1]; L += Math.hypot(x - p.x, y - p.y) / ((s + p.s) / 2) }    // world length: screen length over depth scale
    trkTab.push({ ph, x, y, s, L })
  }
}
const TRK_L = trkTab[TN].L
function trkAt(d: number): TrackPoint {
  d = wrap(d, TRK_L)
  let lo = 0, hi = TN
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (trkTab[m].L <= d) lo = m; else hi = m }
  const a = trkTab[lo], b = trkTab[hi], u = (d - a.L) / ((b.L - a.L) || 1)
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u), front: Math.sin(lerp(a.ph, b.ph, u)) > 0, ang: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }
}
let gnd = ''
for (let d = 0; d < TRK_L; d += 13) {
  const p = trkAt(d)
  if (p.x < -10 || p.x > SC_W + 10) continue
  gnd += '<rect x="' + f2(p.x - 1.7 * p.s) + '" y="' + f2(p.y - 4.6 * p.s) + '" width="' + f2(3.4 * p.s) + '" height="' + f2(9.2 * p.s) + '" rx=".8" fill="#8a5a3a"/>'
}
for (const side of [-1, 1]) {
  let dp = '', pen = false
  for (let j = 0; j <= TN; j += 4) {
    const q = trkTab[j]
    if (q.x < -40 || q.x > SC_W + 40) { pen = false; continue }
    dp += (pen ? 'L' : 'M') + f2(q.x) + ' ' + f2(q.y + side * 2.7 * q.s) + ' '
    pen = true
  }
  gnd += '<path d="' + dp + '" fill="none" stroke="#5b4f8f" stroke-width="1.6"/><path d="' + dp + '" fill="none" stroke="#ffffff" stroke-width=".6" transform="translate(0 -.7)"/>'
}
full('<g opacity=".92">' + gnd + '</g>', 2)

// -- the toy train: the Santa cat driving, then a wagon each for the elf, reindeer, gift box and plain cats, their sticker
//    heads big and sitting up over the wagon sides (the owner, 2026-12-15: the mascots well in view, as the stickers), a caboose
const WHEEL = (id: number, r: number): string => '<g data-w="' + id + '"><circle r="' + r + '" fill="#1d1830"/><circle r="' + (r * 0.68) + '" fill="none" stroke="#3d3558" stroke-width="1.1"/><path d="M' + (-r * 0.75) + ' 0H' + (r * 0.75) + 'M0 ' + (-r * 0.75) + 'V' + (r * 0.75) + '" stroke="#ffc928" stroke-width="1.3"/><circle r="' + (r * 0.28) + '" fill="#ffc928"/></g>'
/** A wheel on a car: its centre and radius. */
type WheelDef = readonly [x: number, y: number, r: number]
type CarType = 'loco' | 'purple' | 'green' | 'red' | 'caboose'
/** A car: its length, its wheels, and either its own drawing (body) or a wagon tub's colours. */
interface CarDef {
  len: number
  wheels: readonly WheelDef[]
  body?: string
  color?: string
  rim?: string
  line?: string
}
const CAR_DEFS: Record<CarType, CarDef> = {
  loco: { len: 82, wheels: [[-25, -6, 6], [-1, -8, 8], [15, -8, 8], [31, -5, 5]],
    body: '<path fill-rule="evenodd" fill="#e0342c" d="M-36 -50h26v36h-26z M-31 -45h16v13h-16z"/><rect x="-40" y="-57" width="34" height="8" rx="3" fill="#7116cc"/><rect x="-40" y="-57" width="34" height="2.4" rx="1.2" fill="#b657ff"/>' +
      '<rect x="-12" y="-41" width="42" height="25" rx="11" fill="#e0342c"/><rect x="-10" y="-40" width="38" height="5" rx="2.5" fill="#ff7a64" fill-opacity=".55"/><rect x="-1" y="-41" width="4" height="25" fill="#ffc928"/><rect x="13" y="-41" width="4" height="25" fill="#ffc928"/>' +
      '<rect x="26" y="-40" width="11" height="23" rx="5" fill="#2b2340"/><circle cx="34" cy="-36" r="3.6" fill="#fff4c2"/><path d="M3 -41a6 6 0 0 1 12 0z" fill="#ffc928"/>' +
      '<rect x="19" y="-55" width="8" height="15" fill="#2b2340"/><rect x="17" y="-59" width="12" height="5" rx="1.5" fill="#2b2340"/><rect x="17" y="-59" width="12" height="1.8" fill="#ffc928"/>' +
      '<rect x="-38" y="-17" width="76" height="6" rx="2" fill="#2b2340"/><path d="M36 -17L45 -17L39 -5L32 -5Z" fill="#ffc928"/>' },
  purple: { len: 64, wheels: [[-17, -6, 6], [17, -6, 6]], color: '#8e2be8', rim: '#b657ff', line: '#6a17b8' },
  green: { len: 64, wheels: [[-17, -6, 6], [17, -6, 6]], color: '#1f9d55', rim: '#5ad88f', line: '#157a41' },
  red: { len: 64, wheels: [[-17, -6, 6], [17, -6, 6]], color: '#e0342c', rim: '#ff7a64', line: '#b0241e' },
  caboose: { len: 50, wheels: [[-12, -6, 6], [12, -6, 6]],
    body: '<rect x="-22" y="-44" width="44" height="31" rx="3" fill="#e0342c"/><rect x="-25" y="-50" width="50" height="8" rx="3" fill="#7116cc"/><rect x="-25" y="-50" width="50" height="2.4" rx="1.2" fill="#b657ff"/>' +
      '<rect x="-8" y="-58" width="16" height="9" rx="2" fill="#e0342c"/><rect x="-10" y="-61" width="20" height="4" rx="2" fill="#7116cc"/><rect x="-5" y="-56" width="10" height="5" rx="1" fill="#ffd77a"/>' +
      '<rect x="-15" y="-38" width="12" height="10" rx="2" fill="#ffd77a"/><rect x="3" y="-38" width="12" height="10" rx="2" fill="#ffd77a"/><rect x="-24" y="-15" width="48" height="5" rx="2" fill="#2b2340"/>' +
      '<circle cx="-23" cy="-30" r="2.6" fill="#ff4d4d"/>' },
}
const tub = (d: CarDef): string => '<rect x="-29" y="-31" width="58" height="19" rx="3" fill="' + d.color + '"/><rect x="-29" y="-31" width="58" height="4" rx="2" fill="' + d.rim + '"/>' +
  '<path d="M-19 -26v11M-6 -26v11M7 -26v11M20 -26v11" stroke="' + d.line + '" stroke-width="1.3"/><rect x="-27" y="-14" width="54" height="4.5" rx="1.5" fill="#2b2340"/>'
const RIDE_K = 0.42                                              // a rider's head: 0.42 of the 128 px sticker, about 54 px wide
/** A rider: its sticker, its x on the wagon, its scale. */
type Cargo = readonly [src: string, x: number, k: number]
const TRAIN: readonly (readonly [CarType, (readonly Cargo[])?])[] = [['loco'], ['purple', [['assets/winter/head-elf.png', 0, RIDE_K]]], ['green', [['assets/winter/head-reindeer.png', 0, RIDE_K]]],
  ['red', [['assets/winter/head-gift.png', 0, RIDE_K]]], ['purple', [['assets/winter/head-cat.png', 0, RIDE_K]]], ['caboose']]
/** A wheel as drawn: its group, centre and radius. */
interface WheelEl {
  g: SVGGElement
  x: number
  y: number
  r: number
}
interface Car {
  type: CarType
  len: number
  /** how far behind the front of the engine its middle runs */
  off: number
  root: HTMLElement
  riders: HTMLImageElement[]
  rx: number[]
  body: SVGSVGElement
  beam?: HTMLElement
  wheelEls: WheelEl[]
  rod: SVGPathElement | null
}
const cars: Car[] = []
{
  let off = 0
  for (const [type, cargo] of TRAIN) {
    const d = CAR_DEFS[type]
    const root = mk('div', 'car')
    const riders: HTMLImageElement[] = [], rx: number[] = []
    const cOff = off + d.len / 2
    off += d.len + 5
    let body: SVGSVGElement, beam: HTMLElement | undefined
    if (type === 'loco') {
      vec('<rect x="-31" y="-45" width="16" height="13" fill="#ffd77a"/><rect x="-31" y="-45" width="16" height="13" fill="#ff9d3b" fill-opacity=".25"/>', -42, -62, 86, 64, root)
      body = vec(d.body + d.wheels.map((w, k) => WHEEL(k, w[2])).join('') + '<path data-rod="1" stroke="#c9cfe0" stroke-width="1.6" stroke-linecap="round" d=""/>', -42, -62, 86, 64, root, 'stk')
      beam = mk('div', null, 'width:90px;height:34px;margin:-17px 0 0 0;transform-origin:0 17px;clip-path:polygon(0 42%,100% 0,100% 100%,0 58%);background:linear-gradient(90deg,rgba(255,240,190,.42),rgba(255,240,190,0))', root)
      beam.style.transform = 'translate(36px,-36px)'
      // the Santa cat leaning out of the cab, drawn over it
      riders.push(pic('assets/winter/head-santa.png', 40, 40, 20, 37.7, root)); rx.push(-22)
    } else if (type === 'caboose') {
      body = vec(d.body + d.wheels.map((w, k) => WHEEL(k, w[2])).join(''), -30, -64, 60, 66, root, 'stk')
    } else {
      for (const [src, x, k] of cargo ?? []) {
        // the pack stickers sit on a 128 canvas, foot at 120.75; the plain cat (cut from the app icon) is its face alone,
        // 87.5 px of 128 wide, so it is drawn at the same face width
        const plain = src.indexOf('head-cat') >= 0
        const w = plain ? 87.5 * k * 1.12 : 128 * k, h = plain ? w * 41.5 / 44 : w, ay = plain ? h : 120.75 / 128 * w
        riders.push(pic(src, w, h, w / 2, ay, root)); rx.push(x)
      }
      body = vec(tub(d) + d.wheels.map((w, k) => WHEEL(k, w[2])).join(''), -32, -50, 64, 52, root, 'stk')
    }
    const wheelEls = [...body.querySelectorAll<SVGGElement>('g[data-w]')].map((g, k) => ({ g, x: d.wheels[k][0], y: d.wheels[k][1], r: d.wheels[k][2] }))
    const rod = body.querySelector<SVGPathElement>('path[data-rod]')
    cars.push({ type, len: d.len, off: cOff, root, riders, rx, body, beam, wheelEls, rod })
  }
}
const TRAIN_D0 = trkTab[Math.round(1.22 / TAU * TN)].L          // at t = 0 the engine is on the front run, a quarter of the way across
const trainD = (t: number): number => TRAIN_D0 + TRK_L * t / DUR               // one lap per loop
const PUFF_DT = 0.2, PUFF_LIFE = 1.5
const puffs = Array.from({ length: Math.ceil(PUFF_LIFE / PUFF_DT) + 1 }, () => mk('i', 'puff'))



// -- snow behind the foreground
const SNOW_SPAN = SC_H + 30
/** A snowflake: where it starts, how many spans it falls per loop, its sway, its spin. */
interface Flake {
  e: HTMLElement
  x0: number
  y0: number
  k: number
  amp: number
  m: number
  ph: number
  spin: number
  rot0: number
}
const flakes: Flake[] = []
function addFlakes(n: number, z: number, sizeA: number, sizeB: number, alphaA: number, alphaB: number, k: number, ampA: number, ampB: number, png: number): void {
  for (let i = 0; i < n; i++) {
    let e: HTMLElement
    const pngOne = png && i < png
    if (pngOne) { const big = i < png / 2, sz = big ? 10 + rnd() * 4 : 7 + rnd() * 3; e = pic(big ? 'assets/flake-big.png' : 'assets/flake-small.png', sz, sz, sz / 2, sz / 2, scene, 'z-index:' + z + ';opacity:' + (0.75 + rnd() * 0.25).toFixed(2)) }
    else { const d = sizeA + rnd() * (sizeB - sizeA); e = mk('i', 'flk', 'z-index:' + z + ';width:' + f2(d) + 'px;height:' + f2(d) + 'px;margin:' + f2(-d / 2) + 'px 0 0 ' + f2(-d / 2) + 'px;opacity:' + (alphaA + rnd() * (alphaB - alphaA)).toFixed(2)) }
    flakes.push({ e, x0: rnd() * SC_W, y0: rnd() * SNOW_SPAN, k, amp: ampA + rnd() * (ampB - ampA), m: 2 + Math.floor(rnd() * 4), ph: rnd() * TAU, spin: pngOne ? 18 * (1 + Math.floor(rnd() * 3)) * (rnd() < 0.5 ? -1 : 1) : 0, rot0: rnd() * 60 })
  }
}
addFlakes(70, 3, 1.2, 2.2, 0.55, 0.9, 1, 2, 5, 0)
addFlakes(40, 7, 2, 3, 0.7, 0.95, 2, 4, 8, 0)

// -- the cocoa the phone cats hold (no hands: it floats beside them)
const MUG_SVG = '<path d="M-5 -5h10v8a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill="#e0342c"/><path d="M5 -3a3 3 0 0 1 0 6" fill="none" stroke="#e0342c" stroke-width="1.8"/><rect x="-5" y="-1.2" width="10" height="2" fill="#fff" fill-opacity=".9"/>' +
  '<ellipse cx="0" cy="-5" rx="5" ry="1.6" fill="#6b3b25"/><circle cx="-1.8" cy="-5.6" r="1.3" fill="#fff"/><circle cx="1.5" cy="-5.2" r="1.2" fill="#fff"/>'
const STEAM_SVG = '<path d="M0 0 C-2 -3 2 -6 0 -9 C-2 -12 2 -15 0 -18" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>'

// -- the present mound in the middle, and the two presents waiting at its foot
const PILE_X = 640, PILE_B = 304, PILE_W = 172
const pileEl = pic('assets/winter/pile.png', PILE_W, PILE_W, PILE_W / 2, PILE_W, scene, 'z-index:' + (10 + PILE_B))
pileEl.style.transform = TR(PILE_X, PILE_B)
const PILE_TOP: Point = [PILE_X + 6, PILE_B - PILE_W * 0.8]
const pileGlints: Glint[] = ([[-34, -112, 0, 3], [28, -88, 1, 4], [-6, -56, 2, 5], [48, -36, 0, 3], [-54, -30, 1, 4]] as const).map(([x, y, k, m], j) => ({ e: pic('assets/sale/sale-spark-' + k + '.png', 26, 26, 13, 13, scene, 'z-index:' + (11 + PILE_B) + ';mix-blend-mode:screen'), x: PILE_X + x, y: PILE_B + y, m, ph: j * 0.21 }))
const BOX_K = 0.36, BOX_W = 136 * BOX_K, BOX_H = 132 * BOX_K, BOX_AX = 0.4908 * BOX_W, BOX_AY = 0.8807 * BOX_H
const LID_AY = 0.2973 * BOX_H, LID_REST = -(0.8807 - 0.2973) * BOX_H
const boxImg = (src: string, parent?: HTMLElement | null, extra?: string): HTMLImageElement => pic(src, BOX_W, BOX_H, BOX_AX, BOX_AY, parent, extra)

// -- the cats: six sticker heads, one setting off every 20/6 s, each through the whole story: in from the left, a while
//    in front of the cabin on their phones, a present from the mound carried close, opened into a shower of credits,
//    and off behind the tree at the right. No feet, no hands: they hop.
const CH = 1.45                                                   // the cats' size against the scene
const WALK_V = 130, RAMP = 0.22, HOPLEN = 46
const XS = -50, XE = 1230, LANE_Y = 316
interface Spot {
  x: number
  y: number
}
const GROUP: readonly (Spot & { face: number })[] = [{ x: 288, y: 306, face: 1 }, { x: 410, y: 308, face: -1 }]
const PSLOT: readonly Spot[] = [{ x: 600, y: 309 }, { x: 680, y: 309 }]
const OSPOT: readonly { x: number }[] = [{ x: 800 }, { x: 900 }]
const STAY = 5.0, GRAB = 0.85, OPEN_D = 3.4, BOX_SIDE = 31
const CARRY: Point = [21, -15]                                           // a present carried close: against the cat's lower right
// where each coin comes to rest, round the box at the cat's right: [x, ground y (> 0 in front of the cat), how flat it
// lies (its face's height over its width), its turn in degrees]; one leans up against the box's front
const COIN_D = 30, COIN_TH = 5.2
const LID_SNOW: readonly [x: number, y: number, turn: number] = [108, -3, -14], LID_BACK = 2.95                  // where the popped lid lies on the snow [x, y, turn], and when it hops back on
const COIN_LAND: readonly (readonly [x: number, y: number, flat: number, turn: number])[] = [[-30, 11, 0.42, -4], [-6, 17, 0.45, 3], [17, 13, 0.4, -2], [45, 16, 0.44, 5], [72, 9, 0.42, -3], [63, -7, 0.4, 2], [36, 5, 0.8, -9]]
const slotEls = PSLOT.map((s) => boxImg('assets/winter/box-full.png', scene, 'z-index:' + (10 + s.y)))
/** A cat's sticker head: its art, size and anchor (the foot of its face). */
interface Head {
  src: string
  w: number
  h: number
  ax: number
  ay: number
  lid: number
}
type HeadName = 'elf' | 'reindeer' | 'santa' | 'cat'
const HEADS: Record<HeadName, Head> = {
  elf: { src: 'assets/winter/head-elf.png', w: 64, h: 64, ax: 32, ay: 60.4, lid: -40 },
  reindeer: { src: 'assets/winter/head-reindeer.png', w: 64, h: 64, ax: 32, ay: 60.4, lid: -40 },
  santa: { src: 'assets/winter/head-santa.png', w: 64, h: 64, ax: 32, ay: 60.4, lid: -42 },
  cat: { src: 'assets/winter/head-cat.png', w: 44, h: 41.5, ax: 22, ay: 41.5, lid: -33 },
}
const WALKERS: readonly { head: HeadName }[] = [
  { head: 'elf' },
  { head: 'reindeer' },
  { head: 'santa' },
  { head: 'cat' },
  { head: 'reindeer' },
  { head: 'santa' },
]
const N_W = WALKERS.length, W_OFF = DUR / N_W, W_PHASE = 0.35
function trap(tt: number, D: number): [covered: number, speed: number] {   // a walk with eased ends: [fraction covered, speed as a fraction of full]
  if (tt <= 0) return [0, 0]
  if (tt >= D) return [1, 0]
  const vm = 1 / (D - RAMP), a = vm / RAMP
  if (tt < RAMP) return [0.5 * a * tt * tt, tt / RAMP]
  if (tt > D - RAMP) { const r = D - tt; return [1 - 0.5 * a * r * r, r / RAMP] }
  return [0.5 * vm * RAMP + vm * (tt - RAMP), 1]
}
/** One leg of a cat's story: a walk from x0 to x1, or a hold at x0, from t0 to t1 (s after it sets off). */
interface Seg {
  walk: boolean
  t0: number
  t1: number
  x0: number
  x1: number
}
/** A credits coin: its element (edge under face), where it lands and how it lies, and its flight out of the box. */
interface Coin {
  el: HTMLElement
  edge: HTMLElement
  face: HTMLImageElement
  lx: number
  ly: number
  rk: number
  rr: number
  t0: number
  x0: number
  y0: number
  T: number
  h: number
  th0: number
  w: number
  r0: number
  rv: number
  cst: number
}
interface Walker {
  i: number
  k: number
  d: { head: HeadName }
  H: Head
  c: Spot & { face: number }
  p: Spot
  o: { x: number }
  segs: Seg[]
  end: number
  start: number
  ph: number
  root: HTMLElement
  shadowEl: HTMLElement
  head: HTMLImageElement
  lid: HTMLImageElement
  box: HTMLElement
  bFull: HTMLImageElement
  bBack: HTMLImageElement
  bFront: HTMLImageElement
  phone: HTMLElement
  screen: HTMLElement
  mug: SVGSVGElement
  steam: SVGSVGElement
  pops: HTMLElement[]
  coins: Coin[]
  sparks: HTMLImageElement[]
}
const walkers: Walker[] = WALKERS.map((d, i) => {
  const k = i % 2, c = GROUP[k], p = PSLOT[k], o = OSPOT[k], H = HEADS[d.head]
  const segs: Seg[] = []
  let tt = 0
  const walk = (x0: number, x1: number): void => { const D = Math.abs(x1 - x0) / WALK_V + RAMP; segs.push({ walk: true, t0: tt, t1: tt + D, x0, x1 }); tt += D }
  const hold = (D: number, x: number): void => { segs.push({ walk: false, t0: tt, t1: tt + D, x0: x, x1: x }); tt += D }
  walk(XS, c.x); hold(STAY, c.x); walk(c.x, p.x); hold(GRAB, p.x); walk(p.x, o.x); hold(OPEN_D, o.x); walk(o.x, XE)
  const end = tt, start = i * W_OFF + W_PHASE, ph = rnd() * TAU
  const root = mk('div', 'wk')
  const shadowEl = mk('i', 'wshadow', null, root)
  const head = pic(H.src, H.w, H.h, H.ax, H.ay, root)
  const lid = pic('assets/winter/box-lid.png', BOX_W, BOX_H, BOX_AX, LID_AY, root, 'z-index:1')
  const box = mk('div', 'boxg', null, root)
  const bFull = boxImg('assets/winter/box-full.png', box)
  const bBack = boxImg('assets/winter/box-back.png', box)
  const bFront = boxImg('assets/winter/box-front.png', box)
  const phone = mk('div', 'phone stk', null, root, '<i></i>'), screen = phone.firstChild as HTMLElement
  // a mug of hot cocoa, floating on the cat's other side as the phone does (no hands), steaming, sipped now and then
  const mug = vec(MUG_SVG, -8, -9, 16, 16, root, 'stk-s'), steam = vec(STEAM_SVG, -3, -20, 6, 22, root)
  const pops = [0, 1, 2].map((j) => { const e = mk('div', 'pop stk', null, root, '<img alt=""><b></b>'); (e.firstChild as HTMLImageElement).src = 'assets/winter/pop-' + String((i * 3 + j) % 12 + 1).padStart(2, '0') + '.jpg'; return e })
  // the credits: a few big 3D coins (the credits pile's own: the coin's face over a thick purple edge) that spring up out of
  // the box tumbling and come down to lie flat on the snow round the cat in a little heap, as the pile art shows them
  const coins = COIN_LAND.map(([lx, ly, rk, rr], j): Coin => {
    const el = mk('div', 'c3 stk-s', null, root, '<i></i><img alt="" src="assets/winter/p-coin.png">')
    return { el, edge: el.firstChild as HTMLElement, face: el.lastChild as HTMLImageElement, lx: lx + (rnd() - 0.5) * 8, ly: ly + (rnd() - 0.5) * 3, rk, rr,
      t0: 0.84 + 0.06 * j + rnd() * 0.03, x0: BOX_SIDE + (rnd() - 0.5) * 8, y0: -0.5 * BOX_H, T: 0.62 + rnd() * 0.16, h: 62 + rnd() * 34,
      th0: rnd() * TAU, w: (2.2 + rnd() * 1.4) * TAU * (rnd() < 0.5 ? -1 : 1), r0: (rnd() - 0.5) * 60, rv: (rnd() - 0.5) * 420, cst: 2.7 + 0.035 * j }
  })
  const sparks = [0, 1, 2].map((j) => pic('assets/sale/sale-spark-' + j + '.png', 26, 26, 13, 13, root))
  return { i, k, d, H, c, p, o, segs, end, start, ph, root, shadowEl, head, lid, box, bFull, bBack, bFront, phone, screen, mug, steam, pops, coins, sparks }
})
// the scene's moments, as absolute times in the loop: a picture on a phone, a present taken, a present opened
const evUse = walkers.map((W) => W.start + W.segs[1].t0 + 0.75)
const evGet = walkers.map((W) => W.start + W.segs[3].t0 + 0.1)
const evOpen = walkers.map((W) => W.start + W.segs[5].t0 + 0.8)

// -- near snow over everything
addFlakes(34, 700, 2.4, 3.6, 0.7, 0.95, 3, 6, 13, 18)

// -- the three ribbons, one over each part of the story, sized once the fonts are in (fitRibbons)
interface Ribbon {
  r: HTMLElement
  cx: number
  ev: number[]
  band: HTMLElement
  shine: HTMLElement
  icon: HTMLImageElement
  w: number
  bw: number
}
const RIBS: readonly (readonly [text: string, icon: string, cx: number, ev: number[]])[] = [['Use Superbot!', 'assets/winter/app-icon.png', 349, evUse], ['Get Presents!', 'assets/winter/box-full.png', PILE_X, evGet], ['Open Them!', 'assets/prizes/prizes-icon.png', 892, evOpen]]
const ribs: Ribbon[] = RIBS.map(([text, icon, cx, ev]) => {
  const r = mk('div', 'rib')
  r.innerHTML = '<svg height="44"></svg><div class="band"><i class="shine"></i><span></span></div><img class="ricon" alt="">'
  ;(r.querySelector('span') as HTMLSpanElement).textContent = text
  const ic = r.querySelector('.ricon') as HTMLImageElement; ic.src = icon
  if (icon.indexOf('box-full') >= 0) { ic.style.width = '50px'; ic.style.height = '48.5px'; ic.style.left = '-4px'; ic.style.top = '-3px' }
  return { r, cx, ev, band: r.querySelector('.band') as HTMLElement, shine: r.querySelector('.shine') as HTMLElement, icon: ic, w: 200, bw: 160 }
})
function fitRibbons(): void {
  for (const R of ribs) {
    R.band.style.padding = '0 15px 0 32px'
    R.bw = R.band.offsetWidth
    const W = 18 + R.bw + 20
    const svg = R.r.querySelector('svg') as SVGSVGElement
    svg.setAttribute('width', String(W)); svg.setAttribute('viewBox', '0 0 ' + W + ' 44')
    const e = 18 + R.bw
    svg.innerHTML = '<polygon points="' + [[e - 10, 13], [e + 18, 13], [e + 10, 26], [e + 18, 39], [e - 10, 39]].map((p) => p.join(',')).join(' ') + '" fill="#5C16A6"/><polygon points="' + [[e - 10, 33], [e, 33], [e, 39]].map((p) => p.join(',')).join(' ') + '" fill="#38096B"/>'
    R.w = W
    R.r.style.width = W + 'px'
    R.r.style.transform = TR(R.cx - W / 2, 9)
  }
}

// ---- drawing the scene at t -----------------------------------------------------------------------
// how far into the most recent of a list of loop times t is (s), never negative
const since = (t: number, list: readonly number[]): number => Math.min(...list.map((tau) => wrap(t - tau, DUR)))
function placeTrain(t: number): void {
  const dh = trainD(t)
  for (const c of cars) {
    const p = trkAt(dh - c.off), dir = p.front ? 1 : -1, rot = p.front ? p.ang : p.ang - 180
    const vis = p.x > -70 && p.x < SC_W + 70
    c.root.style.display = vis ? '' : 'none'
    if (!vis) continue
    c.root.style.zIndex = String(p.front ? 6 : 4)
    c.root.style.transform = TR(p.x, p.y, rot, p.s * dir, p.s)
    const dist = dh - c.off
    for (const w of c.wheelEls) w.g.setAttribute('transform', 'translate(' + w.x + ' ' + w.y + ') rotate(' + f2((dist / w.r) * 180 / Math.PI % 360) + ')')
    if (c.rod) {
      const a = dist / 8, cx = 4 * Math.cos(a), cy = 4 * Math.sin(a)
      c.rod.setAttribute('d', 'M' + f2(-1 + cx) + ' ' + f2(-8 + cy) + 'L' + f2(15 + cx) + ' ' + f2(-8 + cy))
    }
    // the riders bob with the rails and wave
    c.riders.forEach((h, j) => { const b = Math.abs(Math.sin(dist / 9 + c.off / 17)) * 2.2; h.style.transform = c.type === 'loco' ? TR(c.rx[j], -37 - b * 0.5, 3 * Math.sin(dist / 15)) : TR(c.rx[j], -21 - b, 4 * Math.sin(dist / 13 + c.off / 9)) })
  }
  // smoke: a puff every 0.2 s from where the chimney was then, rising, spreading and fading
  const k0 = Math.floor(t / PUFF_DT)
  puffs.forEach((pf, j) => {
    const te = (k0 - j) * PUFF_DT, age = t - te
    const p = trkAt(trainD(te) - cars[0].off), dir = p.front ? 1 : -1
    const x0 = p.x + dir * 23 * p.s, y0 = p.y - 60 * p.s
    const vis = age >= 0 && age < PUFF_LIFE && x0 > -40 && x0 < SC_W + 40
    pf.style.display = vis ? '' : 'none'
    if (!vis) return
    const r = p.s * (3.5 + 8 * easeOut(age / PUFF_LIFE))
    pf.style.zIndex = String(p.front ? 6 : 4)
    pf.style.width = pf.style.height = f2(2 * r) + 'px'
    pf.style.marginLeft = pf.style.marginTop = f2(-r) + 'px'
    pf.style.opacity = (0.85 * Math.pow(1 - age / PUFF_LIFE, 1.3)).toFixed(3)
    pf.style.transform = TR(x0 - dir * 10 * age * p.s + 6 * age, y0 - 24 * age * p.s - 6 * age * age)
  })
  const L = cars[0]
  if (L.beam) L.beam.style.opacity = (0.75 + 0.25 * PER(40)).toFixed(3)
}


/** Where a cat is in its story at t: the leg (si) and time into it, its place, its speed and facing, its hop's phase. */
interface Pose {
  si: number
  tt: number
  x: number
  y: number
  spd: number
  face: number
  hph: number
}
function poseOf(W: Walker, t: number): Pose | null {
  const u = wrap(t - W.start, DUR)
  if (u >= W.end) return null
  const S = W.segs
  let si = 0
  while (si < S.length - 1 && u >= S[si].t1) si++
  const sg = S[si], tt = u - sg.t0
  let x = sg.x0, spd = 0
  if (sg.walk) { const tr = trap(tt, sg.t1 - sg.t0); x = lerp(sg.x0, sg.x1, tr[0]); spd = tr[1] }
  let y = LANE_Y
  if (si === 0) y = lerp(LANE_Y, W.c.y, smooth(1 - (W.c.x - x) / 50))
  else if (si === 1) y = W.c.y
  else if (si === 2) y = lerp(W.c.y, LANE_Y, smooth((x - W.c.x) / 50))
  return { si, tt, x, y, spd, face: si === 1 ? W.c.face : 1, hph: (x - XS) / HOPLEN * Math.PI }
}
const L2 = (a: readonly number[], b: readonly number[], u: number): Point => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
const show = (e: Styled, on: boolean): void => { e.style.display = on ? '' : 'none' }
/** The cocoa mug's pose, relative to the cat. */
interface MugPose {
  x: number
  y: number
  r: number
  k: number
  sx: number
  steam: number
}
/** A picture card over the cat's head. */
interface PopPose {
  x: number
  y: number
  k: number
  r: number
  a: number
}
/** The present the cat has with it. */
interface BoxPose {
  x: number
  y: number
  r: number
  k: number
  sx?: number
  sy?: number
  open: boolean
  follow: boolean
}
function drawWalker(W: Walker, t: number): void {
  const P = poseOf(W, t)
  if (!P) { show(W.root, false); return }
  show(W.root, true)
  const sc = 1 + (P.y - LANE_Y) * 0.006
  W.root.style.zIndex = String(Math.round(10 + P.y))
  W.root.style.transform = TR(P.x, P.y, 0, sc * CH)
  const f = P.face, spd = P.spd, tt = P.tt
  // hopping along: one arc per HOPLEN of ground, squashed on each landing, a little stretched in the air
  const air = Math.abs(Math.sin(P.hph)), contact = Math.pow(1 - air, 8) * spd
  let lift = 9 * air * spd + (0.5 + 0.5 * Math.sin(TAU * 1.5 * t + W.ph)) * 1.2 * (1 - spd), extra = 0
  let sx = 1 + 0.08 * contact - 0.03 * air * spd, sy = 1 - 0.1 * contact + 0.05 * air * spd
  let tilt = 5 * Math.cos(P.hph) * spd
  let mug: MugPose | null = null, phone: Point | null = null, phoneK = 0, glowA = 0, box: BoxPose | null = null, lid: { t: number, o: number } | null = null, sparkO = -1, coinO = -1
  const pops: (PopPose | null)[] = [null, null, null]
  const loc = (x: number, y: number): Point => [(x - P.x) / (sc * CH), (y - P.y) / (sc * CH)]
  if (P.si === 1) {
    // in front of the cabin: phone out, three of superbot's pictures pop up off it, a hop of delight at each, a lean
    // toward the other cat, phone away
    const c = tt, ps = f
    phoneK = (c >= 0.3 && c < 4.75) ? pop(c - 0.3, PRESETS.snappy) * (1 - smooth((c - 4.45) / 0.25)) : 0
    tilt += ps * 6 * smooth((c - 0.3) / 0.3) * (1 - smooth((c - 4.4) / 0.3)) + f * 3 * Math.sin(TAU * 0.5 * t + W.ph)
    for (let j = 0; j < 3; j++) {
      const cj = 0.75 + 1.3 * j, p = c - cj
      glowA = Math.max(glowA, bump(p, -0.05, 0.45))
      extra += 5 * bump(p, 0.25, 0.55)
      if (p < 0 || p > 1.27) continue
      // one card at a time over the cat's own head (gone before the next comes up), so the two cats' cards never stack
      const rise = easeOut(p / 0.45)
      const pos = L2([ps * 17, -30], [ps * [3, -2, 5][j], [-86, -90, -88][j]], rise)
      pos[1] -= 5 * clamp01((p - 0.45) / 0.8)
      pops[j] = { x: pos[0], y: pos[1], k: pop(p) * (1 - easeIn((p - 1.02) / 0.22)), r: ps * [5, -4, 7][j] * (1 - 0.4 * rise) + 1.5 * Math.sin(TAU * 0.5 * t + j), a: 1 - clamp01((p - 1.07) / 0.2) }
    }
    if (phoneK > 0.01) phone = [ps * 17, -22]
    // the cocoa on the outer side: out with the phone, two sips between the pictures' hops, away with the phone
    const mugK = (c >= 0.2 && c < 4.8) ? pop(c - 0.2, PRESETS.snappy) * (1 - smooth((c - 4.5) / 0.25)) : 0
    if (mugK > 0.01) {
      const sip = bump(c, 1.35, 2.05) + bump(c, 2.7, 3.35)
      mug = { x: lerp(-ps * 22, -ps * 10, sip), y: lerp(-12, -25, sip), r: ps * 42 * sip, k: 1.35 * mugK, sx: -ps, steam: 1 - clamp01(sip * 3) }
    }
  } else if (P.si === 3) {
    // at the mound: a crouch, and the present at its foot hops up against the cat; a happy hop
    const g = tt, b = bump(g, 0, 0.3)
    sx *= 1 + 0.06 * b; sy *= 1 - 0.1 * b
    if (g >= 0.1) {
      const q = clamp01((g - 0.1) / 0.55), slot = loc(W.p.x, W.p.y), slotK = (1 + (W.p.y - LANE_Y) * 0.006) / sc
      const p = L2(slot, CARRY, easeOut(q)); p[1] -= 26 * Math.sin(Math.PI * q)
      box = { x: p[0], y: p[1], r: -18 * Math.sin(Math.PI * q), k: lerp(slotK, 0.9, q), open: false, follow: q >= 1 }
    }
    extra += 6 * bump(g, 0.66, 0.84)
  } else if (P.si === 4) {
    box = { x: CARRY[0], y: CARRY[1], r: tilt * 0.8, k: 0.9, open: false, follow: true }
  } else if (P.si === 5) {
    // the opening: down it goes, it wiggles, the lid pops off onto the snow, a few big 3D coins spring out and land round
    // the cat; then the coins hop back into the box, the lid hops back on and the closed box hops up close
    const o = tt
    let b: Point = [BOX_SIDE, 0], br = 0, bsx = 1, bsy = 1, bk = 1
    const follow = false
    if (o < 0.38) { const q = ease(o / 0.38); b = L2(CARRY, [BOX_SIDE, 0], q); b[1] -= 14 * Math.sin(Math.PI * q); bk = lerp(0.9, 1, q) }
    else if (o > 2.92) { const q = ease((o - 2.92) / 0.45); b = L2([BOX_SIDE, 0], CARRY, q); b[1] -= 16 * Math.sin(Math.PI * q); bk = lerp(1, 0.9, q) }
    if (o > 0.4 && o < 0.78) { const e = bump(o, 0.4, 0.78); br = 11 * Math.sin(TAU * 6 * (o - 0.4)) * e; const s = bump(o, 0.6, 0.78); bsx = 1 + 0.06 * s; bsy = 1 - 0.1 * s }
    // the lid pops off and lands on the snow beside the box (never on the cat's head, the owner's call); once the coins
    // are back in, it hops back on and the box goes off closed
    const open = o >= 0.78 && o < LID_BACK + 0.4
    box = { x: b[0], y: b[1], r: br, k: bk, sx: bsx, sy: bsy, open, follow }
    extra += 11 * bump(o, 0.95, 1.3) + 7 * bump(o, 1.38, 1.68)
    if (open) lid = { t: o - 0.78, o }
    sparkO = o; coinO = o
  } else if (P.si === 6) {
    box = { x: CARRY[0], y: CARRY[1], r: tilt * 0.8, k: 0.9, open: false, follow: true }
  }
  const hy = -lift - extra
  W.shadowEl.style.transform = TR(0, 0, 0, 1 - 0.35 * clamp01((lift + extra) / 14))
  W.head.style.transform = TR(0, hy, tilt, sx, sy)
  show(W.phone, !!phone)
  if (phone) {
    W.phone.style.transform = TR(phone[0], phone[1] + hy, -f * 12 + 3 * Math.sin(TAU * 0.5 * t), phoneK)
    W.screen.style.boxShadow = '0 0 ' + f2(3 + 10 * glowA) + 'px rgba(214,150,255,' + (0.35 + 0.6 * glowA).toFixed(3) + ')'
    W.screen.style.filter = 'brightness(' + (1 + 0.7 * glowA).toFixed(3) + ')'
  }
  show(W.mug, !!mug); show(W.steam, !!mug && mug.steam > 0.02)
  if (mug) {
    W.mug.style.transform = TR(mug.x, mug.y + hy, mug.r + 2 * Math.sin(TAU * 0.5 * t + W.ph), mug.sx * mug.k, mug.k)
    if (mug.steam > 0.02) { W.steam.style.transform = TR(mug.x + mug.sx * -1, mug.y + hy - 9, 0, mug.k, mug.k * (0.85 + 0.15 * PER(40, W.ph))); W.steam.style.opacity = (mug.steam * (0.55 + 0.25 * PER(30, W.ph))).toFixed(3) }
  }
  W.pops.forEach((e, j) => { const p = pops[j]; show(e, !!p && p.k > 0.05); if (p && p.k > 0.05) { e.style.transform = TR(p.x, p.y, p.r, p.k); e.style.opacity = p.a.toFixed(3) } })
  show(W.box, !!box)
  if (box) {
    W.box.style.transform = TR(box.x, box.y + (box.follow ? hy : 0), box.r, (box.sx || 1) * box.k, (box.sy || 1) * box.k)
    show(W.bFull, !box.open); show(W.bBack, box.open); show(W.bFront, box.open)
  }
  show(W.lid, !!lid)
  if (lid && box) {
    const q = clamp01(lid.t / 0.62), onBox = [box.x, box.y + LID_REST * box.k]
    let p: Point = [LID_SNOW[0], LID_SNOW[1]], r = LID_SNOW[2], s = 1
    if (q < 1) { p = L2([BOX_SIDE, LID_REST], LID_SNOW, ease(q)); p[1] -= 70 * Math.sin(Math.PI * q); r = lerp(0, -360 + LID_SNOW[2], easeOut(q)) }
    else if (lid.o < LID_BACK) { const e = lid.t - 0.62; p[1] -= 5 * Math.exp(-8 * e) * Math.abs(Math.sin(TAU * 1.8 * e)); r += 6 * Math.exp(-6 * e) * Math.sin(TAU * 2.4 * e) }
    else { const u = ease((lid.o - LID_BACK) / 0.4); p = L2(LID_SNOW, onBox, u); p[1] -= 36 * Math.sin(Math.PI * u); r = lerp(LID_SNOW[2], 360, u); s = lerp(1, box.k, u) }
    W.lid.style.transform = TR(p[0], p[1], r, s)
  }
  // the credits: up out of the box tumbling (the face foreshortened as it turns, the thick edge under it), down onto the
  // snow with a bounce and a settling wobble, lying there round the cat; then each hops back into the box
  const mouth = [box ? box.x : BOX_SIDE, (box ? box.y : 0) - 0.45 * BOX_H]
  for (const c of W.coins) {
    const tau = coinO - c.t0, cq = coinO >= 0 ? ease((coinO - c.cst) / 0.34) : 0
    const on = coinO >= 0 && tau >= 0 && cq < 1
    show(c.el, on)
    if (!on) continue
    let x: number, y: number, k: number, r: number, s = 1, a = 1, front = true
    if (tau < c.T) {
      const u = tau / c.T, w = smooth((u - 0.72) / 0.28)
      x = lerp(c.x0, c.lx, u); y = lerp(c.y0, c.ly, u) - 4 * c.h * u * (1 - u)
      k = lerp(Math.max(0.13, Math.abs(Math.cos(c.th0 + c.w * tau))), c.rk, w)
      r = lerp(c.r0 + c.rv * tau, c.rr, w)
      s = tau < 0.1 ? 0.45 + 5.5 * tau : 1
      front = c.ly >= 0 || u < 0.6
    } else {
      const tl = tau - c.T, damp = Math.exp(-6 * tl)
      x = c.lx; y = c.ly - 7 * Math.exp(-7 * tl) * Math.abs(Math.sin(TAU * 1.7 * tl))
      k = c.rk + 0.1 * damp * Math.sin(TAU * 3.2 * tl); r = c.rr + 7 * damp * Math.sin(TAU * 2.6 * tl)
      front = c.ly >= 0
    }
    if (cq > 0) {
      x = lerp(x, mouth[0], cq); y = lerp(y, mouth[1], cq) - 34 * Math.sin(Math.PI * cq)
      k = lerp(k, 0.55, cq); r = lerp(r, 0, cq); s = 1 - 0.55 * cq; a = 1 - clamp01((cq - 0.8) / 0.2); front = true
    }
    const D = COIN_D * s, fh = D * k, th = COIN_TH * s * Math.sqrt(Math.max(0, 1 - k * k))
    c.face.style.cssText = 'width:' + f2(D) + 'px;height:' + f2(fh) + 'px;margin:' + f2(-fh / 2) + 'px 0 0 ' + f2(-D / 2) + 'px'
    c.edge.style.cssText = 'width:' + f2(D) + 'px;height:' + f2(fh + th) + 'px;margin:' + f2(-fh / 2) + 'px 0 0 ' + f2(-D / 2) + 'px;border-radius:' + f2(D / 2) + 'px / ' + f2(fh / 2) + 'px'
    c.el.style.zIndex = String(front ? 1 + Math.round(Math.max(0, c.ly) + 10) : -1)
    c.el.style.transform = TR(x, y, r)
    c.el.style.opacity = a.toFixed(3)
  }
  // three sparkles over the box's open mouth
  W.sparks.forEach((e, j) => {
    const t0 = 0.8 + 0.2 * j, k = sparkO >= 0 ? bump(sparkO, t0, t0 + 0.45) : 0
    show(e, k > 0.01)
    if (k > 0.01) { e.style.transform = TR(BOX_SIDE + [-16, 18, 2][j], -0.6 * BOX_H - [8, 20, 34][j], 90 * (sparkO - t0), 0.3 + 0.9 * k); e.style.opacity = k.toFixed(3) }
  })
}

function drawScene(t: number): void {
  clock20 = t / DUR
  stars.forEach((s, i) => starEls[i].setAttribute('fill-opacity', (0.5 + 0.5 * PER(s.m, s.ph)).toFixed(3)))
  // the cabin and the tree
  winGlows.forEach((g, j) => { g.style.opacity = (0.75 + 0.12 * PER(37 + j * 11, j) + 0.08 * PER(83, j * 2)).toFixed(3) })
  doorGlow.style.opacity = (0.8 + 0.15 * PER(41)).toFixed(3)
  bulbGlows.forEach((b) => { b.g.style.opacity = (0.35 + 0.65 * (0.5 + 0.5 * PER(b.m * 2, b.ph))).toFixed(3) })
  chimneyPuffs.forEach((e, j) => {
    const a = wrap(t / 2.5 + j / 6, 1), r = 3 + 7 * a
    e.style.width = e.style.height = f2(2 * r) + 'px'; e.style.marginLeft = e.style.marginTop = f2(-r) + 'px'
    e.style.transform = TR(CHIMNEY[0] + a * 12 + 2 * Math.sin(TAU * a), CHIMNEY[1] - a * 34)
    e.style.opacity = (0.75 * (1 - a) * Math.min(1, a * 6)).toFixed(3)
  })
  starGlow.style.transform = TR(TREE_STAR[0], TREE_STAR[1], 0, 1 + 0.12 * PER(5))
  starGlow.style.opacity = (0.8 + 0.2 * PER(10)).toFixed(3)
  tlEls.forEach((l) => { l.g.style.opacity = (0.25 + 0.75 * (0.5 + 0.5 * PER(l.m, l.ph))).toFixed(3) })
  treeGlints.forEach((g) => { const u = wrap(clock20 * g.m + g.ph, 1), k = bump(u, 0, 0.06); show(g.e, k > 0.01); if (k > 0.01) g.e.style.transform = TR(g.x, g.y, 400 * u, 0.3 + 0.8 * k) })
  for (const s of flakes) {
    const yy = ((s.y0 + SNOW_SPAN * s.k * t / DUR) % SNOW_SPAN) - 15
    s.e.style.transform = TR(s.x0 + s.amp * PER(s.m, s.ph), yy, s.spin ? s.rot0 + s.spin * t : 0)
  }
  placeTrain(t)
  // the mound's presents: taken, then a new one tossed down from the top of the mound into the same place
  PSLOT.forEach((s, k) => {
    const dt = Math.min(...walkers.filter((W) => W.k === k).map((W) => wrap(t - (W.start + W.segs[3].t0), DUR)))
    const e = slotEls[k], ds = CH * (1 + (s.y - LANE_Y) * 0.006)
    if (dt >= 0.1 && dt < 1.2) { show(e, false); return }
    show(e, true)
    if (dt < 0.1) { e.style.transform = TR(s.x, s.y, 0, ds); e.style.opacity = '1'; return }
    const q = (dt - 1.2) / 0.62
    if (q < 1) {
      e.style.transform = TR(lerp(PILE_TOP[0], s.x, q), lerp(PILE_TOP[1], s.y, q * q) - 40 * Math.sin(Math.PI * q), (k ? 1 : -1) * 400 * (1 - q), ds * (0.7 + 0.3 * q))
      e.style.opacity = clamp01(q * 6).toFixed(3)
    } else {
      const d = dt - 1.82, b = 0.12 * Math.exp(-7 * d) * Math.cos(TAU * 2.2 * d)
      e.style.transform = TR(s.x, s.y, 0, ds * (1 + 0.6 * b), ds * (1 - b)); e.style.opacity = '1'
    }
  })
  pileGlints.forEach((g) => { const u = wrap(clock20 * g.m + g.ph, 1), k = bump(u, 0, 0.06); show(g.e, k > 0.01); if (k > 0.01) g.e.style.transform = TR(g.x, g.y, 400 * u, 0.3 + 0.8 * k) })
  for (const W of walkers) drawWalker(W, t)
  // the ribbons: the icon hops and a shine crosses the band each time its part of the story happens
  for (const R of ribs) {
    const dt = since(t, R.ev)
    const hp = bump(dt, 0, 0.36), wig = dt < 1.4 ? 8 * Math.exp(-5 * dt) * Math.sin(TAU * 3.8 * dt) : 0
    R.icon.style.transform = 'translateY(' + f2(-5 * hp) + 'px) rotate(' + f2(wig) + 'deg) scale(' + (1 + 0.06 * hp).toFixed(3) + ')'
    R.shine.style.transform = 'translateX(' + f2(dt < 0.75 ? -40 + (R.bw + 80) * smooth(dt / 0.75) : -60) + 'px) skewX(-20deg)'
  }
}

// ---- the days -------------------------------------------------------------------------------------
/** A countdown on a locked day: its text and the "nD " in front of it. */
interface Timer {
  el: HTMLSpanElement
  prefix: string
}
/** Day 1's gift box loop: the canvas it is drawn into and the frame it starts on. */
interface LoopCard {
  ctx: CanvasRenderingContext2D
  start: number
}
const timers: Timer[] = []      // [{el, prefix}]
const loopCards: LoopCard[] = []
// a present slot hugs its gift body (542 x 621) at 16 px tall, SLOT_GAP of its width apart; the row keeps that size while
// n slots fit beside the count and shrinks evenly past it (only Day 10's ten do), as the phone film's rule
const PH = 16, PRES_RATIO = 542 / 621, PW = PH * PRES_RATIO, SLOT_GAP = 0.45, SLOT_SPACE = DW - 30 - 8 - 8
const GLOW_W = 922 / 542, GLOW_H = 1001 / 621, GLOW_X = 190 / 542, GLOW_Y = 190 / 621
let dayOne: HTMLImageElement | null = null, xplabel: HTMLElement | null = null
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
  if (!locked) { dayOne = h.querySelector<HTMLImageElement>('img.pc'); xplabel = h.querySelector<HTMLElement>('.dcount') }
  // one reward a day (the owner, 2026-12-14: no more Plus tier, their image 1): the card's gift centred over a CLAIM
  // as wide as the card, BM in from its sides and bottom; the gift's bottom sits 7 px above it
  el('div', 'frame', 'left:' + x + 'px;top:' + top + 'px;width:' + DW + 'px;height:' + DH + 'px')
  const hc = x + DW / 2, BM = 11, gb = top + DH - BM - 32 - 7
  if (n === 1) {
    // the lid's highest point (the frames' top row) stays 5 px inside the card
    const cv = el('canvas', 'gift', 'left:' + (hc - LOOP_PX / 2) + 'px;top:' + (gb - 0.907 * LOOP_PX) + 'px;width:' + LOOP_PX + 'px;height:' + LOOP_PX + 'px') as HTMLCanvasElement
    cv.width = cv.height = 300
    loopCards.push({ ctx: cv.getContext('2d') as CanvasRenderingContext2D, start: LOOP_START })
  } else {
    const k = Math.min(GIFT_K, 104 / tier.h, 170 / tier.w), gw = tier.w * k, gh = tier.h * k
    const g = el('img', 'gift blur', 'left:' + (hc - gw / 2) + 'px;top:' + (gb - gh) + 'px;width:' + gw + 'px;height:' + gh + 'px') as HTMLImageElement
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

// ---- Invite a friend, get a mystery gift (one row along the bottom) --------------------------------
const invGift = el('img', null, null) as HTMLImageElement; invGift.id = 'invGift'; invGift.src = 'assets/t1-classic.png'; invGift.alt = ''
const invT = el('div', 'abs', 'left:356px;top:0;font:800 24.5px/1 InterV,sans-serif;letter-spacing:-.01em;color:#fff;white-space:nowrap', 'Invite a friend, get a mystery gift')
el('div', 'ivB', 'left:737px;top:973px;width:175px;font-size:21px', '<svg class="ic" viewBox="0 0 175 42" width="175" height="42" style="left:0;top:0"><rect x=".9" y=".9" width="173.2" height="40.2" rx="10" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 3.6"/></svg><span style="position:relative">SUPER-7K2Q</span>')
el('div', 'ivB fill', 'left:922px;top:973px;width:81px', 'COPY')
el('div', 'ivB line', 'left:1013px;top:973px;width:91px', 'SHARE')
el('div', 'ivB', 'left:1115px;top:973px;width:237px;justify-content:flex-start;padding-left:17px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.62);background:rgba(0,0,0,.25);font-weight:600;color:rgb(147,146,147)', "Enter a friend's code")
el('div', 'ivB fill', 'left:1362px;top:973px;width:97px', 'REDEEM')

// ---- layout(w, h): fit the 1487 x 1058 stage to the viewport (again whenever it changes size: the page plays in an iframe
//      tile on the assets page) -------------------------------------------------------------------
function layout(w: number, h: number): void {
  const k = Math.min(w / SW, h / SH)
  stage.style.transform = 'scale(' + k + ')'
  stage.style.left = (w - SW * k) / 2 + 'px'
  stage.style.top = (h - SH * k) / 2 + 'px'
}
const loopFrames: HTMLImageElement[] = []
for (let i = 1; i <= LOOP_N; i++) { const im = new Image(); im.src = 'assets/giftloop/f' + String(i).padStart(3, '0') + '.png'; loopFrames.push(im) }
const hatEl = document.getElementById('hat') as HTMLImageElement
const tbGift = document.getElementById('tbGift') as HTMLImageElement, tbBadge = document.getElementById('tbBadge') as HTMLDivElement


const ready = (async (): Promise<{ dayOne: HTMLImageElement, xplabel: HTMLElement }> => {
  layout(innerWidth, innerHeight)
  addEventListener('resize', () => layout(innerWidth, innerHeight))
  await Promise.all([...document.images, ...loopFrames].map((i) => i.decode()))
  await document.fonts.ready
  const day1 = dayOne as HTMLImageElement, label = xplabel as HTMLElement
  label.textContent = '1/1'
  label.style.minWidth = label.offsetWidth + 'px'
  // the invite line ends 20 px before the code box, its baseline on the row's
  { let fs = 24.5; if (invT.offsetWidth > 361) { fs = 24.5 * 361 / invT.offsetWidth; invT.style.fontSize = fs + 'px' } invT.style.top = (1003 - 0.727 * fs) + 'px' }
  fitRibbons()
  return { dayOne: day1, xplabel: label }
})()

window.DUR = DUR
async function seek(t: number): Promise<void> {
  const day = await ready
  t = wrap(t, DUR)
  drawScene(t)
  // Day 1's present is earned from the first frame (a loop has no moment to earn it in)
  day.dayOne.style.opacity = '1'
  day.dayOne.style.transform = 'scale(1)'
  // Day 1's gift loop, four times through per loop
  for (const lc of loopCards) {
    const f = ((lc.start + Math.floor(t * LOOP_FPS)) % LOOP_N + LOOP_N) % LOOP_N
    lc.ctx.clearRect(0, 0, 300, 300); lc.ctx.drawImage(loopFrames[f], 0, 0)
  }
  // the top bar's gift: every 2 s a little hop and a damped wiggle about its base, its badge popping with it
  {
    const u = wrap(t - 0.35, 2.0)
    const wig = 11 * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 4.2 * u)
    const hop = u < 0.32 ? Math.sin(Math.PI * u / 0.32) : 0
    tbGift.style.transform = 'translateY(' + (-3 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.06 * hop) + ')'
    const pp = u > 0.05 && u < 0.35 ? Math.sin(Math.PI * (u - 0.05) / 0.3) : 0
    tbBadge.style.transform = 'scale(' + (1 + 0.18 * pp) + ')'
  }
  // the invite row's mystery gift: a softer hop and wiggle every 2.5 s, out of step with the top bar's
  {
    const u = wrap(t - 1.15, 2.5)
    const wig = 7 * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 3.6 * u)
    const hop = u < 0.36 ? Math.sin(Math.PI * u / 0.36) : 0
    invGift.style.transform = 'translateY(' + (-5 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.04 * hop) + ')'
  }
  hatEl.style.transform = 'rotate(' + 5 * Math.sin(2 * Math.PI * 9 * t / DUR) + 'deg)'
  // every day's countdown ticks down one second per film second (and starts over with the loop)
  const txt = clock(TIMER0 - Math.floor(t))
  for (const tm of timers) tm.el.textContent = tm.prefix + txt
}

// The film's clock: the renderer drives seek on its virtual clock; otherwise it plays live on the 20 s loop (the poster,
// held under reduced motion, is the page's: the frame at 15.6 s).
startLive({ dur: DUR, posterT: 15.6, seek })
`;export{e as default};