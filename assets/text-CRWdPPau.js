var e=`// The phone poem collect film, in TypeScript (the App films tab's "Collecting a present, poem",
// public/screens/superbot-xmas-holly-text.mp4: 13.833 s, 830 frames, 1080 x 1920, 60 fps).
//
// The MP4 is a capture of the real superbot phone app replaying a recorded dev-backend turn: "Ask anything" in the
// composer, a tap, "Write me a short christmas poem" typed key by key (the composer growing to two lines), the send, the
// message under "Today", "Thinking" with the thinking streaming in, then the poem streaming in as the thread scrolls,
// with the present sticker, the presents row and the top bar's gift drawn in. Here the phone screen is rebuilt in
// HTML/CSS/SVG at the capture's 405 x 720 CSS px (chrome.ts: the top bar, the composer, the present overlay, shared with
// the picture film; text/thread.ts: the thread) and every motion is a pure function of time (text/timeline.ts).
//
// The beats (s): the tap 0.450; the first key 1.000; the field wraps 2.983; the send 4.317; the thinking opens 5.850;
// the poem starts 6.250 and is all in 6.867; the sticker pops onto it 7.120; the tap 8.655; the presents row drops
// and the present is tossed up 8.941; it lands in the first slot, 0/5 turning 1/5, 9.700; the row rises away 11.343.

import { fitStage, startLive } from '../runtime/player.ts'
import {
  buildComposer, buildOverlay, buildTopBar, buildTouch, clamp, dimAt, installStyles, keyed, paintComposer, paintOverlay,
  paintTopBarHops, paintTouch, px, ready, stepped, u, type ComposerState, type PresentBeats, type SendState,
} from './chrome.ts'
import { buildThread, PILL, STICKER_AT, type Word } from './text/thread.ts'
import {
  ANSWER, CARET_ON, CLOUD_FROM, DESKTOP_FROM, f, HOPS, IN_KEYS, KEY_FRAMES, MESSAGE, PILL_1S, PILL_NO_SECS, PILL_TALLER,
  PILL_WIDE, POEM_WORDS, S_KEYS, SEND, SEND_TO_STOP, SEND_TO_VOICE, SHINES, STOP_TO_SEND, TAP, THINK_WORDS,
  VOICE_TO_SEND, WORD_FADE, WRAP_AT,
} from './text/timeline.ts'

/** The film's length: the MP4 is 830 frames at 60 fps. */
const DUR = 13.8333

installStyles()
const stage = document.getElementById('stage') as HTMLDivElement
fitStage(stage, 405, 720)

const th = buildThread(stage)
const top = buildTopBar(stage, { title: 'New chat', incognito: true })
/** The chat's title as the app writes it: "New chat", the message from the send, then the answer's first line, which the app
 *  names the chat after once the turn is done (between the before frames at 7.3 s and 8.8 s; here at 8.0 s). */
const TITLE_AT = 8.0
const POEM_TITLE = 'The house goes quiet an hour before dawn,'
const comp = buildComposer(stage)
const ov = buildOverlay(stage)
const touch = buildTouch(stage)

const BEATS: PresentBeats = {
  pop: 7.12, tap: 8.655, fly: 8.941, flyDur: f(582) - 8.941, exit: 11.343, exitDur: 0.46,
  // the toss as the capture drew it: frame, the gift's centre and height
  toss: ([
    [536.46, 202.5, 341, 38], [545, 197, 323, 37], [550, 190, 277, 34], [555, 171.5, 191, 30], [560, 131, 109, 26],
    [565, 87.6, 73, 23], [570, 54.7, 69, 22], [575, 47.4, 69, 21.6], [580, 43.8, 70, 21.6], [582, 43.1, 72.1, 21.6],
  ] as const).map(([n, x, y, h]) => [f(n), x, y, h] as const),
}

/** How many words of a stream show at t (between two keys they come in evenly), and when word i first showed. */
function shownAt(keys: readonly (readonly [number, number])[], i: number): number {
  for (let k = 1; k < keys.length; k++) {
    const [t0, n0] = keys[k - 1], [t1, n1] = keys[k]
    if (i < n1) return n1 === n0 ? t1 : t0 + ((t1 - t0) * (i - n0 + 1)) / (n1 - n0)
  }
  return Infinity
}
/** Paints streamed words: hidden until shown, then fading up from a quarter of their colour. */
function paintWords(words: readonly Word[], keys: readonly (readonly [number, number])[], t: number): number {
  let shown = 0
  for (const w of words) {
    const at = shownAt(keys, w.n)
    if (t + 1e-6 < at) w.el.style.opacity = '0'
    else {
      shown = Math.max(shown, w.n + 1)
      w.el.style.opacity = (0.25 + 0.75 * clamp((t - at) / WORD_FADE)).toFixed(3)
    }
  }
  return shown
}

function paint(t: number): void {
  // ---- the thread
  const S = stepped(t, S_KEYS)
  th.root.style.transform = 'translateY(' + S.toFixed(3) + 'px)'
  th.root.style.opacity = keyed(t, IN_KEYS).toFixed(3)
  th.root.style.display = t >= SEND ? 'block' : 'none'
  const answer = t >= ANSWER
  // the pill: closed, wide, opening line by line as the thinking streams; gone when the answer starts
  th.pill.style.display = answer ? 'none' : 'block'
  th.mark.style.display = answer ? 'none' : 'block'
  if (!answer) {
    const wide = t >= PILL_WIDE
    const shown = paintWords(th.thinkWords, THINK_WORDS, t)
    const lines = shown === 0 ? 0 : shown <= 7 ? 1 : shown <= 13 ? 2 : shown <= 19 ? 3 : shown <= 25 ? 4 : shown <= 30 ? 5 : 6
    const h = lines ? 61.5 + 19.95 * (lines - 1) : t >= PILL_TALLER ? 39.4 : PILL.h
    th.pill.style.width = px(wide ? PILL.wide : PILL.narrow)
    th.pill.style.height = px(h)
    th.pillSb.style.transform = 'translateX(' + px(wide ? 231.4 - 107.6 : 0) + ')'
    th.pillSecs.textContent = t >= PILL_NO_SECS ? '' : t >= PILL_1S ? '· 1s' : '· 0s'
    th.mark.style.transform = 'translateY(' + px(PILL.top + h / 2 - 10.15) + ')'
  }
  th.thought.style.display = answer ? 'block' : 'none'
  paintWords(th.poemWords, POEM_WORDS, t)

  // ---- the chrome
  paintTopBarHops(top, t, HOPS)
  // the bar as the app draws it: incognito until the send, the title, the gift's blue dot from the drop (the sticker) until
  // the row leaves, the context ring's blue cap until then
  top.bar.paint({ title: t < SEND ? 'New chat' : t < TITLE_AT ? MESSAGE : POEM_TITLE, incognito: t < SEND, dot: t >= BEATS.pop && t < BEATS.exit, cap: t < BEATS.pop })
  const keys = KEY_FRAMES.filter((n) => t + 1e-6 >= f(n)).length
  const typed = t >= SEND ? '' : MESSAGE.slice(0, keys)
  const lines: string[] = typed.length > WRAP_AT + 1 ? [typed.slice(0, WRAP_AT), typed.slice(WRAP_AT + 1)] : typed ? [typed] : []
  let send: SendState = 'voice', from: SendState = 'voice', mix = 1, dim = 0
  if (t >= SEND_TO_VOICE[0]) { from = 'send'; send = 'voice'; mix = u(t, SEND_TO_VOICE[0], SEND_TO_VOICE[1]); dim = dimAt(t, SEND_TO_VOICE[0]) }
  else if (t >= STOP_TO_SEND[0]) { from = 'stop'; send = 'send'; mix = u(t, STOP_TO_SEND[0], STOP_TO_SEND[1]) }
  else if (t >= SEND_TO_STOP[0]) { from = 'send'; send = 'stop'; mix = u(t, SEND_TO_STOP[0], SEND_TO_STOP[1]) }
  else if (t >= VOICE_TO_SEND[0]) { from = 'voice'; send = 'send'; mix = u(t, VOICE_TO_SEND[0], VOICE_TO_SEND[1]); dim = dimAt(t, VOICE_TO_SEND[0]) }
  let shine = 0
  for (const s of SHINES) if (t >= s && t < s + 0.8) shine = (t - s) / 0.8
  const state: ComposerState = {
    placeholder: t >= SEND ? 'Ask superbot' : 'Ask anything',
    typed: lines,
    caret: t >= CARET_ON && t < SEND,
    send, from, mix, ring: 0, ringAlpha: 0, shine, dim,
    computer: t >= DESKTOP_FROM && t < CLOUD_FROM ? 'desktop' : 'cloud',
  }
  paintComposer(comp, state)
  // the taps on the composer: the field, then Send
  if (t < SEND) paintTouch(touch, t, TAP.t, TAP.x, TAP.y)
  else paintTouch(touch, t, SEND, 355, 630)

  paintOverlay(ov, t, BEATS, [STICKER_AT[0], STICKER_AT[1] + S])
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