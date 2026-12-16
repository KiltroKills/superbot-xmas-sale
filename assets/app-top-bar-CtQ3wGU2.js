var e=`// The superbot phone app's top bar as superbot-web's Adrian branch draws it (eb5697cc, superbot-mobile c60273ffc: ThreadScreen's
// header), for the phone films. Every number was read off the running web build at the films' screen (405 x 720 CSS px,
// signed in to the fake edge, the event's art served as the capture serves it) on 2026-12-16: getBoundingClientRect and the
// computed style of every node in the bar, the icons as the build draws them (its Material Symbols subset, copied to
// films/present-collect-phone/assets/fonts/app-symbols.woff2, and its two inline SVGs, copied as they are).
//
// In CSS px: the bar is black from 0 to 52 with a 1 px rgb(38,38,38) rule under it (52 to 53). Every control is a 40 px seat
// 6 px down, its icon 20 px in the middle (#cfcfcf):
//   - the open-chats button at 16, on a #181818 disc (left_panel_open);
//   - the title pill from 64, #181818 and fully round: the chat's title in SF Pro Rounded 600 17/22 px #ececec, 12 px in, on
//     one line ending in an ellipsis, then expand_more 14 px, 4 px after the words and 12 px from the end. It is as wide as
//     its words and stops 8 px short of the group, so a long title is cut ("New c…" where the face runs wide);
//   - the group, one #181818 pill ending 16 px from the right edge: incognito (only while the chat is unsent), the event's
//     gift (its art 23 px; the red count 16 x 18 #F23F42 with a black Menlo 13 px numeral at its top right, or the blue
//     12 px dot with a 2 px black ring for presents to collect), the palette with the same blue dot (the look nudge), share
//     (ios_share, 0.6 px high) and the context ring (a 3 px #5c5c5c ring, 8.5 px radius, with a round #2b6bff cap at its top
//     until the first turn ends).
// The film moves the gift itself (its hop and wiggle) through \`gift\` and the count's pop through \`badge\`.

export const BAR_H = 53

const ICON = '#cfcfcf'
const PILL = 'rgb(24,24,24)'
const TITLE_FONT = '"SF Pro Rounded", ui-rounded, -apple-system, "system-ui", "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
const SYM = 'SbAppSym'
/** Material Symbols code points the bar draws. */
const G = { openChats: '\\uf716', chevron: '\\ue5cf', palette: '\\ue40a', share: '\\ue6b8' } as const

const INCOGNITO_SVG =
  '<path d="M19 11l-2.11-6.657a2 2 0 0 0-2.752-1.148l-1.276.61A2 2 0 0 1 12 4H8.5a2 2 0 0 0-1.925 1.456L5 11z" fill="' + ICON + '" stroke="' + ICON + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M2 11h20M14 18a2 2 0 0 0-4 0M20 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M10 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0" fill="none" stroke="' + ICON + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
const RING_SVG =
  '<circle cx="10" cy="10" r="8.5" stroke="#5c5c5c" stroke-width="3" fill="none"/>' +
  '<circle class="cap" cx="10" cy="10" r="8.5" stroke="#2b6bff" stroke-width="3" stroke-linecap="round" fill="none" stroke-dasharray="0.0001,53.40707511102649" transform="rotate(-90 10 10)"/>'

type Style = Partial<Record<keyof CSSStyleDeclaration, string>>
function div(parent: HTMLElement, style: Style, text?: string): HTMLDivElement {
  const e = document.createElement('div')
  Object.assign(e.style, { position: 'absolute', boxSizing: 'border-box', ...style })
  if (text !== undefined) e.textContent = text
  parent.appendChild(e)
  return e
}
const px = (n: number): string => n + 'px'
function glyph(parent: HTMLElement, g: string, x: number, y: number, size: number, color: string): HTMLDivElement {
  return div(parent, { left: px(x), top: px(y), width: px(size), height: px(size), fontFamily: SYM, fontSize: px(size), lineHeight: px(size), color, whiteSpace: 'nowrap', fontWeight: '400' }, g)
}
function svgIn(parent: HTMLElement, markup: string, x: number, y: number, viewBox?: string): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('width', '20')
  s.setAttribute('height', '20')
  if (viewBox) s.setAttribute('viewBox', viewBox)
  s.innerHTML = markup
  Object.assign(s.style, { position: 'absolute', left: px(x), top: px(y), display: 'block', overflow: 'visible' })
  parent.appendChild(s)
  return s
}
/** The blue dot (12 px, a 2 px black ring) the app hangs at a seat's top right. */
const blueDot = (seat: HTMLElement): HTMLDivElement => div(seat, { left: '14px', top: '-6px', width: '12px', height: '12px', borderRadius: '9999px', background: 'rgb(43,107,255)', border: '2px solid #000' })

export interface AppTopBarOptions {
  /** the chat's title in the title pill */
  title: string
  /** the incognito button (the app draws it only while the chat is unsent) */
  incognito: boolean
  /** the gift's art (the event's top-bar gift: t1-classic.png) */
  giftArt: string
  /** the app's icon font, as the page loads it */
  fontUrl: string
  /** ids for the gift's nodes (giftIcon, giftImg, giftBadge), for a page whose parent film restyles them */
  ids?: boolean
}
export interface AppTopBarState {
  title?: string
  incognito?: boolean
  /** the red "1" on the gift */
  badge?: boolean
  /** the blue dot on the gift (presents to collect) */
  dot?: boolean
  /** the context ring's blue cap (until the first turn ends) */
  cap?: boolean
}
export interface AppTopBar {
  readonly root: HTMLDivElement
  /** the gift's art: the film hops and wiggles it (transform-origin at its foot) */
  readonly gift: HTMLImageElement
  /** the red count: the film pops it (transform-origin at its middle) */
  readonly badge: HTMLDivElement
  paint(s: AppTopBarState): void
}

let styled = false
/** The bar's icon font, once per page. */
function installFont(url: string): void {
  if (styled) return
  styled = true
  const s = document.createElement('style')
  s.textContent = '@font-face{font-family:' + SYM + ";src:url(" + url + ") format('woff2');font-display:block}"
  document.head.appendChild(s)
}

/** Builds the bar into parent (its top-left at the parent's, in CSS px of the 405 px screen). */
export function buildAppTopBar(parent: HTMLElement, o: AppTopBarOptions): AppTopBar {
  installFont(o.fontUrl)
  const root = div(parent, { left: '0', top: '0', width: '405px', height: px(BAR_H), background: '#000', overflow: 'visible', zIndex: '50', WebkitFontSmoothing: 'antialiased' })
  div(root, { left: '0', top: '52px', width: '405px', height: '1px', background: 'rgb(38,38,38)' })
  // the open-chats button
  const open = div(root, { left: '16px', top: '6px', width: '40px', height: '40px', borderRadius: '9999px', background: PILL })
  glyph(open, G.openChats, 10, 10, 20, ICON)
  // the title pill: its words cut with an ellipsis where they run past the room left
  const pill = div(root, { left: '64px', top: '6px', height: '40px', borderRadius: '9999px', background: PILL, display: 'flex', alignItems: 'center', padding: '0 12px', gap: '4px' })
  const title = document.createElement('div')
  Object.assign(title.style, { flex: '0 1 auto', minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: '600 17px/22px ' + TITLE_FONT, color: '#ececec', height: '22px' })
  pill.appendChild(title)
  const chev = document.createElement('div')
  Object.assign(chev.style, { flex: 'none', width: '14px', height: '14px', fontFamily: SYM, fontSize: '14px', lineHeight: '14px', color: '#ececec' })
  chev.textContent = G.chevron
  pill.appendChild(chev)
  // the group: incognito, gift, palette, share, ring, each a 40 px seat
  const group = div(root, { top: '6px', height: '40px', borderRadius: '9999px', background: PILL })
  const seat = (i: number): HTMLDivElement => div(group, { left: px(i * 40 + 10), top: '10px', width: '20px', height: '20px', overflow: 'visible' })
  const incog = div(group, { left: '0', top: '0', width: '40px', height: '40px' })
  svgIn(incog, INCOGNITO_SVG, 10, 10, '0 0 24 24')
  const giftSeat = seat(1), palSeat = seat(2), shareSeat = seat(3), ringSeat = seat(4)
  const gift = document.createElement('img')
  gift.src = o.giftArt
  gift.alt = ''
  Object.assign(gift.style, { position: 'absolute', left: '-1.5px', top: '-1.5px', width: '23px', height: '23px', objectFit: 'contain', display: 'block', maxWidth: 'none', transformOrigin: '50% 95%' })
  giftSeat.appendChild(gift)
  const badge = div(giftSeat, { left: '12px', top: '-8px', width: '16px', height: '18px', borderRadius: '9999px', background: 'rgb(242,63,66)', color: '#000', textAlign: 'center', font: '400 13px/18px Menlo, ui-monospace, "SF Mono", Consolas, "Liberation Mono", monospace', transformOrigin: '50% 50%' }, '1')
  const giftDot = blueDot(giftSeat)
  glyph(palSeat, G.palette, 0, 0, 20, ICON)
  blueDot(palSeat)
  glyph(shareSeat, G.share, 0, -0.6, 20, ICON)
  const ring = svgIn(ringSeat, RING_SVG, 0, 0)
  const cap = ring.querySelector('.cap') as SVGCircleElement
  if (o.ids) {
    giftSeat.id = 'giftIcon'
    gift.id = 'giftImg'
    badge.id = 'giftBadge'
  }

  const cur: Required<AppTopBarState> = { title: '', incognito: !o.incognito, badge: false, dot: false, cap: true }
  const paint = (s: AppTopBarState): void => {
    if (s.incognito !== undefined && s.incognito !== cur.incognito) {
      cur.incognito = s.incognito
      const n = s.incognito ? 5 : 4
      const gx = 405 - 16 - n * 40
      group.style.left = px(gx)
      group.style.width = px(n * 40)
      incog.style.display = s.incognito ? 'block' : 'none'
      // the seats after incognito: the group's first seat when it is gone
      const off = s.incognito ? 1 : 0
      ;[giftSeat, palSeat, shareSeat, ringSeat].forEach((e, i) => (e.style.left = px((i + off) * 40 + 10)))
      pill.style.maxWidth = px(gx - 8 - 64)
    }
    if (s.title !== undefined && s.title !== cur.title) {
      cur.title = s.title
      title.textContent = s.title
    }
    if (s.badge !== undefined) badge.style.display = s.badge ? 'block' : 'none'
    if (s.dot !== undefined) giftDot.style.display = s.dot ? 'block' : 'none'
    if (s.cap !== undefined) cap.style.display = s.cap ? 'inline' : 'none'
  }
  paint({ title: o.title, incognito: o.incognito, badge: false, dot: false, cap: true })
  return { root, gift, badge, paint }
}

/** Waits for the bar's faces (the icon font and the title's), so the first painted frame has them. */
export async function appTopBarReady(): Promise<void> {
  await document.fonts.load('20px ' + SYM, G.openChats + G.palette + G.share + G.chevron)
  await document.fonts.load('600 17px ' + TITLE_FONT, 'New chat')
  await document.fonts.load('13px Menlo, ui-monospace, monospace', '1')
}
`;export{e as default};