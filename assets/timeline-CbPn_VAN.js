var e=`// The picture film's timeline: when the app did what, read off the capture frame by frame (frame n of the MP4 is the
// instant n / 60 s). The thread's scroll is the app's own: it lands on whole device pixels (3/8 CSS px), and after
// each layout change it eases back to the bottom over a third of a second in uneven steps, so its place is kept here
// as the capture painted it, frame by frame, and read as a stepped function of time.

import type { Key } from '../chrome.ts'

export const FPS = 60
/** Frame n's instant (s). */
export const f = (n: number): number => n / FPS

/** The frames each layout of the thread first shows in (thread.ts). */
export const LAYOUT = { B: f(133), C: f(183), D: f(224) } as const

/** The picture's top edge on screen (CSS px): [frame, place], each held until the next. */
const P_FRAMES: readonly (readonly [number, number])[] = [
  [0, -6.074],
  // B: a row under the status pill goes (the content shrinks by 22 px), then the list eases back down to its end
  [140, 16.051], [141, 13.051], [142, 10.052], [143, 8.176], [144, 5.926], [145, 4.051], [146, 1.051], [147, -0.074],
  [148, -0.824], [149, -1.949], [151, -3.074], [153, -3.824], [156, -4.949], [162, -6.074],
  // C: the turn ends, the rows fold into one line above the card, the message comes back above it
  [183, 148.132], [190, 171.007], [191, 168.007], [192, 165.007], [193, 162.007], [194, 157.882], [195, 157.132],
  [196, 156.006], [197, 154.132], [199, 153.006], [200, 151.882], [201, 151.132], [203, 150.007], [207, 148.882],
  [213, 148.132],
  // D: the reply arrives under the card
  [224, 124.14], [225, 133.882], [226, 130.882], [227, 130.132], [228, 129.007], [230, 127.882], [231, 127.132],
  [233, 126.007], [236, 124.882], [242, 124.132],
]
export const P_KEYS: readonly Key<number>[] = P_FRAMES.map(([n, v]) => [f(n), v] as const)

/** The pinned prompt under the top bar ("↑ Make me a image of a christmas gal"): its opacity, which follows the
 *  message in and out of view. Linear between the frames given. */
export const STRIP_KEYS: readonly Key<number>[] = ([
  [147, 0], [148, 0.41], [149, 0.62], [150, 0.72], [151, 0.8], [152, 0.89], [153, 0.93], [154, 0.94], [155, 0.98], [156, 1],
  [198, 1], [199, 0.59], [200, 0.35], [201, 0.16], [202, 0.09], [203, 0.01], [204, 0],
  [224, 0], [225, 0.07], [226, 0.57], [227, 0.57], [228, 0.32], [229, 0.13], [230, 0.03], [231, 0.02], [232, 0],
  [238, 0], [239, 0.33], [240, 0.48], [241, 0.42], [242, 0.07], [243, 0],
] as const).map(([n, v]) => [f(n), v] as const)

/** "Creating image Ns" and the status pill's "· Ns": the frames each second ticks over. */
export const CREATING_SECS: readonly Key<string>[] = [[0, '3s'], [f(13), '4s'], [f(72), '5s'], [f(131), '6s']]
export const WORKING_SECS: readonly Key<string>[] = [[0, '4s'], [f(43), '5s'], [f(102), '6s']]

/** The Creating image card's shimmer: a 176 px band of light crossing the 357 px card every 1.38 s at 388 px/s. */
export const SHIMMER = { period: 1.38, speed: 388, t0: 0.142, width: 176 } as const

/** The stop button: its ring's progress (0 - 1 of the way round, from the top centre), the ring fading at the end
 *  of the turn, the shine crossing it; then stop turns to send, and send to the voice button. */
export const RING_KEYS: readonly Key<number>[] = [[0, 0.385], [f(133), 0.385], [f(134), 0.555]]
export const RING_ALPHA: readonly Key<number>[] = ([[224, 1], [225, 0.95], [226, 0.75], [227, 0.5], [228, 0.28], [229, 0.12], [230, 0]] as const).map(([n, v]) => [f(n), v] as const)
export const SHINES: readonly number[] = [-0.05, 2.7] // each sweep's start (s); a sweep lasts 0.8 s
export const SHINE_DUR = 0.8
export const STOP_TO_SEND = [f(305.5), f(311)] as const
export const SEND_TO_VOICE = [f(318.5), f(322)] as const

/** The computer chip: the desktop until the turn homes on the cloud computer. */
export const CLOUD_AT = f(185)

/** The top bar gift's hops: the first at 1.033 s, then every 1.961 s. */
export const HOP = { t0: f(62), period: 1.961 } as const
`;export{e as default};