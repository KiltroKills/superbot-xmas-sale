var e=`// The gift link, as a desktop dialog in place of the phone film's bottom sheet: the desktop app's panel grammar (the
// sheet's #141415 fill, 16 px corners, a 1 px #2a2a2e hairline, its round dark close X at the top right) holding the
// phone sheet's words and controls (the title, the link in the invite row's dashed field, a filled COPY and an
// outlined SHARE), 640 app px wide, centred on the window over the phone film's 62% scrim. It opens at the phone
// film's T_SHEET on the snappy spring (scale 0.96 to 1 and a fade), COPY reads COPIED once clicked, and the X closes
// only it at T_SHEET_OUT, on a fade settling back to 0.96: back on BONUS GIFT!.

import { PRESETS, spring } from '../../runtime/motion.ts'
import { APP_K, DLG_H, DLG_LEFT, DLG_TOP, DLG_W } from './layout.ts'
import { clamp01, press, smooth, T_COPY, T_SHEET, T_SHEET_OUT, T_X } from './timeline.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T

/** Places the dialog's layout box (app px) so its scale about its middle centres it on the stage. */
export function placeDialog(): void {
  const d = $('dlg')
  d.style.left = DLG_LEFT + 'px'; d.style.top = DLG_TOP + 'px'
  d.style.width = DLG_W + 'px'; d.style.height = DLG_H + 'px'
}

export function paintDialog(t: number): void {
  const o = spring(t - T_SHEET(), PRESETS.snappy.k, PRESETS.snappy.d), c = smooth(T_SHEET_OUT(), T_SHEET_OUT() + 0.22, t)
  const d = $('dlg')
  const on = t > T_SHEET() && c < 1
  d.style.visibility = on ? 'visible' : 'hidden'
  d.style.opacity = (clamp01(o) * (1 - c)).toFixed(4)
  d.style.transform = 'scale(' + (APP_K * (0.96 + 0.04 * o) * (1 - 0.04 * c)).toFixed(5) + ')'
  $('scrim').style.opacity = String(0.62 * smooth(T_SHEET(), T_SHEET() + 0.25, t) * (1 - smooth(T_SHEET_OUT(), T_SHEET_OUT() + 0.25, t)))
  // COPY: the click tints it, then it reads COPIED (no toast, no flash on the field: the owner's calls on the phone)
  const pc = press(t, T_COPY()), copied = t >= T_COPY() + 0.06
  const cb = $('dlCopy')
  const v = Math.round(255 - 34 * pc)
  cb.style.background = 'rgb(' + v + ',' + v + ',' + v + ')'
  const want = copied ? 'copied' : 'copy'
  if (cb.dataset.s !== want) { cb.textContent = copied ? 'COPIED' : 'COPY'; cb.dataset.s = want }
  // the X lights a little under its click
  const px = press(t, T_X())
  $('dlX').style.background = 'rgb(' + Math.round(26 + 40 * px) + ',' + Math.round(26 + 40 * px) + ',' + Math.round(28 + 44 * px) + ')'
}
`;export{e as default};