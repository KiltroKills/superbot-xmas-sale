var e=`// The desktop reward sheet's winter scene film, in TypeScript (the App films tab's "Reward sheet, desktop, winter scene",
// public/screens/superbot-xmas-reward-sheet-desktop-winter-scene.mp4: a 10 s loop at 1920 x 1366, poster at 0.8 s).
//
// That film has no single page: films/reward-sheet-scroll/winter-scene/compose.sh renders sheet.html (the desktop sheet
// with the scene's space left empty) and snow.html (the snowfall), then ffmpeg lays assets/scene-loop.mp4 (a generated
// video loop, the film's only footage) into the space through assets/mask.png, the snow screen-blended over it and its
// blacks lifted. Here the three are composited live in the page, in that order:
//   - the sheet: sheet.html's script, ported line for line (the same constants, beats, springs and draw order);
//   - the scene: the loop as a muted <video> in #scene, at (367, 142) 1518 x 452 of the 1920 x 1366 frame, masked and
//     lifted by the page's CSS (mask-image, luminance; the #lift feComponentTransfer);
//   - the snowfall: snow.ts (snow.html's script) on a canvas over the loop, mix-blend-mode: screen.
// The clock: under the renderer, ?t= or ?driven=1 under a rendering parent (and whenever the video is paused) seek(t)
// sets the video to t mod 10 and waits for the frame; ?driven=1 under a parent film that plays live (the desktop claim
// flow drives this page as its home screen) plays the loop natively while the parent's seeks keep coming, pauses it
// when they stop, and only corrects its drift; live the video plays natively with the clock (onPlayState) and seek only corrects it when
// it drifts more than 1/30 s (a nudge of its playbackRate; a jump past half a second). ?layers=sheet hides the scene and the snow (the sheet alone, as sheet.html renders it).

import { loopT, PRESETS, spring } from '../../runtime/motion.ts'
import { startLive } from '../../runtime/player.ts'
import { snowfall } from './snow.ts'

/** A present tier's art and its size (px). */
interface Tier {
  readonly src: string
  readonly w: number
  readonly h: number
}
/** A countdown on a locked day: its text span and its day prefix ("1D " ...). */
interface DayTimer {
  readonly el: HTMLSpanElement
  readonly prefix: string
}
/** Day 1's gift loop, drawn frame by frame into its canvas. */
interface LoopCard {
  readonly ctx: CanvasRenderingContext2D
  readonly start: number
}

// ---- the film's constants (mockup px, image 1's 1487 x 1058 frame) ---------------------------
const DUR = 10.0
const SW = 1487, SH = 1058
// The two XMas Sale cards that stood under the wordmark (y 106-415) were taken out (the owner, 2026-12-15): the PRIZES
// heading moves up into their place, over the prize grid, and the day cards take the height left down to 30 px over
// the invite row
// the days: a 5 x 2 grid under the prize grid
// each day's header is two lines over its card: "Day #n", then its row of n presents and n/N (as the phone film's day rows)
const GX = 284, GW = 1176, DG = 15, DW = (GW - 4 * DG) / 5, DH = 174
const HY = [488, 488 + 32 + DH + 30], PY = HY.map((y) => y + 20), DT = HY.map((y) => y + 32)   // the grid ends at y 930
const colX = (c: number): number => GX + c * (DW + DG)
const TIMER0 = 14 * 3600 + 21 * 60 + 57  // image 1's Day 2 timer, 14H 21M 57S
const TIERS: readonly Tier[] = [
  { src: '../assets/t1-classic.png', w: 177, h: 203 },
  { src: '../assets/t2-duo.png',     w: 201, h: 212 },
  { src: '../assets/t3-stacked.png', w: 186, h: 281 },
  { src: '../assets/t4-pile.png',    w: 346, h: 300 },
  { src: '../assets/t5-heap.png',    w: 302, h: 305 },
]
const GIFT_K = 100 / 203                 // Classic 100 px tall, about Day 1's closed gift box; bigger tiers capped to fit the card
const LOOP_N = 218, LOOP_FPS = 192 / 5, LOOP_PX = 112, LOOP_START = 40   // the closed box ~90 px tall (one gift a day, no Free / Plus label over it)

// ---- the winter scene (compose.sh): the loop's box in the rendered 1920 x 1366 frame, which the stage fills at KF
const FRAME_W = 1920, FRAME_H = 1366
const SCENE = { x: 367, y: 142, w: 1518, h: 452 } as const
/** The loop's length (s); the film loops on it too. */
const SCENE_DUR = 10
/** How far (s) the playing video may drift from the film's clock before seek pulls it back (two 60 fps frames). */
const MAX_DRIFT = 1 / 30
/** A pulled-back video is nudged (its playbackRate, by NUDGE_GAIN per second of drift, within RATE_MIN..RATE_MAX) until
 *  it is within NUDGE_STOP of the clock; a drift past MAX_NUDGE (a tab that slept, a stall) is a jump instead. A nudge
 *  and not a seek for the small drifts: a seek stalls the playing video while it decodes (about 0.1 s in software), so a
 *  seek to the clock lands behind it again and the video would stutter from seek to seek. */
const NUDGE_STOP = 1 / 240, MAX_NUDGE = 0.5, NUDGE_GAIN = 2, RATE_MIN = 0.5, RATE_MAX = 1.5
/** Half a frame of the 60 fps loop: an exact seek lands mid-frame, so the frame shown at t is the one t falls in
 *  whatever the rounding of t to the media clock (t = 0.3 must not land a microsecond before frame 18). */
const HALF_FRAME = 0.5 / 60

const params = new URLSearchParams(location.search)
/** ?layers=sheet: the sheet alone (no scene loop, no snow), as sheet.html renders it. */
const sceneOn = params.get('layers') !== 'sheet'

const sheet = document.getElementById('sheet') as HTMLDivElement
const stage = document.getElementById('stage') as HTMLDivElement
const scene = document.getElementById('scene') as HTMLDivElement
const video = document.getElementById('loop') as HTMLVideoElement
const snowCanvas = document.getElementById('snow') as HTMLCanvasElement
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string | null, style: string | null, html?: string | null, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (style) e.style.cssText = style
  if (html != null) e.innerHTML = html
  ;(parent || sheet).appendChild(e)
  return e
}
const clock = (s: number): string => Math.floor(s / 3600) + 'H ' + (Math.floor(s / 60) % 60) + 'M ' + (s % 60) + 'S'
const lock = (fill: string, hole: string, size: number): string => '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" style="flex:none;display:block"><path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="' + fill + '" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="2.6" fill="' + fill + '"/><circle cx="12" cy="15.2" r="1.7" fill="' + hole + '"/></svg>'

// ---- the winter scene: generated and animated separately (an image-to-video loop), laid into the sheet's empty space,
// x GX..GX+GW, y 110..460 (see README): placed in stage px so it lands at compose.sh's (367, 142) 1518 x 452 of the frame
{
  const KF = Math.min(FRAME_W / SW, FRAME_H / SH), OX = (FRAME_W - SW * KF) / 2, OY = (FRAME_H - SH * KF) / 2
  scene.style.left = ((SCENE.x - OX) / KF).toFixed(4) + 'px'
  scene.style.top = ((SCENE.y - OY) / KF).toFixed(4) + 'px'
  scene.style.width = (SCENE.w / KF).toFixed(4) + 'px'
  scene.style.height = (SCENE.h / KF).toFixed(4) + 'px'
}
// The loop's URL is given here, not in the markup, so the sheet alone (?layers=sheet) never loads a video: a page that
// has loaded one rasters its images a shade differently, and the sheet would no longer be sheet.html's to the pixel.
video.muted = true
if (sceneOn) video.src = 'assets/scene-loop.mp4'
else scene.remove()
const paintSnow = snowfall(snowCanvas)

// ---- the days -------------------------------------------------------------------------------------
const timers: DayTimer[] = []
const loopCards: LoopCard[] = []
// a present slot hugs its gift body (542 x 621) at 16 px tall, SLOT_GAP of its width apart; the row keeps that size while
// n slots fit beside the count and shrinks evenly past it (only Day 10's ten do), as the phone film's rule
const PH = 16, PRES_RATIO = 542 / 621, PW = PH * PRES_RATIO, SLOT_GAP = 0.45, SLOT_SPACE = DW - 30 - 8 - 8
const GLOW_W = 922 / 542, GLOW_H = 1001 / 621, GLOW_X = 190 / 542, GLOW_Y = 190 / 621
let dayOneFound: HTMLImageElement | null = null, xplabelFound: HTMLSpanElement | null = null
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
      '<span class="ps" style="width:' + hw.toFixed(2) + 'px;height:' + hh.toFixed(2) + 'px"><img src="../assets/present/present-grey.png" alt="" style="' + grey + '">' +
      (locked ? '' : '<img class="pc" src="../assets/present/present-glow.png" alt="" style="' + glow + ';opacity:0">') + '</span>').join('') + '</div>' +
    '<span class="dcount" style="color:' + (locked ? '#B0B0B0' : '#FFFFFF') + '">0/' + n + '</span>')
  if (!locked) { dayOneFound = h.querySelector<HTMLImageElement>('img.pc'); xplabelFound = h.querySelector<HTMLSpanElement>('.dcount') }
  // one reward a day (the owner, 2026-12-14: no more Plus tier, their image 1): the card's gift centred over a CLAIM
  // as wide as the card, BM in from its sides and bottom; the gift's bottom sits 7 px above it
  el('div', 'frame', 'left:' + x + 'px;top:' + top + 'px;width:' + DW + 'px;height:' + DH + 'px')
  const hc = x + DW / 2, BM = 11, gb = top + DH - BM - 32 - 7
  if (n === 1) {
    // the lid's highest point (the frames' top row) stays 5 px inside the card
    const cv = el('canvas', 'gift', 'left:' + (hc - LOOP_PX / 2) + 'px;top:' + (gb - 0.907 * LOOP_PX) + 'px;width:' + LOOP_PX + 'px;height:' + LOOP_PX + 'px')
    cv.width = cv.height = 300
    loopCards.push({ ctx: cv.getContext('2d') as CanvasRenderingContext2D, start: LOOP_START })
  } else {
    const k = Math.min(GIFT_K, 104 / tier.h, 170 / tier.w), gw = tier.w * k, gh = tier.h * k
    const g = el('img', 'gift blur', 'left:' + (hc - gw / 2) + 'px;top:' + (gb - gh) + 'px;width:' + gw + 'px;height:' + gh + 'px')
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
if (!dayOneFound || !xplabelFound) throw new Error('winter-scene: Day 1 has no present or count')
const dayOne: HTMLImageElement = dayOneFound, xplabel: HTMLSpanElement = xplabelFound

// ---- Invite a friend, get a mystery gift (one row along the bottom) --------------------------------
const invGift = el('img', null, null); invGift.id = 'invGift'; invGift.src = '../assets/t1-classic.png'; invGift.alt = ''
const invT = el('div', 'abs', 'left:356px;top:0;font:800 24.5px/1 InterV,sans-serif;letter-spacing:-.01em;color:#fff;white-space:nowrap', 'Invite a friend, get a mystery gift')
el('div', 'ivB', 'left:737px;top:973px;width:175px;font-size:21px', '<svg class="ic" viewBox="0 0 175 42" width="175" height="42" style="left:0;top:0"><rect x=".9" y=".9" width="173.2" height="40.2" rx="10" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 3.6"/></svg><span style="position:relative">SUPER-7K2Q</span>')
el('div', 'ivB fill', 'left:922px;top:973px;width:81px', 'COPY')
el('div', 'ivB line', 'left:1013px;top:973px;width:91px', 'SHARE')
el('div', 'ivB', 'left:1115px;top:973px;width:237px;justify-content:flex-start;padding-left:17px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.62);background:rgba(0,0,0,.25);font-weight:600;color:rgb(147,146,147)', "Enter a friend's code")
el('div', 'ivB fill', 'left:1362px;top:973px;width:97px', 'REDEEM')


// ---- layout(w, h): fit the 1487 x 1058 stage to the viewport (again whenever it changes: the page plays in an iframe tile)
function layout(w: number, h: number): void {
  const k = Math.min(w / SW, h / SH)
  stage.style.transform = 'scale(' + k + ')'
  stage.style.left = (w - SW * k) / 2 + 'px'
  stage.style.top = (h - SH * k) / 2 + 'px'
}
const loopFrames: HTMLImageElement[] = []
for (let i = 1; i <= LOOP_N; i++) { const im = new Image(); im.src = '../assets/giftloop/f' + String(i).padStart(3, '0') + '.png'; loopFrames.push(im) }
const hatEl = document.getElementById('hat') as HTMLImageElement
const tbGift = document.getElementById('tbGift') as HTMLImageElement, tbBadge = document.getElementById('tbBadge') as HTMLDivElement

/** Resolves once the scene loop has its first frame (an error is logged, not thrown: the sheet still plays). */
function videoReady(): Promise<void> {
  if (!sceneOn || video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve()
  return new Promise((done) => {
    video.addEventListener('loadeddata', () => done(), { once: true })
    video.addEventListener('error', () => { console.error('winter-scene: cannot load ' + video.currentSrc); done() }, { once: true })
  })
}

const ready = (async (): Promise<void> => {
  layout(innerWidth, innerHeight)
  addEventListener('resize', () => layout(innerWidth, innerHeight))
  await Promise.all([...Array.from(document.images), ...loopFrames].map((i) => i.decode().catch(() => {})))
  await document.fonts.ready
  await videoReady()
  xplabel.textContent = '1/1'
  xplabel.style.minWidth = xplabel.offsetWidth + 'px'
  // the invite line ends 20 px before the code box, its baseline on the row's
  { let fs = 24.5; if (invT.offsetWidth > 361) { fs = 24.5 * 361 / invT.offsetWidth; invT.style.fontSize = fs + 'px' } invT.style.top = (1003 - 0.727 * fs) + 'px' }
})()

/** Paints the sheet at t: sheet.html's seek, line for line. */
function paintSheet(t: number): void {
  // Day 1 earns its present: it pops in glowing over its grey place and the count goes 0/1 to 1/1
  {
    const ti = 0.25
    dayOne.style.opacity = String(t >= ti ? Math.min(1, (t - ti) / 0.05) : 0)
    dayOne.style.transform = 'scale(' + (0.55 + 0.45 * spring(t - ti, PRESETS.playful.k, PRESETS.playful.d)) + ')'
    xplabel.textContent = (t >= ti ? 1 : 0) + '/1'
  }
  // Day 1's gift loop at its own 38.4 fps
  for (const lc of loopCards) {
    const f = ((lc.start + Math.floor(t * LOOP_FPS)) % LOOP_N + LOOP_N) % LOOP_N
    lc.ctx.clearRect(0, 0, 300, 300); lc.ctx.drawImage(loopFrames[f], 0, 0)
  }
  // the top bar's gift: every 2 s a little hop and a damped wiggle about its base, its badge popping with it
  {
    const T0 = 0.35, PER = 2.0
    const u = ((t - T0) % PER + PER) % PER
    const wig = t < T0 ? 0 : 11 * Math.exp(-5.5 * u) * Math.sin(2 * Math.PI * 4.2 * u)
    const hop = u < 0.32 && t >= T0 ? Math.sin(Math.PI * u / 0.32) : 0
    tbGift.style.transform = 'translateY(' + (-3 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.06 * hop) + ')'
    const pop = u > 0.05 && u < 0.35 && t >= T0 ? Math.sin(Math.PI * (u - 0.05) / 0.3) : 0
    tbBadge.style.transform = 'scale(' + (1 + 0.18 * pop) + ')'
  }
  // the invite row's mystery gift: a softer hop and wiggle every 2.4 s, out of step with the top bar's
  {
    const u = ((t - 1.15) % 2.4 + 2.4) % 2.4
    const on = t >= 1.15
    const wig = on ? 7 * Math.exp(-5 * u) * Math.sin(2 * Math.PI * 3.6 * u) : 0
    const hop = on && u < 0.36 ? Math.sin(Math.PI * u / 0.36) : 0
    invGift.style.transform = 'translateY(' + (-5 * hop) + 'px) rotate(' + wig + 'deg) scale(' + (1 + 0.04 * hop) + ')'
  }
  hatEl.style.transform = 'rotate(' + 5 * Math.sin(2 * Math.PI * t / 2.2) + 'deg)'
  // every day's countdown ticks down one second per film second
  const txt = clock(TIMER0 - Math.floor(t))
  for (const tm of timers) tm.el.textContent = tm.prefix + txt
}

/** Sets the paused video to the instant t of its loop and resolves once that frame is decoded ('seeked'). */
function seekVideo(t: number): Promise<void> {
  return new Promise((done) => {
    video.addEventListener('seeked', () => done(), { once: true })
    video.currentTime = Math.min(SCENE_DUR - HALF_FRAME, loopT(t, SCENE_DUR) + HALF_FRAME)
  })
}

/** Whether a playing video is being nudged back onto the clock. */
let nudging = false
/** The last jump's decode time (s): the next jump aims that far ahead of the clock, so it lands on it. */
let seekLag = 0

/** Sets the playing video's rate, leaving it alone when it is already within a hair of it. */
function setRate(rate: number): void {
  if (Math.abs(video.playbackRate - rate) > 0.005) video.playbackRate = rate
}

/** Jumps the playing video to the clock (want, s into the loop), aimed ahead by the last jump's decode time. */
function jump(want: number): void {
  const started = performance.now()
  video.addEventListener('seeked', () => { seekLag = Math.min(MAX_NUDGE, (performance.now() - started) / 1000) }, { once: true })
  nudging = false
  setRate(1)
  video.currentTime = loopT(want + seekLag, SCENE_DUR)
}

/** The scene loop at t. A paused video (the renderer, ?t=, ?driven=1, a held clock) is set exactly and awaited; a
 *  playing one plays on its own and is only pulled back when it drifts more than MAX_DRIFT from the clock. */
function sceneAt(t: number): Promise<void> | void {
  if (!sceneOn) return
  if (video.paused) {
    nudging = false
    setRate(1)
    return seekVideo(t)
  }
  if (video.seeking) return
  const want = loopT(t, SCENE_DUR)
  const drift = loopT(video.currentTime - want + SCENE_DUR / 2, SCENE_DUR) - SCENE_DUR / 2
  const off = Math.abs(drift)
  if (off > MAX_NUDGE) return jump(want)
  if (off > MAX_DRIFT) nudging = true
  else if (off < NUDGE_STOP) nudging = false
  setRate(nudging ? Math.min(RATE_MAX, Math.max(RATE_MIN, 1 - NUDGE_GAIN * drift)) : 1)
}

/** Driven by a parent film that plays live, not by the renderer: its seeks arrive frame after frame, so the loop plays
 *  natively between them (an exact seek every frame would stall it about 0.1 s each time) and is only pulled back onto
 *  the parent's clock when it drifts. It pauses once the seeks stop for FOLLOW_HOLD_MS (the parent paused, or left the
 *  screen), and a single seek (a poster frame, reduced motion) only sets it. */
const followParent = ((): boolean => {
  if (params.get('driven') !== '1' || window.parent === window || window.__RENDER__) return false
  try {
    return !window.parent.__RENDER__
  } catch {
    return false   // a parent of another origin: take the exact path
  }
})()
const FOLLOW_HOLD_MS = 250
let lastFollow = -Infinity
if (followParent && sceneOn) {
  setInterval(() => {
    if (!video.paused && performance.now() - lastFollow > FOLLOW_HOLD_MS) video.pause()
  }, 100)
}
/** The scene loop at t under a live parent: set when it is paused and the seeks are not yet streaming, playing once they are. */
function followAt(t: number): void {
  const now = performance.now(), streaming = now - lastFollow < 200
  lastFollow = now
  if (!video.paused) return void sceneAt(t)
  if (video.seeking) return
  nudging = false
  setRate(1)
  video.currentTime = loopT(t, SCENE_DUR)
  if (streaming) video.play().catch((err: unknown) => console.error('winter-scene: the scene loop will not play', err))
}

/** Whether the live clock wants the loop playing (it starts once the page is ready, with the clock's first frame). */
let livePlaying = false
/** Plays and pauses the scene loop with the live clock. */
function onPlayState(playing: boolean): void {
  if (!sceneOn) return
  livePlaying = playing
  if (!playing) {
    video.pause()
    return
  }
  void ready.then(() => {
    if (livePlaying && video.paused) video.play().catch((err: unknown) => console.error('winter-scene: the scene loop will not play', err))
  })
}

startLive({
  dur: DUR,
  posterT: 0.8,
  onPlayState,
  seek: async (t: number): Promise<void> => {
    await ready
    paintSheet(t)
    if (sceneOn) paintSnow(t)
    if (followParent) followAt(t)
    else await sceneAt(t)
  },
})
`;export{e as default};