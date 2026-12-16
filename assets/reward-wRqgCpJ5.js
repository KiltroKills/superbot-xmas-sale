var e=`// The reward screen's own layers, in the phone film's px inside #ph (layout.ts places #ph on the stage at 0.8): "Tap to
// open!", CLAIM under the win, the BONUS GIFT! ribbon, GIFT and "Tap to Continue!". Ported from the phone claim flow
// (src/ts-films/claim-flow/index.ts) line for line: the same art, words, springs and timings.

import { spring } from '../../runtime/motion.ts'
import { BTN_Y, CONT_Y, type Point } from './layout.ts'
import { press, smooth, T_CLAIM2, T_CLAIM_BTN, T_CONT, T_GIFT, T_GIFT_BTN, T_RIB, T_TAPBOX, T_TAPTXT, T_TC } from './timeline.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T

// The app's white button (the reward sheet's CLAIM, claim-button.png) and the same button relabelled GIFT with the gift
// glyph, as the claim-and-gift film (../gift-open-reward/pair.html) draws it.
const GIFT_GLYPH = new Path2D('m190.5 68.8l34.8 59.2H152c-22.1 0-40-17.9-40-40s17.9-40 40-40h2.2c14.9 0 28.8 7.9 36.3 20.8M64 88c0 14.4 3.5 28 9.6 40H32c-17.7 0-32 14.3-32 32v64c0 17.7 14.3 32 32 32h448c17.7 0 32-14.3 32-32v-64c0-17.7-14.3-32-32-32h-41.6c6.1-12 9.6-25.6 9.6-40c0-48.6-39.4-88-88-88h-2.2c-31.9 0-61.5 16.9-77.7 44.4L256 85.5l-24.1-41C215.7 16.9 186.1 0 154.2 0H152c-48.6 0-88 39.4-88 88m336 0c0 22.1-17.9 40-40 40h-73.3l34.8-59.2c7.6-12.9 21.4-20.8 36.3-20.8h2.2c22.1 0 40 17.9 40 40M32 288v176c0 26.5 21.5 48 48 48h144V288zm256 224h144c26.5 0 48-21.5 48-48V288H288z')
/** The button art with a label (and the gift glyph before it), drawn at 2x; no label: the art as it is. */
function labelButton(im: HTMLImageElement, label: string | null, glyph: boolean, face = 'InterF', weight = 800): HTMLCanvasElement {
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
  if (glyph) {
    o.save(); o.translate(x, base - cap / 2 - gs / 2); o.scale(gs / 512, gs / 512); o.fill(GIFT_GLYPH); o.restore()
    x += gs + gap
  }
  o.fillText(label, x, base)
  return c
}
export const loadImg = (src: string): Promise<HTMLImageElement> => new Promise((ok, bad) => {
  const i = new Image()
  i.onload = () => i.decode().then(() => ok(i), () => ok(i))
  i.onerror = () => bad(new Error('cannot load ' + src))
  i.src = src
})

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

/** CLAIM, then CLAIMED once clicked: the win's two canvases. */
let claimFaces: [claim: HTMLCanvasElement, claimed: HTMLCanvasElement] | null = null

/** Draws the buttons (CLAIM as the sheet's own art; CLAIMED in the sheet's Helvetica Neue bold; GIFT with its glyph)
 *  and fits the ribbon; once the fonts are in. */
export async function buildReward(): Promise<void> {
  const btn = await loadImg('../gift-open-reward/assets/claim-button.png')
  const cb0 = labelButton(btn, null, false), cb1 = labelButton(btn, 'CLAIMED', false, "'Helvetica Neue', Helvetica, Arial, sans-serif", 700)
  cb1.style.display = 'none'
  $('claimBtn').append(cb0, cb1)
  claimFaces = [cb0, cb1]
  $('giftBtn').appendChild(labelButton(btn, 'GIFT', true))
  fitRibbon()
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
  const y = BTN_Y + 14 * (1 - spring(tt, 170, 26))   // no size tweens on the buttons (the owner, 2026-12-14): it fades and rises in, presses as a tint
  b.style.opacity = String(a)
  b.style.transform = 'translate(' + (540 - 280) + 'px,' + (y - 59) + 'px)'
  b.style.transformOrigin = '280px 59px'
  b.style.filter = p > 0.001 ? 'brightness(' + (1 - 0.14 * p).toFixed(3) + ')' : 'none'
  gl.style.opacity = (0.5 * a * (0.7 + 0.3 * (1 - pulse))).toFixed(3)
  gl.style.transform = 'translate(540px,' + y + 'px)'
}

/** Paints the reward screen's own layers at t; on is whether the reward screen shows at all (its black's opacity > 0). */
export function paintReward(t: number, on: boolean): void {
  // "Tap to open!" under the box, pulsing like the films' "Tap to Continue!", gone on the click
  {
    const tt = t - T_TAPTXT
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const a = tt > 0 ? smooth(0, 0.3, tt) * (0.7 + 0.3 * pulse) * (1 - smooth(T_TAPBOX - 0.04, T_TAPBOX + 0.1, t)) : 0
    $('tapTxt').style.opacity = String(a)
    $('tapTxt').style.transform = 'translateY(' + (420 + 975 - 41 + 14 * (1 - spring(Math.max(0, tt), 170, 26))) + 'px)'
  }
  // CLAIM under the win: rises in on a soft glow and breathes, is clicked, reads CLAIMED and goes with the pile
  {
    const faces = claimFaces as [HTMLCanvasElement, HTMLCanvasElement]
    const done = t >= T_CLAIM2() + 0.06
    faces[0].style.display = done ? 'none' : 'block'; faces[1].style.display = done ? 'block' : 'none'
  }
  button(t, 'claimBtn', 'claimGlow', T_CLAIM_BTN(), T_CLAIM2(), T_CLAIM2() + 0.1, T_CLAIM2() + 0.36)
  // BONUS GIFT!: the ribbon slams in (the sheet's PRIZES heading at 2.2x), its cat hops, a shine crosses it
  {
    const tr = t - T_RIB()
    const ribOn = tr > 0 && on
    const rib = $('rib')
    rib.style.opacity = String(ribOn ? smooth(0, 0.08, tr) : 0)
    if (ribOn) {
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
  // GIFT under the bonus, and "Tap to Continue!" under it (the click on it presses the words in)
  button(t, 'giftBtn', 'giftGlow', T_GIFT_BTN(), T_GIFT(), Infinity, Infinity)
  {
    const tt = t - T_CONT()
    const pulse = 0.5 + 0.5 * Math.cos((2 * Math.PI * Math.max(0, tt - 0.4)) / 1.3)
    const pc = press(t, T_TC())
    $('contTxt').style.opacity = String(tt > 0 ? smooth(0, 0.3, tt) * (0.7 + 0.3 * Math.max(pulse, pc)) : 0)
    $('contTxt').style.transformOrigin = '540px 27px'
    $('contTxt').style.transform = 'translateY(' + (CONT_Y + 14 * (1 - spring(Math.max(0, tt), 170, 26))).toFixed(2) + 'px)'
  }
}
`;export{e as default};