var e=`// The What's inside card of the What's inside cut, in place of the PRIZES ribbon and row (the owner's phone mockup of
// 2026-12-16, refs/whats-inside-phone.png): a candy-stripe frame round a black panel holding "What's inside" over its art
// on the left, a thin divider, and "How it works" with three numbered steps on the right; small white snowflakes on the
// panel; the carousel's two arrow buttons beside it; and under it a row of snowflakes alternating with dots.
//
// Motion, every piece a whole number of periods of the film's loop or starting and ending inside it, so frame 0 follows the
// last frame with no seam in this section: the panel's snowflakes twinkle and drift slowly; the art breathes (a 1.5% scale
// about its foot, 4 times a loop) and five small four-point sparkles wink on it, two winks each a loop; the three number
// circles pop once each, 1 then 2 then 3, 0.35 s apart, on the playful spring during the opening hold (after the poster
// frame at 1 s); the row's snowflakes glint in a wave left to right, 4 waves a loop, its dots between them; the arrows
// stay still.

import { spring, mulberry32, PRESETS } from '../../runtime/motion.ts'
import {
  ARROW_D, ARROW_X, ARROW_Y, ART, CARD, CARD_FRAME, CARD_R, DIVIDER, HOW_TITLE, PANEL, PANEL_FLAKES, PANEL_H, PANEL_SPARKS, ROW_DOT_D,
  ROW_DOTS, ROW_FLAKES, ROW_Y, STEP_D, STEP_LABEL_DY, STEP_LABEL_X, STEP_PURPLE, STEP_X, STEP_Y, STEPS, STRIPE_P, WI_TITLE,
} from './layout.ts'

/** The section's motion: paints the instant t (s) of the loop, from scratch. */
export interface WhatsInside {
  seek(t: number): void
}

/** A snowflake or dot that twinkles and drifts on the panel: its rest position and its seeded phases. */
interface PanelFlake {
  readonly node: HTMLElement
  readonly x: number
  readonly y: number
  readonly alpha: number
  readonly tw: number
  readonly ph: readonly [number, number, number, number]
  readonly drift: readonly [number, number]
}

/** A sparkle on the art: where it sits (art px) and when it first winks. */
interface Sparkle {
  readonly node: SVGSVGElement
  readonly t0: number
}

/** A snowflake or dot of the row under the card. */
interface RowItem {
  readonly node: HTMLElement
  readonly x: number
  readonly alpha: number
  readonly phase: number
}

const TAU = Math.PI * 2
// the flake art's ink, as a share of its picture's height (flake-big.png 28 of 34 px, flake-small.png 21 of 30): the layout
// gives ink heights, as measured on image 2
const INK = { big: 28 / 34, small: 21 / 30 } as const

// the art's sparkles, art px (1200 x 901), where a white glint reads: the front card's corner, the purple card's top, a
// coin's face, the front gift's side, the left pine
const SPARKS: readonly (readonly [x: number, y: number, size: number])[] = [[522, 98, 72], [905, 175, 62], [300, 470, 58], [565, 600, 54], [130, 250, 58]]
const SPARK_W = 0.9                         // one wink, s
const POP_T = [1.4, 1.75, 2.1] as const     // the number circles' pops, 1 then 2 then 3, after the poster frame
const POP_HOLD = 0.12                       // the pop rises on the playful spring for this long, then settles back

const star = (s: number): string => {
  const c = s / 2, k = s * 0.045
  return '<svg class="spk" viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s + '" aria-hidden="true">' +
    '<path d="M' + c + ' 0C' + (c + k) + ' ' + (c - k) + ' ' + (c + k) + ' ' + (c - k) + ' ' + s + ' ' + c + 'C' + (c + k) + ' ' + (c + k) + ' ' + (c + k) + ' ' + (c + k) + ' ' + c + ' ' + s +
    'C' + (c - k) + ' ' + (c + k) + ' ' + (c - k) + ' ' + (c + k) + ' 0 ' + c + 'C' + (c - k) + ' ' + (c - k) + ' ' + (c - k) + ' ' + (c - k) + ' ' + c + ' 0Z" fill="#FFFFFF"/></svg>'
}

const chevron = (dir: -1 | 1): string => {
  const d = ARROW_D, c = d / 2, dx = 2.6 * dir, dy = 5.3
  return '<svg viewBox="0 0 ' + d + ' ' + d + '" width="' + d + '" height="' + d + '" aria-hidden="true"><path d="M' + (c - dx) + ' ' + (c - dy) + 'L' + (c + dx) + ' ' + c + 'L' + (c - dx) + ' ' + (c + dy) +
    '" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}

/** Builds the section into the sheet's #content (mockup px) and returns its motion. */
export function buildWhatsInside(content: HTMLElement, dur: number): WhatsInside {
  const add = <K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls: string | null, style: string, html?: string): HTMLElementTagNameMap[K] => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    e.style.cssText = style
    if (html != null) e.innerHTML = html
    parent.appendChild(e)
    return e
  }
  const px = (v: number): string => v.toFixed(2) + 'px'

  // the frame is the card's border, the stripe tile painted under it (border-box) and the black panel inside it (padding-box)
  const card = add(content, 'div', null, 'left:' + px(CARD.x) + ';top:' + px(CARD.y) + ';width:' + px(CARD.w) + ';height:' + px(CARD.h) +
    ';border-width:' + px(CARD_FRAME) + ';border-radius:' + px(CARD_R) + ';background-size:auto,' + px(STRIPE_P) + ' ' + px(STRIPE_P))
  card.id = 'wiCard'
  const [ox, oy] = PANEL

  // the panel's snowflakes and sparkle dots, under the art
  const rnd = mulberry32(29)
  const flakes: PanelFlake[] = []
  const phases = (): readonly [number, number, number, number] => [rnd() * TAU, rnd() * TAU, rnd() * TAU, rnd() * TAU]
  for (const [x, y, h, kind, alpha] of PANEL_FLAKES) {
    const img = add(card, 'img', 'flk', 'height:' + px(h / INK[kind]))
    img.src = 'assets/flake-' + kind + '.png'
    img.alt = ''
    flakes.push({ node: img, x: x - ox, y: y - oy, alpha, tw: 3 + Math.floor(rnd() * 3), ph: phases(), drift: [1 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 2)] })
  }
  for (const [x, y] of PANEL_SPARKS) {
    // a tiny cluster: three specks on a slant, as image 2's
    for (const [dx, dy, d] of [[-4, 2.5, 2.2], [0, 0, 1.6], [3.6, -2.4, 2.4]] as const) {
      const dot = add(card, 'i', 'dot', 'width:' + px(d) + ';height:' + px(d))
      flakes.push({ node: dot, x: x - ox + dx, y: y - oy + dy, alpha: 0.85, tw: 3 + Math.floor(rnd() * 3), ph: phases(), drift: [1, 1] })
    }
  }

  // the art, bleeding past the panel's left and bottom edges (the card clips it), with its sparkles riding on it
  const art = add(card, 'div', null, 'left:' + px(ART.x - ox) + ';top:' + px(ART.y - oy) + ';width:' + px(ART.w) + ';height:' + px(ART.h))
  art.id = 'wiArt'
  const artImg = add(art, 'img', null, '')
  artImg.src = 'assets/whats-inside/art.webp'
  artImg.alt = ''
  const k = ART.w / ART.srcW
  const sparkles: Sparkle[] = SPARKS.map(([x, y, s], i) => {
    const size = s * k
    const holder = add(art, 'div', null, 'position:absolute;left:' + px(x * k - size / 2) + ';top:' + px(y * k - size / 2) + ';width:' + px(size) + ';height:' + px(size), star(size))
    return { node: holder.firstElementChild as SVGSVGElement, t0: 1.3 + i * (dur / 2 / SPARKS.length) }
  })

  add(card, 'div', null, 'left:' + px(DIVIDER.x - ox) + ';top:' + px(DIVIDER.top - oy) + ';height:' + px(PANEL_H - (DIVIDER.top - oy))).id = 'wiDiv'

  // the headings, placed by their ink's left edge and baseline (Inter's baseline sits 0.8633 em under the top of a
  // line-height 1 box)
  for (const [text, spec] of [['What\\u2019s inside', WI_TITLE], ['How it works', HOW_TITLE]] as const) {
    add(card, 'div', 'wiT', 'left:' + px(spec.inkLeft - spec.lsb * spec.size - ox) + ';top:' + px(spec.base - 0.8633 * spec.size - oy) +
      ';font-size:' + px(spec.size) + ';font-weight:' + spec.weight + ';letter-spacing:' + spec.track + 'em', text)
  }
  // the steps: a purple circle with its number, and its two-line label
  const steps: HTMLDivElement[] = STEPS.map(([a, b], i) => {
    const c = add(card, 'div', 'step', 'left:' + px(STEP_X - STEP_D / 2 - ox) + ';top:' + px(STEP_Y[i] - STEP_D / 2 - oy) + ';width:' + px(STEP_D) + ';height:' + px(STEP_D) + ';background:' + STEP_PURPLE, '<span>' + (i + 1) + '</span>')
    add(card, 'div', 'stepL', 'left:' + px(STEP_LABEL_X - ox) + ';top:' + px(STEP_Y[i] + STEP_LABEL_DY - oy), a + '<br>' + b)
    return c
  })

  // the carousel's arrows, still
  ARROW_X.forEach((x, i) => {
    add(content, 'div', 'arw', 'left:' + px(x - ARROW_D / 2) + ';top:' + px(ARROW_Y - ARROW_D / 2) + ';width:' + px(ARROW_D) + ';height:' + px(ARROW_D), chevron(i === 0 ? -1 : 1))
  })

  // the row under the card: flakes (the film's flake-small.png) alternating with dots
  const row: RowItem[] = []
  ROW_FLAKES.forEach(([x, h], i) => {
    const img = add(content, 'img', 'rowF', 'height:' + px(h / INK.small))
    img.src = 'assets/flake-small.png'
    img.alt = ''
    row.push({ node: img, x, alpha: 1, phase: i / ROW_FLAKES.length })
  })
  ROW_DOTS.forEach(([x, alpha], i) => {
    const dot = add(content, 'i', 'rowD', 'width:' + px(ROW_DOT_D) + ';height:' + px(ROW_DOT_D))
    row.push({ node: dot, x, alpha, phase: (i + 0.5) / ROW_FLAKES.length })
  })

  return {
    seek(t: number): void {
      // the panel's snowflakes: a slow twinkle and a drift of a few px, n whole cycles a loop each
      for (const f of flakes) {
        const u = t / dur
        const tw = 0.62 + 0.38 * (0.5 + 0.5 * Math.cos(TAU * f.tw * u + f.ph[0]))
        const dx = 2.5 * Math.sin(TAU * f.drift[0] * u + f.ph[1]), dy = 3 * Math.sin(TAU * f.drift[1] * u + f.ph[2])
        const rot = 14 * Math.sin(TAU * u + f.ph[3])
        f.node.style.opacity = (f.alpha * tw).toFixed(3)
        f.node.style.transform = 'translate(' + (f.x + dx).toFixed(2) + 'px,' + (f.y + dy).toFixed(2) + 'px) translate(-50%,-50%) rotate(' + rot.toFixed(2) + 'deg)'
      }
      // the art breathes about its foot, 4 times a loop
      const b = 1 + 0.0075 * (1 - Math.cos((TAU * 4 * t) / dur))
      art.style.transform = 'scale(' + b.toFixed(5) + ')'
      // its sparkles wink, twice a loop each (period dur / 2)
      for (const s of sparkles) {
        const p = dur / 2
        const u = (((t - s.t0) % p) + p) % p
        const w = u < SPARK_W ? Math.sin((Math.PI * u) / SPARK_W) : 0
        s.node.style.opacity = (w * w).toFixed(3)
        s.node.style.transform = 'scale(' + (0.2 + 0.8 * w).toFixed(3) + ') rotate(' + ((45 * u) / SPARK_W).toFixed(1) + 'deg)'
      }
      // the number circles pop once each: up on the playful spring, back down on it POP_HOLD later
      steps.forEach((c, i) => {
        const u = t - POP_T[i]
        const pulse = spring(u, PRESETS.playful.k, PRESETS.playful.d) - spring(u - POP_HOLD, PRESETS.playful.k, PRESETS.playful.d)
        c.style.transform = 'scale(' + (1 + 0.15 * pulse).toFixed(4) + ')'
      })
      // the row twinkles: a glint runs left to right through it 4 times a loop (each flake swells and turns a little, each
      // dot half a step after its flake), and each one dims briefly half a cycle after its glint
      for (const r of row) {
        const c = TAU * ((4 * t) / dur - r.phase)
        const g = Math.pow(Math.max(0, Math.cos(c)), 12), dim = Math.pow(Math.max(0, -Math.cos(c)), 16)
        const flake = r.node.tagName === 'IMG'
        r.node.style.opacity = (r.alpha * (1 - 0.35 * dim)).toFixed(3)
        r.node.style.transform = 'translate(' + r.x.toFixed(2) + 'px,' + ROW_Y.toFixed(2) + 'px) translate(-50%,-50%) scale(' + (1 + (flake ? 0.28 : 0.6) * g).toFixed(3) + ')' + (flake ? ' rotate(' + (30 * g).toFixed(1) + 'deg)' : '')
      }
    },
  }
}
`;export{e as default};