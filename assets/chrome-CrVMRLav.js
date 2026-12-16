var e=`// chrome.ts: the superbot phone app's chrome, shared by the two phone present collect films (the App films tab's
// "Collecting a present, image" and "Collecting a present, poem": public/screens/superbot-xmas-holly-collect.mp4 and
// superbot-xmas-holly-text.mp4), rebuilt in HTML/CSS/SVG from the captures.
//
// The captures are the real superbot phone app (the mobile app's UI exported for the web) in a 405 x 720 CSS px viewport
// at a device scale of 8/3 (1080 x 1920), so the stage is 405 x 720 CSS px, scaled to fit the window. Every position and
// colour here was measured off full-resolution frames of the MP4s (colours as the MP4 decodes them).
//
// It builds, and paints as pure functions of time:
//   - the top bar: the open-chats (sidebar) button, the "Upgrade" pill, the incognito and share buttons and the gift
//     sticker, which hops and wiggles every 1.96 s;
//   - the composer: the + button, the field ("Ask superbot", or typed text with its caret), the mic button and the blue
//     button in each of its states (stop with its progress ring, stop, send, voice), and the chip row under it (the
//     computer chip, "Off", "Agent", the superbot mark in its Santa hat, "Superbot High, 1M");
//   - the present overlay drawn into the captures: the glowing present sticker popping on, the touch mark of the tap,
//     the presents row dropping in under the top bar (five slots, the four still missing as grey silhouettes, the prize
//     gift box and the count), the toss up into the first slot, the slot filling as 0/5 turns 1/5, and the row rising away.
// Each film (image.ts, text.ts) builds its own thread between the two bars and hands its beats to paintOverlay().

import { spring } from '../runtime/motion.ts'

export const PHONE_W = 405
export const PHONE_H = 720

// ---- small maths, shared by the films
export const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)
export const lerp = (a: number, b: number, x: number): number => a + (b - a) * x
export const u = (t: number, a: number, b: number): number => clamp((t - a) / (b - a))
export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3)
export const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
/** An underdamped step from rest, 0 to 1 (unit mass), 0 before it starts. */
export const spr = (t: number, k: number, d: number): number => (t <= 0 ? 0 : spring(t, k, d))
export const px = (n: number): string => n.toFixed(3) + 'px'
/** One device pixel of the capture, in CSS px: the app's scroll offsets land on it. */
export const DEV = 3 / 8
export const snap = (y: number): number => Math.round(y / DEV) * DEV

export type Point = readonly [x: number, y: number]
export type Key<T> = readonly [time: number, value: T]

/** A keyed table read as a function of time: linear between keys, held outside them. */
export function keyed(t: number, keys: readonly Key<number>[]): number {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    if (t < t1) {
      const [t0, v0] = keys[i - 1]
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0)
    }
  }
  return keys[keys.length - 1][1]
}
/** A stepped table: the value of the last key at or before t (the app repaints on its frames, never between them). */
export function stepped<T>(t: number, keys: readonly Key<T>[]): T {
  let v = keys[0][1]
  for (const [tk, vk] of keys) if (t + 1e-6 >= tk) v = vk
  return v
}

// ---- colours, as the MP4 decodes them
export const COL = {
  page: '#000000',
  bar: 'rgb(9,11,11)',
  hair: 'rgb(35,37,37)',
  icon: 'rgb(202,204,204)',
  pill: 'rgb(25,27,27)',
  panel: 'rgb(19,22,22)',
  button: 'rgb(38,40,40)',
  blue: 'rgb(40,107,253)',
  text: 'rgb(236,238,238)',
  dim: 'rgb(150,152,152)',
} as const

/** The app's face: the system sans (SF Pro on Apple devices), as the captured page named it. */
export const FONT = '-apple-system, "SF Pro Text", "SF Pro Display", system-ui, "Helvetica Neue", Helvetica, Arial, sans-serif'

/** Material Symbols code points: the web build draws the app's SF Symbols with this font (the subset in
 *  films/present-collect-phone/assets/fonts holds only these). */
export const GLYPH = {
  sidebar: '\\uf716', // left_panel_open
  share: '\\ue6b8', // ios_share
  mic: '\\ue029',
  add: '\\ue145',
  desktop: '\\ue30c', // desktop_windows
  cloud: '\\ue2bd',
  sparkle: '\\ue65f', // auto_awesome
  agent: '\\ue762', // ads_click
  chevronDown: '\\ue5cf', // expand_more
  square: '\\ue3c6', // crop_square
  image: '\\ue3f4',
  check: '\\ue5ca',
  chevronRight: '\\ue5cc',
  toLine: '\\ue258', // vertical_align_bottom (the SF arrow.down.to.line)
  grid: '\\ue9b0', // grid_view
  arrowUp: '\\ue5d8', // arrow_upward
  wave: '\\ue1b8', // graphic_eq
} as const

const SVGNS = 'http://www.w3.org/2000/svg'
type Style = Partial<Record<keyof CSSStyleDeclaration, string>>

/** Creates an element with styles and optional text, appended to parent. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement | null, style: Style = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  Object.assign(e.style, style)
  if (text !== undefined) e.textContent = text
  if (parent) parent.appendChild(e)
  return e
}
/** An absolutely placed box. */
export function box(parent: HTMLElement, x: number, y: number, w: number, h: number, style: Style = {}): HTMLDivElement {
  return el('div', parent, { position: 'absolute', ...at(x, y), width: px(w), height: px(h), ...style })
}
/** Places text at (x, y): the whole CSS px by left/top and the fraction by a translate, because Chrome lays a text
 *  run's baseline on a whole CSS px (so a 0.375 px move, one device pixel of the capture, would otherwise jump). */
export function at(x: number, y: number): Style {
  const ix = Math.floor(x), iy = Math.floor(y)
  return { left: ix + 'px', top: iy + 'px', transform: 'translate(' + px(x - ix) + ',' + px(y - iy) + ')' }
}
/** A line of text whose left edge is x and whose baseline is at y (font size fs, line box 2 fs tall). */
export function text(parent: HTMLElement, s: string, x: number, baseline: number, fs: number, weight: number, color: string, style: Style = {}): HTMLDivElement {
  const lh = fs * 2
  // SF's ascent is 0.952 em and its descent 0.241 em: the baseline sits (lh + 0.952 fs - 0.241 fs) / 2 below the top
  const top = baseline - (lh + (0.952 - 0.241) * fs) / 2
  return el('div', parent, { position: 'absolute', ...at(x, top), height: px(lh), font: weight + ' ' + fs + 'px/' + lh + 'px ' + FONT, color, whiteSpace: 'nowrap', ...style }, s)
}
/** A run of text: its words, weight and colour. */
export type Run = readonly [text: string, weight: number, color: string]
/** A line of runs (a white lead-in and a grey rest, say), left edge x, baseline y, font size fs. */
export function rich(parent: HTMLElement, runs: readonly Run[], x: number, baseline: number, fs: number, style: Style = {}): HTMLDivElement {
  const line = text(parent, '', x, baseline, fs, 400, COL.text, style)
  for (const [s, w, color] of runs) el('span', line, { fontWeight: String(w), color }, s)
  return line
}
/** A Material Symbols glyph whose em box (24 units) has its top-left at (x, y), size px tall. */
export function glyph(parent: HTMLElement, g: string, x: number, y: number, size: number, color: string = COL.icon): HTMLDivElement {
  return el('div', parent, { position: 'absolute', ...at(x, y), width: px(size), height: px(size), fontFamily: 'MSym', fontSize: px(size), lineHeight: px(size), color, whiteSpace: 'nowrap' }, g)
}
/** An inline SVG from markup, absolutely placed. */
export function svg(parent: HTMLElement, markup: string, x: number, y: number, w: number, h: number, viewBox: string): SVGSVGElement {
  const s = document.createElementNS(SVGNS, 'svg')
  s.setAttribute('viewBox', viewBox)
  s.setAttribute('width', String(w))
  s.setAttribute('height', String(h))
  s.innerHTML = markup
  Object.assign(s.style, { position: 'absolute', ...at(x, y), overflow: 'visible', display: 'block' })
  parent.appendChild(s)
  return s
}
/** An image, absolutely placed. */
export function img(parent: HTMLElement, src: string, x: number, y: number, w: number, h: number): HTMLImageElement {
  const i = el('img', parent, { position: 'absolute', ...at(x, y), width: px(w), height: px(h), display: 'block', maxWidth: 'none' })
  i.src = src
  i.alt = ''
  return i
}
export const show = (e: HTMLElement | SVGElement, on: boolean): void => {
  e.style.display = on ? 'block' : 'none'
}

// ---- the art: the mark from the captured app build (host-dist), the presents from the desktop film's folder
export const ART = {
  mark: 'assets/mark-512.png',
  gift: '../present-collect-desktop/assets/t1-classic.png',
  glow: '../present-collect-desktop/assets/present-glow.png',
  grey: '../present-collect-desktop/assets/present-grey.png',
} as const

/** The stylesheet the chrome needs (the stage, the icon font). */
export function installStyles(): void {
  const s = document.createElement('style')
  s.textContent =
    "@font-face{font-family:MSym;src:url(assets/fonts/material-symbols-subset.woff2) format('woff2');font-display:block}" +
    'html,body{margin:0;padding:0;background:#000;overflow:hidden}' +
    '#stage{position:absolute;left:0;top:0;width:405px;height:720px;overflow:hidden;background:#000;transform-origin:0 0;font-family:' + FONT + ';color:' + COL.text + ';-webkit-font-smoothing:antialiased}' +
    '#stage *{box-sizing:border-box}' +
    '#stage svg{overflow:visible}'
  document.head.appendChild(s)
}

/** Waits for the fonts and every image the stage holds, so the first painted frame is whole. */
export async function ready(stage: HTMLElement): Promise<void> {
  await document.fonts.load('20px MSym', '')
  for (const w of [400, 500, 600, 700]) await document.fonts.load(w + ' 15px ' + FONT, 'Ask superbot')
  await document.fonts.ready
  await Promise.all([...stage.querySelectorAll('img')].map((im) => im.decode().catch(() => undefined)))
}

// ---- the santa hat the capture put on every superbot mark (the overlay's HAT_SVG)
export const HAT_SVG =
  '<path d="M6 27 C8 16 15 6 25 5 C31 4.6 35 8.5 36.5 14 L33.2 15.6 C32 12.4 29.6 10.6 26.6 10.8 C29.8 15.4 31.6 20.6 32.8 27 Z" fill="#e3262f"/>' +
  '<path d="M26.6 10.8 C29.8 15.4 31.6 20.6 32.8 27 L27 27 C26.4 21 25.4 15.6 23.4 11.6 Z" fill="#b5161f"/>' +
  '<rect x="3" y="24" width="33" height="9" rx="4.5" fill="#f3f3f3"/>' +
  '<rect x="3" y="29.5" width="33" height="3.5" rx="1.75" fill="#d6d6d6"/>' +
  '<circle cx="35" cy="15.5" r="4.6" fill="#f3f3f3"/>'

/** The superbot mark (mark-512: its face fills 74.6 % of the square) in its Santa hat, the mark's box at (x, y), size s. */
export function hattedMark(parent: HTMLElement, x: number, y: number, s: number): HTMLDivElement {
  const b = box(parent, x, y, s, s)
  img(b, ART.mark, 0, 0, s, s)
  const k = s / 24
  const hat = svg(b, HAT_SVG, 7.5 * k, -2.8 * k, 10.8 * k, 9.72 * k, '0 0 40 36')
  hat.style.transform += ' rotate(10deg)'
  hat.style.transformOrigin = '50% 100%'
  hat.style.filter = 'drop-shadow(0 0.6px 0.6px rgba(0,0,0,0.55))'
  return b
}

// =====================================================================================================================
// THE TOP BAR (0 - 52.1 px, its hairline under it)

export interface TopBar {
  readonly root: HTMLDivElement
  readonly gift: HTMLImageElement
}

export function buildTopBar(stage: HTMLElement): TopBar {
  const root = box(stage, 0, 0, PHONE_W, 52.125, { background: COL.bar, zIndex: '50' })
  box(root, 0, 52.125, PHONE_W, 0.75, { background: COL.hair })
  glyph(root, GLYPH.sidebar, 25.6, 16.25, 20.8)
  // the Upgrade pill: a four-point star and the word
  const pill = box(root, 64.6, 11.06, 93.9, 30, { background: COL.pill, borderRadius: '15px' })
  svg(pill, '<path d="M12 1.5c.7 5.9 4.6 9.8 10.5 10.5-5.9.7-9.8 4.6-10.5 10.5C11.3 16.6 7.4 12.7 1.5 12 7.4 11.3 11.3 7.4 12 1.5z" fill="#fbfdfd"/>', 82.3 - 64.6 - 6.2, 15 - 6.2, 12.4, 12.4, '0 0 24 24')
  text(pill, 'Upgrade', 99 - 64.6 - 1.05, 30.76 - 11.06, 11.5, 700, 'rgb(251,253,253)')
  // incognito: the hat and the glasses
  svg(root,
    '<path d="M6.2 9.6 L7.6 3.9 C7.85 2.9 8.8 2.4 9.75 2.75 L12 3.55 L14.25 2.75 C15.2 2.4 16.15 2.9 16.4 3.9 L17.8 9.6 Z" fill="' + COL.icon + '"/>' +
    '<rect x="1.6" y="10.4" width="20.8" height="2.2" rx="1.1" fill="' + COL.icon + '"/>' +
    '<circle cx="7" cy="17.4" r="3.1" fill="none" stroke="' + COL.icon + '" stroke-width="2"/>' +
    '<circle cx="17" cy="17.4" r="3.1" fill="none" stroke="' + COL.icon + '" stroke-width="2"/>' +
    '<path d="M10 16.6 Q12 15.4 14 16.6" fill="none" stroke="' + COL.icon + '" stroke-width="1.6"/>',
    279.575 - 1.6 * 0.86, 17.775 - 2.75 * 0.86, 24 * 0.86, 24 * 0.86, '0 0 24 24')
  glyph(root, GLYPH.share, 318.8, 15.375, 20.5)
  // the gift sticker (the reel's 48 px box scaled to 21.7 px, centred at 370.5)
  const k = 21.7 / 48
  const giftBox = box(root, 370.5 - 10.85 + 5.6 * k, 26.06 - 10.85 + 3.5 * k, 36.8 * k, 42.1 * k)
  const gift = img(giftBox, ART.gift, 0, 0, 36.8 * k, 42.1 * k)
  gift.style.transformOrigin = '50% 95%'
  return { root, gift }
}

/** The top bar gift's jiggle: from t0, every period s a little hop and a damped wiggle about its base. */
export function paintTopBar(bar: TopBar, t: number, t0: number, period: number): void {
  hopAt(bar, (((t - t0) % period) + period) % period)
}
/** The same jiggle at listed starts (s): the capture's clock ran in real time before the send and on a virtual
 *  one after it, so its hops are not evenly spaced across a film that spans both. */
export function paintTopBarHops(bar: TopBar, t: number, starts: readonly number[]): void {
  let last = -Infinity
  for (const s of starts) if (t >= s) last = s
  hopAt(bar, t - last)
}
function hopAt(bar: TopBar, uu: number): void {
  if (!Number.isFinite(uu)) {
    bar.gift.style.transform = 'none'
    return
  }
  const wig = 11 * Math.exp(-5.5 * uu) * Math.sin(2 * Math.PI * 4.2 * uu)
  const hop = uu < 0.32 ? Math.sin((Math.PI * uu) / 0.32) : 0
  const k = 21.7 / 48
  bar.gift.style.transform = 'translateY(' + (-4.5 * k * hop).toFixed(3) + 'px) rotate(' + wig.toFixed(3) + 'deg) scale(' + (1 + 0.06 * hop).toFixed(4) + ')'
}

// =====================================================================================================================
// THE COMPOSER (its panel from 599 px to the bottom) AND THE CHIP ROW

export type SendState = 'ring' | 'stop' | 'send' | 'voice'

export interface Composer {
  readonly root: HTMLDivElement
  /** the panel (it grows upward by a line for each line the field wraps to) */
  readonly panel: HTMLDivElement
  readonly placeholder: HTMLDivElement
  /** the field's two lines (the second used once the typing wraps) and the caret after the last */
  readonly lines: readonly [HTMLDivElement, HTMLDivElement]
  readonly caret: HTMLSpanElement
  readonly btn: HTMLDivElement
  readonly square: HTMLDivElement
  readonly arrow: HTMLDivElement
  readonly wave: HTMLDivElement
  readonly shine: HTMLDivElement
  readonly ring: SVGSVGElement
  readonly ringArc: SVGPathElement
  readonly desktop: HTMLDivElement
  readonly cloud: HTMLDivElement
}

/** The ring around the stop button: a pill 4 px outside the 60 x 40 button, its path starting at the top centre and
 *  running clockwise (pathLength 1, so a dash of p draws p of the way round). */
const RING = { x: 321.4, y: 606.4, w: 67.2, h: 47.2 } as const
function ringPath(): string {
  const r = RING.h / 2, x0 = 0, x1 = RING.w, cx = RING.w / 2, y1 = RING.h
  return 'M' + cx + ' 0 H' + (x1 - r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x1 - r) + ' ' + y1 + ' H' + (x0 + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x0 + r) + ' 0 Z'
}

export function buildComposer(stage: HTMLElement): Composer {
  const root = box(stage, 0, 0, PHONE_W, PHONE_H, { zIndex: '40', pointerEvents: 'none' })
  const panel = box(root, 0, 599, PHONE_W, 160, { background: COL.panel, borderRadius: '19px 19px 0 0', boxShadow: 'inset 0 0.75px 0 rgb(37,37,37)' })
  panel.dataset.base = panel.style.transform
  // + and mic, in their round buttons
  box(root, 20, 610, 40, 40, { background: COL.button, borderRadius: '20px' })
  glyph(root, GLYPH.add, 27.94, 617.92, 24.3, 'rgb(212,214,214)')
  box(root, 277, 610, 40, 40, { background: COL.button, borderRadius: '20px' })
  glyph(root, GLYPH.mic, 284.84, 617.96, 24.2, 'rgb(212,214,214)')
  const placeholder = text(root, 'Ask superbot', 67.875, 637.635, 22, 400, 'rgb(176,178,178)')
  const lines: [HTMLDivElement, HTMLDivElement] = [
    text(root, '', 67.875, 637.635 - LINE_H, 22, 400, 'rgb(236,238,238)'),
    text(root, '', 67.875, 637.635, 22, 400, 'rgb(236,238,238)'),
  ]
  const caret = el('span', null, { display: 'inline-block', width: '0', height: '23.25px', borderLeft: '1.1px solid rgb(225,227,227)', verticalAlign: '-4.5px', marginLeft: '0.4px', marginRight: '-1.5px' })
  // the blue button and its ring
  const ring = svg(root,
    '<path d="' + ringPath() + '" fill="none" stroke="rgb(85,87,87)" stroke-width="1.75"/>' +
    '<path class="arc" d="' + ringPath() + '" pathLength="1" fill="none" stroke="' + COL.blue + '" stroke-width="1.75" stroke-dasharray="0 1"/>',
    RING.x, RING.y, RING.w, RING.h, '0 0 ' + RING.w + ' ' + RING.h)
  const ringArc = ring.querySelector('path.arc') as SVGPathElement
  const btn = box(root, 325, 610, 60, 40, { background: COL.blue, borderRadius: '20px', overflow: 'hidden' })
  const shine = box(btn, -40, -20, 26, 80, { background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%)', transform: 'rotate(35deg)', display: 'none' })
  const square = glyph(btn, GLYPH.square, 345.73 - 325, 620.23 - 610, 18.8, '#ffffff')
  const arrow = glyph(btn, GLYPH.arrowUp, 355 - 325 - 10.5, 630 - 610 - 10.5, 21, '#ffffff')
  const wave = glyph(btn, GLYPH.wave, 344.81 - 325, 620.15 - 610, 20.2, '#ffffff')
  // the chip row: the computer, Off, Agent, the model
  const desktop = glyph(root, GLYPH.desktop, 20.83, 672.33, 20, 'rgb(220,222,222)')
  const cloud = glyph(root, GLYPH.cloud, 21.0, 671.875, 20, 'rgb(220,222,222)')
  box(root, 41 - 5.5, 692.25 - 5.5, 11, 11, { background: COL.panel, borderRadius: '50%' })
  box(root, 41 - 4, 692.25 - 4, 8, 8, { background: 'rgb(178,180,180)', borderRadius: '50%' })
  const chev = (x: number): void => void glyph(root, GLYPH.chevronDown, x - 6.0 * 0.479, 680.375 - 7.9 * 0.479, 11.5, 'rgb(183,185,185)')
  chev(54.25)
  glyph(root, GLYPH.sparkle, 87.4, 674.725, 15.6, 'rgb(186,188,188)')
  text(root, 'Off', 115.125, 686.25, 12, 400, 'rgb(204,206,206)')
  chev(139.88)
  glyph(root, GLYPH.agent, 156.95, 671.925, 20, 'rgb(245,247,247)')
  text(root, 'Agent', 181.125, 686.25, 12, 400, 'rgb(204,206,206)')
  chev(221.25)
  hattedMark(root, 236.4, 670.85, 23)
  text(root, 'Superbot', 261.755, 686.25, 12, 560, 'rgb(206,208,208)')
  text(root, 'High, 1M', 319.87, 686.25, 12, 400, 'rgb(178,180,180)')
  chev(376.12)
  return { root, panel, placeholder, lines, caret, btn, square, arrow, wave, shine, ring, ringArc, desktop, cloud }
}

/** The field's line height: a second line sits this far above the first, and the panel grows by it. */
const LINE_H = 27.4

export interface ComposerState {
  /** the empty field's hint ("Ask superbot", "Ask anything") */
  readonly placeholder: string
  /** the typed text as the field wraps it (no lines: the placeholder shows) */
  readonly typed: readonly string[]
  /** the caret shows (the field has focus): after the typed text, or before the placeholder */
  readonly caret: boolean
  /** the blue button's look, and how far into the change to it (0 - 1, a cross-fade from the state before) */
  readonly send: SendState
  readonly from: SendState
  readonly mix: number
  /** the stop ring's progress (0 - 1 of the way round) and its opacity */
  readonly ring: number
  readonly ringAlpha: number
  /** the shine sweeping across the stop button, 0 - 1 (outside: none) */
  readonly shine: number
  /** how far the button has dimmed (0 - 1): it darkens to 0.775 of its blue as it changes to or from the voice button */
  readonly dim: number
  readonly computer: 'desktop' | 'cloud'
}

function sendLayer(c: Composer, s: SendState): HTMLDivElement {
  return s === 'ring' || s === 'stop' ? c.square : s === 'send' ? c.arrow : c.wave
}

/** The dip in the button's blue as it changes to or from the voice button: up and back over 8 frames from start. */
export function dimAt(t: number, start: number): number {
  const x = (t - start) / (8 / 60)
  return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x)
}

export function paintComposer(c: Composer, s: ComposerState): void {
  const n = s.typed.length
  c.placeholder.style.display = n ? 'none' : 'block'
  c.placeholder.textContent = s.placeholder
  // one line sits on the field's baseline; two put the first a line above and grow the panel up by a line
  const [l1, l2] = c.lines
  l1.textContent = n === 2 ? s.typed[0] : ''
  l2.textContent = n === 2 ? s.typed[1] : n === 1 ? s.typed[0] : ''
  c.panel.style.transform = c.panel.dataset.base + ' translateY(' + px(n === 2 ? -LINE_H - 0.35 : 0) + ')'
  if (s.caret) (n ? l2 : c.placeholder).insertBefore(c.caret, n ? null : c.placeholder.firstChild)
  else c.caret.remove()
  for (const l of [c.square, c.arrow, c.wave]) l.style.opacity = '0'
  const a = sendLayer(c, s.from), b = sendLayer(c, s.send)
  if (a === b) b.style.opacity = '1'
  else {
    a.style.opacity = (1 - s.mix).toFixed(3)
    b.style.opacity = s.mix.toFixed(3)
  }
  c.btn.style.filter = s.dim > 0 ? 'brightness(' + (1 - 0.225 * s.dim).toFixed(4) + ')' : 'none'
  c.ring.style.opacity = s.ringAlpha.toFixed(3)
  c.ring.style.display = s.ringAlpha > 0 ? 'block' : 'none'
  c.ringArc.setAttribute('stroke-dasharray', s.ring.toFixed(4) + ' ' + (1 - s.ring + 0.001).toFixed(4))
  if (s.shine > 0 && s.shine < 1) {
    c.shine.style.display = 'block'
    c.shine.style.left = px(lerp(-40, 80, s.shine))
  } else c.shine.style.display = 'none'
  c.desktop.style.display = s.computer === 'desktop' ? 'block' : 'none'
  c.cloud.style.display = s.computer === 'cloud' ? 'block' : 'none'
}

// =====================================================================================================================
// THE PRESENT OVERLAY (drawn into the captures: the sticker, the touch mark, the presents row, the toss)

/** present-glow.png is the gift (542 x 621) at 190, 190 inside 190 px of golden glow (922 x 1001). */
const G = { w: 542, h: 621, ox: 190, oy: 190, gw: 922, gh: 1001 } as const
/** t1-classic.png: the gift alone, 545 x 626. */
const GIFT_ASPECT = 545 / 626

/** Places a glow image so its gift is centred on (cx, cy), the gift drawn gh px tall, then transformed by extra. */
export function placeGlow(im: HTMLElement, cx: number, cy: number, gh: number, extra = ''): void {
  const k = gh / G.h
  im.style.width = px(G.gw * k)
  im.style.height = px(G.gh * k)
  const gx = cx - (G.w * k) / 2 - G.ox * k, gy = cy - (G.h * k) / 2 - G.oy * k
  im.style.transformOrigin = px((G.ox + G.w / 2) * k) + ' ' + px((G.oy + G.h / 2) * k)
  im.style.transform = 'translate(' + px(gx) + ',' + px(gy) + ')' + extra
}

/** The overlay's measures (CSS px of the 405 x 720 stage). */
export const OV = {
  header: 52.125, // the row hangs from the top bar's bottom edge
  rowH: 40,
  fadeH: 36,
  shadeUp: 16,
  slotX: [43.1, 104.9, 166.7, 228.5, 290.3] as readonly number[],
  slotY: 72.1,
  greyH: 22, // a still-missing present's height
  earnH: 21.6, // the earned one's (its gift, inside its glow)
  prize: { cx: 339.1, cy: 71.85, h: 38 },
  count: { x: 364.6, baseline: 78.1, fs: 15 },
  sticker: 38, // the gift's height on the picture
  touch: 46,
} as const

export interface Overlay {
  readonly sticker: HTMLImageElement
  readonly flyer: HTMLImageElement
  readonly touch: HTMLDivElement
  readonly clip: HTMLDivElement
  readonly bar: HTMLDivElement
  readonly greys: readonly HTMLImageElement[]
  readonly earned: HTMLImageElement
  readonly count: HTMLDivElement
  /** the count's own placing translate, which its pop scales on top of */
  readonly countBase: string
}

export function buildOverlay(stage: HTMLElement): Overlay {
  const layer = box(stage, 0, 0, PHONE_W, PHONE_H, { zIndex: '55', pointerEvents: 'none' })
  const sticker = img(layer, ART.glow, 0, 0, 10, 10)
  sticker.style.left = '0'
  sticker.style.top = '0'
  // the row: clipped to the band under the top bar, its shade behind it
  const clip = box(layer, 0, OV.header, PHONE_W, OV.rowH + OV.fadeH + 10, { overflow: 'hidden' })
  const bar = box(clip, 0, 0, PHONE_W, OV.rowH, { overflow: 'visible' })
  const S = OV.shadeUp, H = OV.rowH
  box(bar, 0, -S, PHONE_W, S + H + OV.fadeH, {
    backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9) 0px, rgba(0,0,0,0.9) ' + S + 'px, rgba(0,0,0,0.86) ' + (S + H) + 'px, rgba(0,0,0,0.48) ' + (S + H + 13) + 'px, rgba(0,0,0,0.16) ' + (S + H + 25) + 'px, rgba(0,0,0,0) ' + (S + H + OV.fadeH) + 'px)',
  })
  const rowY = OV.slotY - OV.header
  const greys = OV.slotX.map((x) => {
    const gw = OV.greyH * (G.w / G.h)
    const g = img(bar, ART.grey, x - gw / 2, rowY - OV.greyH / 2, gw, OV.greyH)
    g.style.opacity = '0.68'
    return g
  })
  const earned = img(bar, ART.glow, 0, 0, 10, 10)
  earned.style.left = '0'
  earned.style.top = '0'
  const pw = OV.prize.h * GIFT_ASPECT
  img(bar, ART.gift, OV.prize.cx - pw / 2, OV.prize.cy - OV.header - OV.prize.h / 2, pw, OV.prize.h)
  const count = text(bar, '0/5', OV.count.x, OV.count.baseline - OV.header, OV.count.fs, 700, '#ffffff', { transformOrigin: '100% 50%' })
  const countBase = count.style.transform
  const flyer = img(layer, ART.glow, 0, 0, 10, 10)
  flyer.style.left = '0'
  flyer.style.top = '0'
  const touch = box(layer, 0, 0, OV.touch, OV.touch, { borderRadius: '50%', background: 'rgba(255,255,255,0.30)', border: '2px solid rgba(255,255,255,0.62)', display: 'none' })
  return { sticker, flyer, touch, clip, bar, greys, earned, count, countBase }
}

/** A point of the toss, read off the capture: when, where (the gift's centre) and how tall the gift is. */
export type TossKey = readonly [t: number, x: number, y: number, h: number]

/** The overlay's beats (s, on the film's clock). */
export interface PresentBeats {
  /** the sticker starts popping onto its anchor */
  readonly pop: number
  /** the finger lands on it */
  readonly tap: number
  /** the row starts dropping in and the present lifts off */
  readonly fly: number
  /** the toss's length */
  readonly flyDur: number
  /** the row starts rising away */
  readonly exit: number
  readonly exitDur: number
  /** the toss as the capture drew it (its first key the lift-off, its last the landing); between keys a Catmull-Rom
   *  curve through them. Without it, a quadratic arc up and over with an ease in and out. */
  readonly toss?: readonly TossKey[]
  /** the sticker's gift height on its anchor */
  readonly size?: number
}

/** The touch mark a screen recorder draws where a finger lands (46 px): in over 110 ms, held, then it grows and
 *  fades by 470 ms. Hidden outside that. */
export function paintTouch(m: HTMLElement, t: number, tap: number, x: number, y: number): void {
  const ta = (t - tap) * 1000
  if (ta < 0 || ta > 520) {
    m.style.display = 'none'
    return
  }
  let s: number, op: number
  if (ta < 110) { s = 0.7 + 0.3 * (ta / 110); op = ta / 110 }
  else if (ta < 170) { s = 1; op = 1 }
  else { const r = clamp((ta - 170) / 300); s = 1 + 0.25 * r; op = 1 - r }
  m.style.display = 'block'
  m.style.opacity = op.toFixed(3)
  m.style.left = px(x - OV.touch / 2)
  m.style.top = px(y - OV.touch / 2)
  m.style.transform = 'scale(' + s.toFixed(3) + ')'
}

/** A touch mark element, for a film's own taps (the composer's). */
export function buildTouch(parent: HTMLElement): HTMLDivElement {
  return box(parent, 0, 0, OV.touch, OV.touch, { borderRadius: '50%', background: 'rgba(255,255,255,0.30)', border: '2px solid rgba(255,255,255,0.62)', display: 'none', zIndex: '60' })
}

const catmull = (p0: number, p1: number, p2: number, p3: number, x: number): number =>
  0.5 * (2 * p1 + (-p0 + p2) * x + (2 * p0 - 5 * p1 + 4 * p2 - p3) * x * x + (-p0 + 3 * p1 - 3 * p2 + p3) * x * x * x)
/** The toss keys read at t: [x, y, h]. */
function tossAt(keys: readonly TossKey[], t: number): [number, number, number] {
  const n = keys.length
  let i = 0
  while (i < n - 2 && t >= keys[i + 1][0]) i++
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)]
  const x = clamp((t - k1[0]) / (k2[0] - k1[0]))
  return [catmull(k0[1], k1[1], k2[1], k3[1], x), catmull(k0[2], k1[2], k2[2], k3[2], x), catmull(k0[3], k1[3], k2[3], k3[3], x)]
}

/** Paints the overlay at t: anchor is where the sticker sits on the thread at t (it moves with the scroll). */
export function paintOverlay(o: Overlay, t: number, b: PresentBeats, anchor: Point): void {
  const [ax, ay] = anchor
  // -- the sticker: pops on (a quick spring), rocks, is pressed by the tap, leaves as the flyer
  const size = b.size ?? OV.sticker
  let from: { x: number; y: number; h: number; rot: number } = { x: ax, y: ay, h: size, rot: -8 }
  if (t >= b.pop && t < b.fly) {
    const a = t - b.pop
    const grow = spr(a, 300, 20)
    const rock = -8 + 4 * Math.sin((2 * Math.PI * a) / 1.8) * Math.min(1, a / 0.5)
    let press = 1
    if (t >= b.tap) {
      const q = (t - b.tap) * 1000
      press = q < 90 ? 1 - 0.12 * (q / 90) : 1 - 0.12 * Math.max(0, 1 - (q - 90) / 120)
    }
    o.sticker.style.display = 'block'
    o.sticker.style.opacity = Math.min(1, a / 0.1).toFixed(3)
    placeGlow(o.sticker, ax, ay, size, ' rotate(' + rock.toFixed(3) + 'deg) scale(' + (grow * press).toFixed(4) + ')')
    from = { x: ax, y: ay, h: size * grow * press, rot: rock }
  } else o.sticker.style.display = 'none'
  if (t >= b.fly) {
    const a = b.fly - b.pop
    const rock = -8 + 4 * Math.sin((2 * Math.PI * a) / 1.8) * Math.min(1, a / 0.5)
    from = { x: ax, y: ay, h: size, rot: rock }
  }

  // -- the touch mark on the sticker
  paintTouch(o.touch, t, b.tap, ax, ay)

  // -- the row: drops as the present takes off (k 110, d 15), rises and fades at the exit
  const span = OV.rowH + OV.fadeH + 2
  if (t >= b.fly && t <= b.exit + b.exitDur + 0.04) {
    o.clip.style.display = 'block'
    const d = spr(t - b.fly, 110, 15)
    const x = clamp((t - b.exit) / b.exitDur)
    const up = ((1 - Math.cos(Math.PI * x)) / 2) * span
    o.bar.style.transform = 'translateY(' + px((d - 1) * span - up) + ')'
    o.bar.style.opacity = (1 - x * x).toFixed(4)
  } else o.clip.style.display = 'none'

  // -- the toss: from the picture to the first slot on a curve up and over, shrinking to the slot's size
  const land = b.fly + b.flyDur
  const d = spr(t - b.fly, 110, 15)
  const barY = (d - 1) * span
  const to = { x: OV.slotX[0], y: OV.slotY + barY }
  if (t >= b.fly && t < land && b.toss) {
    const [x, y, h] = tossAt(b.toss, t)
    const e = clamp((t - b.fly) / b.flyDur)
    o.flyer.style.display = 'block'
    placeGlow(o.flyer, x, y, h, ' rotate(' + (from.rot * (1 - e)).toFixed(3) + 'deg)')
  } else if (t >= b.fly && t < land) {
    const e = easeInOutCubic(clamp((t - b.fly) / b.flyDur))
    const c = { x: (from.x + to.x) / 2 + 40, y: Math.min(from.y, to.y) - 30 }
    const q = 1 - e
    const x = q * q * from.x + 2 * q * e * c.x + e * e * to.x
    const y = q * q * from.y + 2 * q * e * c.y + e * e * to.y
    const h = lerp(from.h, OV.earnH, e)
    o.flyer.style.display = 'block'
    placeGlow(o.flyer, x, y, h, ' rotate(' + (from.rot * (1 - e)).toFixed(3) + 'deg)')
  } else o.flyer.style.display = 'none'

  // -- the landing: the first slot fills in colour with a pop, shakes once a second, the count ticks
  if (t >= land) {
    const q = (t - land) * 1000
    const pop = 1 + 0.3 * Math.exp(-q / 110) * Math.cos(q / 60)
    const uu = (q % 1000) / 1000
    const shake = 7 * Math.exp(-6 * uu) * Math.sin(2 * Math.PI * 5 * uu)
    o.earned.style.display = 'block'
    placeGlow(o.earned, OV.slotX[0], OV.slotY - OV.header, OV.earnH, ' rotate(' + shake.toFixed(3) + 'deg) scale(' + pop.toFixed(4) + ')')
    o.greys[0].style.display = 'none'
    o.count.textContent = '1/5'
    o.count.style.transform = o.countBase + ' scale(' + (1 + 0.25 * Math.exp(-q / 140)).toFixed(4) + ')'
  } else {
    o.earned.style.display = 'none'
    o.greys[0].style.display = 'block'
    o.count.textContent = '0/5'
    o.count.style.transform = o.countBase
  }
}
`;export{e as default};