var e=`// The desktop present collect film, in TypeScript (the App films tab's "Collecting a present, desktop").
//
// A port of films/present-collect-desktop/index.html's script, line for line: the same beats, springs and arcs, so
// seek(t) paints the same frame as the rendered MP4 at every t. The markup and styles are ts/present-collect-desktop/
// index.html's (the film page's own); startLive() plays it on a 3.9 s loop, the length of the film on the page.
//
// A glowing present pops onto the picture, the pointer clicks it, the presents chip (five grey presents, no count)
// drops into the top bar and the present is tossed up into its first slot, which lights up gold.

import { PRESETS, spring, type SpringParams } from '../runtime/motion.ts'
import { startLive } from '../runtime/player.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T
const stage = $('stage'), world = $('world'), chip = $('chip')
const sticker = $<HTMLImageElement>('sticker'), flyer = $<HTMLImageElement>('flyer'), tbGift = $<HTMLImageElement>('tbGift')
const ptr = document.getElementById('ptr') as unknown as SVGSVGElement
const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const u = (t: number, a: number, b: number): number => clamp((t - a) / (b - a))
const lerp = (a: number, b: number, x: number): number => a + (b - a) * x
const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3)
const sp = (t: number, p: SpringParams): number => (t <= 0 ? 0 : spring(t, p.k, p.d))
/** A decaying bump: 0 at tau = 0, up and back, gone by about 0.6 s (a hop, a squash). */
const bump = (tau: number, w = 14, damp = 6): number => (tau <= 0 ? 0 : Math.exp(-damp * tau) * Math.sin(w * tau))

type Point = [x: number, y: number]

/** present-glow.png is the gift (542 x 621) at 190, 190 inside 190 px of golden glow (922 x 1001). */
const G = { w: 542, h: 621, ox: 190, oy: 190, gw: 922, gh: 1001 } as const
/** Places a glow image so its gift is centred on (cx, cy), the gift drawn gh px tall. */
function placeGlow(img: HTMLElement, cx: number, cy: number, gh: number, extra = ''): void {
  const k = gh / G.h
  img.style.width = (G.gw * k).toFixed(3) + 'px'
  img.style.height = (G.gh * k).toFixed(3) + 'px'
  const gx = cx - (G.w * k) / 2 - G.ox * k, gy = cy - (G.h * k) / 2 - G.oy * k
  img.style.transformOrigin = ((G.ox + G.w / 2) * k).toFixed(3) + 'px ' + ((G.oy + G.h / 2) * k).toFixed(3) + 'px'
  img.style.transform = 'translate(' + gx.toFixed(3) + 'px,' + gy.toFixed(3) + 'px)' + extra
}

// ---- the chip: five slots, the first earned at the landing (no count: the owner took the 0/5 / 1/5 out)
const SLOT_X = [23, 57, 91, 125, 159] as const // slot centres inside the chip
const SLOT_GH = 19.5 // a still-needed present's height
const EARN_GH = 21.5 // the earned one's (a little bigger, as on the phone)
const slots = SLOT_X.map((x) => {
  const s = document.createElement('div')
  s.className = 'slot'
  s.style.left = x - 17 + 'px'
  const grey = document.createElement('img')
  grey.src = 'assets/present-grey.png'
  grey.alt = ''
  const gh = SLOT_GH, gw = (gh * G.w) / G.h
  Object.assign(grey.style, { width: gw + 'px', height: gh + 'px', left: 17 - gw / 2 + 'px', top: 17 - gh / 2 + 'px' })
  s.appendChild(grey)
  chip.appendChild(s)
  return { s, grey }
})
const earned = document.createElement('img')
earned.src = 'assets/present-glow.png'
earned.alt = ''
Object.assign(earned.style, { position: 'absolute', left: '0', top: '0', display: 'block', maxWidth: 'none' })
// the bloom: the present's own warm gold (#FFB42A, the glow's colour), a soft round light behind the slot
const bloom = document.createElement('div')
Object.assign(bloom.style, {
  position: 'absolute', left: '0', top: '0', width: '100px', height: '100px', marginLeft: '-50px', marginTop: '-50px',
  borderRadius: '50%', display: 'none', pointerEvents: 'none',
  background: 'radial-gradient(closest-side, rgba(255,180,42,0.75), rgba(255,180,42,0.32) 48%, rgba(255,180,42,0) 100%)',
})
chip.appendChild(bloom)
chip.appendChild(earned)

// ---- where things are (stage px)
const CARD = { x: 428, y: 114, w: 448 } as const
const ST = { cx: CARD.x + 0.807 * CARD.w, cy: CARD.y + 0.152 * CARD.w, gh: 56 } as const // the present on the picture, as on the phone
const CHIP = { x: 901, y: 7 } as const
const DEST = { cx: CHIP.x + SLOT_X[0], cy: CHIP.y + 17 } as const

// ---- the beats (s)
const T_POP = 0.12 // the present pops onto the picture
const T_PIN = 0.45 // the pointer comes in
const T_ARR = 1.1 // ...and rests on the present
const T_CLICK = 1.35 // the click collects it...
const T_CHIP = 1.39 // ...and the presents chip drops into the top bar (it is not there before), all five grey
const T_FLY = 1.47, FLY = 0.95 // the toss up into the chip's first slot
const T_LAND = T_FLY + FLY // 2.42: the first slot fills with the glowing present
const T_PLEAVE = 1.6 // the pointer drifts off
const T_HOP2 = 3.25 // the top bar's gift hops again (it hops every 2 s in the app's desktop film)
/** The film's length: the MP4 on the page is this long and loops. */
const DUR = 3.9

/** The camera: the whole window the whole time (the owner's call: the film opens on the same view it ends on). */
function camera(_t: number): { z: number; cx: number; cy: number } {
  return { z: 1, cx: 720, cy: 450 }
}

const P_IN: Point = [1000, 470]
const P_REST: Point = [ST.cx + 4, ST.cy + 6]
const P_OUT: Point = [ST.cx + 150, ST.cy + 210]
/** A glide between two points on a soft arc (the desktop film's pointer). */
function glide(a: Point, b: Point, x: number, bow: number): Point {
  const e = easeInOutCubic(clamp(x))
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1
  const cx = mx - (dy / L) * bow, cy = my + (dx / L) * bow
  const q = 1 - e
  return [q * q * a[0] + 2 * q * e * cx + e * e * b[0], q * q * a[1] + 2 * q * e * cy + e * e * b[1]]
}
function pointerAt(t: number): Point {
  if (t < T_PLEAVE) return glide(P_IN, P_REST, u(t, T_PIN, T_ARR), 40)
  return glide(P_REST, P_OUT, u(t, T_PLEAVE, T_PLEAVE + 0.6), -30)
}

/** The toss: a quadratic arc from the picture up over the top bar's edge and down into the slot (it rises off the
 *  picture, crests just under the window's top edge and drops into the slot). */
const ARC: readonly [Point, Point, Point] = [[ST.cx, ST.cy], [850, 4], [DEST.cx, DEST.cy]]
function arcAt(x: number): Point {
  const q = 1 - x
  return [q * q * ARC[0][0] + 2 * q * x * ARC[1][0] + x * x * ARC[2][0], q * q * ARC[0][1] + 2 * q * x * ARC[1][1] + x * x * ARC[2][1]]
}

/** The stage fitted to the window (the iframe on the assets page, or the renderer's viewport). */
function layout(): void {
  const k = Math.min(innerWidth / 1440, innerHeight / 900)
  stage.style.transform = 'scale(' + k + ')'
}
layout()
addEventListener('resize', layout)

async function init(): Promise<void> {
  await document.fonts.load('400 15px InterV')
  await document.fonts.load('700 15px InterV')
  await document.fonts.load('600 15px InterV')
  await document.fonts.ready
  await Promise.all([...document.images].map((im) => im.decode().catch(() => {})))
  const live = new Image()
  live.src = 'assets/live-2x.png'
  await live.decode().catch(() => {})
}

function paint(t: number): void {
  const cam = camera(t)
  world.style.transform = 'translate(' + (720 - cam.z * cam.cx).toFixed(3) + 'px,' + (450 - cam.z * cam.cy).toFixed(3) + 'px) scale(' + cam.z.toFixed(5) + ')'

  // -- the present on the picture: pops in (the playful spring; its glow, an opacity, never overshoots), bobs, is
  //    hovered, pressed, then leaves as the flyer
  const pop = sp(t - T_POP, PRESETS.playful)
  const idle = clamp((t - T_POP - 0.25) / 0.5)
  const bob = idle * 2.2 * Math.sin((2 * Math.PI * (t - T_POP)) / 1.7)
  const sway = idle * 4 * Math.sin((2 * Math.PI * (t - T_POP)) / 2.3)
  const hov = sp(t - (T_ARR - 0.12), PRESETS.snappy) - sp(t - T_FLY, PRESETS.snappy)
  const press = bump(t - T_CLICK, 18, 9) // squash on the click
  if (t < T_POP || t >= T_FLY) sticker.style.display = 'none'
  else {
    sticker.style.display = 'block'
    const s = pop * (1 + 0.08 * hov) * (1 - 0.1 * press)
    const rot = (1 - pop) * -22 + sway
    placeGlow(sticker, ST.cx, ST.cy + bob, ST.gh, ' rotate(' + rot.toFixed(3) + 'deg) scale(' + s.toFixed(4) + ')')
    sticker.style.opacity = clamp((t - T_POP) / 0.12).toFixed(3)
  }

  // -- the toss
  if (t >= T_FLY && t < T_LAND) {
    flyer.style.display = 'block'
    const x = (t - T_FLY) / FLY
    const e = x * x * (2.2 - 1.2 * x) // 0 speed at the lift, still moving at the slot
    const [fx, fy] = arcAt(e)
    const gh = lerp(ST.gh * 1.08, EARN_GH, easeInOutCubic(x)) * (1 + 0.14 * Math.sin(Math.PI * e))
    const rot = -16 * Math.sin(Math.PI * e)
    placeGlow(flyer, fx, fy, gh, ' rotate(' + rot.toFixed(3) + 'deg)')
    flyer.style.opacity = '1'
  } else flyer.style.display = 'none'

  // -- the slot fills
  const landed = t >= T_LAND
  slots[0].grey.style.display = landed ? 'none' : 'block'
  if (landed) {
    const tau = t - T_LAND
    earned.style.display = 'block'
    const s = 1 + 0.5 * bump(tau, 15, 6.5)
    placeGlow(earned, SLOT_X[0], 17, EARN_GH, ' scale(' + (s * (1 + 0.035 * Math.sin((2 * Math.PI * Math.max(0, tau - 0.5)) / 1.1))).toFixed(4) + ')')
    earned.style.opacity = '1'
    // the present's own glow blooms out of the slot once and fades (an opacity: no overshoot)
    const b = clamp(tau / 0.55)
    bloom.style.display = b < 1 ? 'block' : 'none'
    const bs = 0.45 + 0.75 * easeOutCubic(b)
    bloom.style.transform = 'translate(' + SLOT_X[0] + 'px,17px) scale(' + bs.toFixed(4) + ')'
    bloom.style.opacity = (0.85 * (1 - b) * (1 - b)).toFixed(3)
  } else {
    earned.style.display = 'none'
    bloom.style.display = 'none'
  }

  // -- the chip lifts a shade for a moment as the present lands
  const fl = landed ? Math.exp(-4.5 * (t - T_LAND)) : 0
  const ch = Math.round(lerp(0x16, 0x2a, fl)), cb = Math.round(lerp(0x18, 0x2c, fl))
  chip.style.background = 'rgb(' + ch + ',' + ch + ',' + cb + ')'
  // -- the chip is not in the top bar until the present is collected: on the click it drops in, all five grey, in time
  //    to catch the present (the phone drop-down's own spring, k 110 d 15: down from under the window's top edge, a
  //    hair past its seat, settled)
  const ca = t <= T_CHIP ? 0 : spring(t - T_CHIP, 110, 15)
  chip.style.visibility = t < T_CHIP ? 'hidden' : 'visible'
  chip.style.opacity = easeOutCubic(clamp((t - T_CHIP) / 0.2)).toFixed(3)
  chip.style.transform = 'translateY(' + (-18 * (1 - ca)).toFixed(3) + 'px) scale(' + ((0.9 + 0.1 * Math.min(1, ca)) * (1 + 0.035 * bump(t - T_LAND, 13, 7))).toFixed(4) + ')'

  // -- the top bar's gift hops once as the slot fills
  const hop = Math.max(0, bump(t - T_LAND - 0.1, 12, 5)) + Math.max(0, bump(t - T_HOP2, 12, 5))
  const wig = 7 * (bump(t - T_LAND - 0.14, 20, 5) + bump(t - T_HOP2 - 0.04, 20, 5))
  tbGift.style.transform = 'translateY(' + (-5 * hop).toFixed(3) + 'px) rotate(' + wig.toFixed(3) + 'deg) scale(' + (1 + 0.06 * hop).toFixed(4) + ')'

  // -- the pointer
  const pIn = clamp((t - T_PIN) / 0.25), pOut = 1 - clamp((t - T_PLEAVE - 0.25) / 0.35)
  const a = Math.min(pIn, pOut)
  const [px, py] = pointerAt(t)
  const pp = bump(t - T_CLICK, 16, 10)
  ptr.style.opacity = a.toFixed(3)
  ptr.style.transform = 'translate(' + (px - 2).toFixed(3) + 'px,' + (py - 2).toFixed(3) + 'px) scale(' + (1 - 0.16 * Math.max(0, pp)).toFixed(4) + ')'
}

const ready = init()

startLive({
  dur: DUR,
  posterT: 0.8,
  seek: async (t: number) => {
    await ready
    paint(Math.max(0, Math.min(DUR, t)))
  },
})
`;export{e as default};