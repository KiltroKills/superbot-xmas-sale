var e=`// The desktop app's arrow pointer (the SVG and drop shadow of ts/present-collect-desktop/index.html's #ptr and the
// desktop sheet's, at the app's scale): it glides between its targets on soft arcs (present-collect-desktop's glide(): an
// ease in-out along a quadratic arc), arrives and clicks at the phone film's times (timeline.ts), dips a little on each
// click and leaves the phone film's ring where it clicked. It never leaves the window: between the beats it rests beside
// the reward screen's square, and the loop starts and ends with it resting on the sheet at the same spot (on Day 7's card, near its last click).

import { type Point } from './layout.ts'
import {
  clamp01, CLICKS, inOut, T_CLAIM2, T_COPY, T_GIFT, T_P1_AT, T_P2_AT, T_P2_IN, T_P3_AT, T_P3_IN, T_P4_AT, T_P4_IN,
  T_P5_AT, T_P6_AT, T_P7_AT, T_TAPBOX, T_TC, T_X,
} from './timeline.ts'

/** Where the pointer goes, in stage px (each the arrow's tip). */
export interface Targets {
  /** Its rest on the sheet, where the loop starts and ends. */
  readonly rest: Point
  /** Day 1's CLAIM on the sheet, right of its label. */
  readonly claim1: Point
  /** The gift box ("Tap to open!"). */
  readonly box: Point
  /** Beside the square, out of the films' way while they play. */
  readonly aside: Point
  /** CLAIM under the win, then GIFT under the bonus (one place: the films' button line). */
  readonly button: Point
  /** COPY and the X of the gift link dialog. */
  readonly copy: Point
  readonly close: Point
  /** "Tap to Continue!". */
  readonly cont: Point
}

/** A key: the pointer is at \`at\` at time t; the glide into it bows by \`bow\` of its length (signed, to its left). */
type Key = readonly [t: number, at: Point, bow: number]

function keys(P: Targets): Key[] {
  return [
    [0, P.rest, 0],
    [T_P1_AT, P.claim1, 0.14], [T_P2_IN, P.claim1, 0],                       // onto Day 1's CLAIM; the click at 0.66
    [T_P2_AT, P.box, -0.12], [T_TAPBOX + 0.06, P.box, 0],                    // onto the box as it hops; the click
    [T_TAPBOX + 0.75, P.aside, 0.1], [T_P3_IN(), P.aside, 0],                // aside while the roll plays
    [T_P3_AT(), P.button, -0.1], [T_CLAIM2() + 0.14, P.button, 0],           // onto CLAIM; the click
    [T_CLAIM2() + 0.84, P.aside, 0.1], [T_P4_IN(), P.aside, 0],              // aside while the bonus opens
    [T_P4_AT(), P.button, -0.1], [T_GIFT() + 0.18, P.button, 0],             // onto GIFT; the click opens the gift link
    [T_P5_AT(), P.copy, 0.12], [T_COPY() + 0.16, P.copy, 0],                 // onto COPY; the click
    [T_P6_AT(), P.close, -0.12], [T_X() + 0.14, P.close, 0],                 // onto the X; the click closes the dialog
    [T_P7_AT(), P.cont, 0.12], [T_TC() + 0.14, P.cont, 0],                   // onto "Tap to Continue!"; the click
    [T_TC() + 0.9, P.rest, -0.12],                                           // back to its rest on the sheet as the screen goes
  ]
}

/** A glide from a to b on a soft arc (present-collect-desktop's): eased in and out along a quadratic curve whose
 *  control point stands bow px to the left of the chord's middle. */
function glide(a: Point, b: Point, x: number, bow: number): Point {
  const e = inOut(clamp01(x))
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1
  const cx = mx - (dy / L) * bow, cy = my + (dx / L) * bow
  const q = 1 - e
  return [q * q * a[0] + 2 * q * e * cx + e * e * b[0], q * q * a[1] + 2 * q * e * cy + e * e * b[1]]
}

export function pointerAt(t: number, P: Targets): Point {
  const K = keys(P)
  if (t <= K[0][0]) return K[0][1]
  for (let i = 1; i < K.length; i++) {
    const [t1, b, bow] = K[i]
    if (t > t1) continue
    const [t0, a] = K[i - 1]
    return glide(a, b, (t - t0) / (t1 - t0), bow * Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  return K[K.length - 1][1]
}

/** A decaying bump (present-collect-desktop's): 0 at tau = 0, up and back, gone by about 0.4 s. */
const bump = (tau: number, w: number, damp: number): number => (tau <= 0 ? 0 : Math.exp(-damp * tau) * Math.sin(w * tau))

/** The click's dip: the pointer's scale, 1 at rest, a little under it just after each click. */
export function clickScale(t: number): number {
  let p = 0
  for (const tc of CLICKS()) p = Math.max(p, bump(t - tc, 16, 10))
  return 1 - 0.16 * p
}

/** The phone film's ring: opacity and growth (0 to 1) of the ring the latest click left, and where it was left. */
export function ringAt(t: number, P: Targets): { a: number; u: number; at: Point } {
  let a = 0, u = 0, at: Point = P.rest
  for (const tc of CLICKS()) {
    const v = (t - tc) / 0.42
    if (v > 0 && v < 1) { a = 0.6 * (1 - v); u = v; at = pointerAt(tc, P) }
  }
  return { a, u, at }
}

`;export{e as default};