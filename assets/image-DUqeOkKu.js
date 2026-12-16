var e=`// The phone picture collect film, in TypeScript (the App films tab's "Collecting a present, image",
// public/screens/superbot-xmas-holly-collect.mp4: 8.783 s, 527 frames, 1080 x 1920, 60 fps).
//
// The MP4 is a capture of the real superbot phone app replaying a recorded dev-backend image turn ("Make me a image of a
// christmas gal"), with the present sticker, the presents row and the top bar's gift drawn in. Here the phone screen is
// rebuilt in HTML/CSS/SVG at the capture's 405 x 720 CSS px (chrome.ts: the top bar, the composer, the present overlay;
// image/thread.ts: the thread) and every motion is a pure function of time (image/timeline.ts: the app's beats, read off
// the capture frame by frame), so seek(t) paints the MP4's frame at t.
//
// The beats (s): the picture lands in the Creating image card 2.217; the sticker pops onto it 2.717; the turn ends 3.050;
// the reply comes 3.733; the tap 4.290; the presents row drops (its spring fitted to the capture) and the present is
// tossed up 4.574; it lands in the first slot, 0/5 turning 1/5, 5.333; the row rises away 6.976.

import { fitStage, startLive } from '../runtime/player.ts'
import {
  buildComposer, buildOverlay, buildTopBar, box, clamp, dimAt, glyph, GLYPH, installStyles, keyed, paintComposer, paintOverlay,
  paintTopBar, ready, stepped, text, u, type PresentBeats, type SendState,
} from './chrome.ts'
import { buildThread } from './image/thread.ts'
import {
  f, CLOUD_AT, CREATING_SECS, HOP, LAYOUT, P_KEYS, RING_ALPHA, RING_KEYS, SEND_TO_VOICE, SHIMMER, SHINE_DUR, SHINES, STOP_TO_SEND,
  STRIP_KEYS, WORKING_SECS,
} from './image/timeline.ts'

/** The film's length: the MP4 is 527 frames at 60 fps. */
const DUR = 8.7833

installStyles()
const stage = document.getElementById('stage') as HTMLDivElement
fitStage(stage, 405, 720)

const th = buildThread(stage)
// the pinned prompt under the top bar, shown while the message is scrolled out of view
const strip = box(stage, 0, 52.875, 405, 28.5, { background: '#000', zIndex: '30' })
box(strip, 23.7, 6, 2, 16.5, { background: 'rgb(39,103,246)', borderRadius: '1px' })
glyph(strip, GLYPH.arrowUp, 34.6, 7.6, 13, 'rgb(205,207,207)')
text(strip, 'Make me a image of a christmas gal', 56.3, 18.6, 12, 400, 'rgb(176,178,178)')
const top = buildTopBar(stage, { title: 'Make me a image of a christmas gal', incognito: false })
const comp = buildComposer(stage)
const ov = buildOverlay(stage)

const BEATS: PresentBeats = {
  pop: 2.717, tap: 4.29, fly: 4.574, flyDur: f(320) - 4.574, exit: 6.976, exitDur: 0.46,
  // the toss as the capture drew it: frame, the gift's centre and height
  toss: ([
    [274.44, 341.7, 223.0, 38], [278, 339.5, 218.5, 37.8], [283, 334, 210, 37], [287, 321, 192, 35], [291, 291, 152, 32], [295, 242, 113, 28],
    [299, 171.5, 82.6, 25], [303, 115.6, 70.4, 23], [307, 69.3, 70.4, 22], [311, 51, 70, 21.6], [315, 43.8, 70.5, 21.6],
    [320, 43.1, 72.1, 21.6],
  ] as const).map(([n, x, y, h]) => [f(n), x, y, h] as const),
}

const show = (e: HTMLElement, on: boolean): void => {
  e.style.display = on ? 'block' : 'none'
}

function paint(t: number): void {
  const P = stepped(t, P_KEYS)
  th.root.style.transform = 'translateY(' + P.toFixed(3) + 'px)'
  const A = t < LAYOUT.B, B = t >= LAYOUT.B && t < LAYOUT.C, C = t >= LAYOUT.C && t < LAYOUT.D, D = t >= LAYOUT.D

  // A: the Creating image card, its shimmer and timer
  show(th.creating, A)
  show(th.rowsA, A)
  if (A) {
    const ph = (((t - SHIMMER.t0) % SHIMMER.period) + SHIMMER.period) % SHIMMER.period
    const cx = -SHIMMER.width / 2 + SHIMMER.speed * ph
    th.shimmer.style.transform = 'translateX(' + (cx - SHIMMER.width / 2).toFixed(3) + 'px)'
    th.creatingSecs.textContent = stepped(t, CREATING_SECS)
  }
  // A, B: the status pill (it rolls over from "working on ..." to "Creating an image" as the picture lands)
  show(th.pill, A || B)
  show(th.mark, A || B)
  th.workingSecs.textContent = stepped(t, WORKING_SECS)
  // the roll: the new line comes down from above as the old one drops out below, over four frames
  const roll = clamp((t - LAYOUT.B + 1 / 60) / (4 / 60))
  const e = 1 - Math.pow(1 - roll, 2)
  th.working.style.transform = 'translateY(' + (26 * e).toFixed(3) + 'px)'
  th.creatingAn.style.transform = 'translateY(' + (-17 * (1 - e)).toFixed(3) + 'px)'
  show(th.creatingAn, t >= LAYOUT.B - 1 / 120)
  // B: four rows, the fourth fading in
  show(th.rowsB, B)
  th.row4.style.opacity = clamp((t - LAYOUT.B + 1 / 60) / (4 / 60)).toFixed(3)
  // B, C, D: the picture card (its badges come with the end of the turn)
  show(th.card, !A)
  show(th.badges, C || D)
  show(th.bubbleC, C)
  show(th.thoughtC, C)
  show(th.bubbleD, D)
  show(th.thoughtD, D)
  show(th.reply, D)

  const sa = keyed(t, STRIP_KEYS)
  strip.style.display = sa > 0 ? 'block' : 'none'
  strip.style.opacity = sa.toFixed(3)

  // the chrome
  paintTopBar(top, t, HOP.t0, HOP.period)
  // the bar as the app draws it through the turn: the gift's blue dot from the drop (the sticker) until the row leaves, the
  // context ring's blue cap until then
  top.bar.paint({ dot: t >= BEATS.pop && t < BEATS.exit, cap: t < BEATS.pop })
  let send: SendState = 'ring', from: SendState = 'ring', mix = 1
  if (t >= SEND_TO_VOICE[0]) { from = 'send'; send = 'voice'; mix = u(t, SEND_TO_VOICE[0], SEND_TO_VOICE[1]) }
  else if (t >= STOP_TO_SEND[0]) { from = 'stop'; send = 'send'; mix = u(t, STOP_TO_SEND[0], STOP_TO_SEND[1]) }
  else if (t >= LAYOUT.D) { from = 'stop'; send = 'stop' }
  let shine = 0
  for (const s of SHINES) if (t >= s && t < s + SHINE_DUR) shine = (t - s) / SHINE_DUR
  paintComposer(comp, {
    placeholder: 'Ask superbot', typed: [], caret: false, send, from, mix,
    ring: keyed(t, RING_KEYS), ringAlpha: keyed(t, RING_ALPHA), shine, dim: dimAt(t, SEND_TO_VOICE[0] - 1 / 60),
    computer: t >= CLOUD_AT ? 'cloud' : 'desktop',
  })
  paintOverlay(ov, t, BEATS, [24 + 0.89 * 357, P + 0.277 * 357])
}

const loaded = ready(stage)
startLive({
  dur: DUR,
  posterT: 0,
  seek: async (t: number) => {
    await loaded
    paint(Math.max(0, Math.min(DUR, t)))
  },
})
`;export{e as default};