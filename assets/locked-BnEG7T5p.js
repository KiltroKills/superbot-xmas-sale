var e=`// A locked day of the What's inside cut, as the owner's image 2 draws Day #2: the day's gift grey (the tier art through a CSS
// filter, .gift.grey), a white padlock with a dark keyhole on its front, and under it a dark pill with a hairline holding a
// clock (a white ring round a filled wedge) and the time left, lowercase: "23h 59m" on Day 2, "1d 23h 59m" on Day 3, and
// so on. The time is static: its minutes would not change in a 16.4 s film.

import { LOCKED } from './layout.ts'

/** The time left on locked day n (2-10): a day more for every day after Day 2. */
export function timeLeft(n: number): string {
  return (n >= 3 ? n - 2 + 'd ' : '') + '23h 59m'
}

/** The padlock (mockup px, LOCKED.lockW x LOCKED.lockH body), drawn on the gift's front: a white body with soft corners,
 *  its shackle above it and a keyhole (a dot over a short rounded slot). The box is the body; the shackle overflows above. */
export function padlockSvg(): string {
  const w = LOCKED.lockW, h = LOCKED.lockH, cx = w / 2
  const r = 8.3, legTop = -3.5, stroke = 4.6
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true" style="display:block;overflow:visible">' +
    '<path d="M' + (cx - r) + ' 2V' + legTop + 'a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0V2" fill="none" stroke="#EDEDED" stroke-width="' + stroke + '"/>' +
    '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="4.2" fill="#EDEDED"/>' +
    '<circle cx="' + cx + '" cy="11.2" r="3.3" fill="#121212"/>' +
    '<rect x="' + (cx - 1.7) + '" y="11.6" width="3.4" height="7.2" rx="1.7" fill="#121212"/>' +
    '</svg>'
}

/** The pill's clock: a white ring and, inside it, a wedge filled from twelve o'clock round to about four. */
export function clockSvg(): string {
  const d = LOCKED.clockD, c = d / 2, ring = 3.1, rr = c - ring / 2, rw = c - ring
  const a = (125 * Math.PI) / 180
  const ex = (c + rw * Math.sin(a)).toFixed(2), ey = (c - rw * Math.cos(a)).toFixed(2)
  return '<svg viewBox="0 0 ' + d + ' ' + d + '" width="' + d + '" height="' + d + '" aria-hidden="true">' +
    '<circle cx="' + c + '" cy="' + c + '" r="' + rr + '" fill="none" stroke="#F2F2F2" stroke-width="' + ring + '"/>' +
    '<path d="M' + c + ' ' + c + 'V' + (c - rw) + 'A' + rw + ' ' + rw + ' 0 0 1 ' + ex + ' ' + ey + 'Z" fill="#D9D9D9"/>' +
    '</svg>'
}
`;export{e as default};