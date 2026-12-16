var e=`// The poem film's timeline: when the app did what, read off the capture frame by frame (frame n of the MP4 is the
// instant n / 60 s). Before the send the capture ran on the page's real clock (its keystrokes land where they fell);
// from the send on it ran on a virtual clock, and the thread's scroll is the app's own, on whole device pixels.

import type { Key } from '../chrome.ts'

export const FPS = 60
/** Frame n's instant (s). */
export const f = (n: number): number => n / FPS
function frames<T>(keys: readonly (readonly [number, T])[]): Key<T>[] {
  return keys.map(([n, v]) => [f(n), v] as const)
}

/** The message as typed, key by key: the frame each character lands in. The field wraps at "chris". */
export const MESSAGE = 'Write me a short christmas poem'
export const KEY_FRAMES: readonly number[] = [
  60, 64, 68, 74, 80, 86, 94, 98, 104, 112, 117, 125, 129, 135, 141, 145, 149, 157, 163, 167, 173, 179, 185, 189, 193,
  197, 203, 212, 216, 222, 228,
]
/** Where the field wraps: the first line holds this many characters ("Write me a short"). */
export const WRAP_AT = 16

/** The composer: the tap that focuses it, the caret from then, the send. */
export const TAP = { t: 0.45, x: 168.75, y: 630.1 } as const
export const CARET_ON = f(28)
export const SEND = f(259)
/** The blue button: voice, then send with the first key (it dims as it changes), stop at the send, send again as the
 *  answer ends, then voice. */
export const VOICE_TO_SEND = [f(60), f(64)] as const
export const SEND_TO_STOP = [f(259), f(265)] as const
export const STOP_TO_SEND = [f(456.5), f(461)] as const
export const SEND_TO_VOICE = [f(468), f(474)] as const
export const SHINES: readonly number[] = [4.637, 7.2]
/** The computer chip: the cloud, the desktop from the send until the turn homes on the cloud computer. */
export const DESKTOP_FROM = f(259)
export const CLOUD_FROM = f(380)
/** The top bar gift's hops (the capture's real clock before the send, its virtual one after). */
export const HOPS: readonly number[] = [-0.333, f(99.4), f(219.4), f(718.4)]

/** The thread's scroll: the finished thread's offset on screen (CSS px), [frame, offset], each held to the next. */
export const S_KEYS: readonly Key<number>[] = frames<number>([[259, 452], [262, 449], [264, 446], [266, 443.1], [267, 442.3], [268, 441.2], [269, 440.8], [270, 440.825], [271, 439.325], [272, 438.95], [274, 438.575], [277, 438.2], [278, 437.075], [282, 436.7], [354, 434.825], [360, 412.7], [363, 392.825], [364, 372.95], [366, 352.7], [369, 332.825], [372, 312.95], [375, 437.825], [379, 379.7], [382, 350.825], [384, 321.95], [385, 275.825], [387, 252.95], [391, 229.875], [394, 183.75], [397, 138], [400, 114.75], [403, 46.125], [407, 22.875], [409, 0], [415, 22.125], [416, 19.125], [417, 16.125], [418, 13.875], [419, 12], [420, 10.125], [421, 7.875], [422, 7.125], [423, 6], [424, 4.875], [425, 4.125], [426, 3], [428, 1.875], [431, 1.125], [438, 0]])
/** The message, "Today" and the pill come in together, fading up as they rise. */
export const IN_KEYS: readonly Key<number>[] = frames<number>([
  [261, 0], [262, 0.01], [263, 0.07], [264, 0.17], [265, 0.29], [266, 0.55], [267, 0.65], [268, 0.73], [269, 0.8],
  [270, 0.86], [272, 0.91], [274, 0.94], [276, 0.97], [280, 1],
])

/** The thinking pill: its seconds tick, it opens to the full width, the thinking streams in, the pill folds away. */
export const PILL_1S = f(314)
export const PILL_WIDE = f(351)
export const PILL_TALLER = f(354)
export const PILL_NO_SECS = f(374)
export const ANSWER = f(375)
/** Words of the thinking shown by frame (cumulative), and of the poem. Between two keys the words come in evenly. */
export const THINK_WORDS: readonly Key<number>[] = frames<number>([[359, 0], [360, 3], [363, 13], [364, 14], [366, 20], [369, 26], [372, 31], [374, 33]])
export const POEM_WORDS: readonly Key<number>[] = frames<number>([
  [374, 0], [375, 1], [377, 4], [379, 12], [381, 17], [382, 21], [384, 26], [385, 29], [387, 33], [389, 38], [391, 44],
  [394, 54], [397, 63], [400, 70], [403, 80], [406, 88], [407, 92], [408, 95], [409, 97], [410, 102], [412, 103],
])
/** A word fades up over this long once it is shown, from a quarter of its colour. */
export const WORD_FADE = 0.1
`;export{e as default};