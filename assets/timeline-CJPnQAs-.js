var e=`// The desktop cut's clock: the phone claim flow's time map (src/ts-films/claim-flow/index.ts), constant for constant and
// function for function, so every beat of the desktop cut lands at the phone film's time. That file is a page script
// (it starts its own film when it loads), so its time map is copied here rather than imported; change one, change both.
// Only the arrow pointer's travel between the beats is the desktop cut's own (pointer.ts).

export const FPS = 60
export const fr = (n: number): number => n / FPS

// Home: the desktop reward sheet at rest; the pointer clicks Day 1's CLAIM.
export const T_P1_IN = 0.0, T_P1_AT = 0.55, T_CLAIM1 = 0.66
export const T_OPEN = 0.80                // the reward screen comes up over the sheet (the phone's slide; here a fade to black)
export const T_BOX_IN = 1.00              // the gift box springs in (the roll film held on its closed box)
export const T_TAPTXT = 1.25
export const ROLL_OFF = fr(70)            // roll film time = t - ROLL_OFF once clicked: whole frames, so its ticks stay on frame starts
export const T_TAPBOX = 0.83 + ROLL_OFF   // the box is clicked: its third hop, the charge, the pop (roll film 1.40)
export const T_HOPS = T_TAPBOX - 0.53     // the box hops once, waiting (roll film 0.47 -> 0.81), the click 0.19 s after it
export const T_P2_IN = 1.15, T_P2_AT = 1.84
/** The roll lands (set from the roll film's own FILM.T_LAND at load: 5.25 s on its clock). */
export let T_WIN = 5.25 + ROLL_OFF
export function setLanding(tLand: number): void { T_WIN = tLand + ROLL_OFF }
// the win holds HOLD s (the roll film's ?hold=, its exit then); CLAIM comes up where the films say "Tap to Continue!",
// the click lands 0.12 s before the pile starts to go; the camera pushes in slowly on the win meanwhile
export const HOLD = 1.7
export const T_CLAIM_BTN = (): number => T_WIN + 0.5
export const T_CLAIM2 = (): number => T_WIN + HOLD - 0.12
export const T_P3_IN = (): number => T_CLAIM2() - 0.95, T_P3_AT = (): number => T_CLAIM2() - 0.30
export const ROLL_HOLD = (): number => T_WIN - ROLL_OFF + HOLD + 0.45    // never as far as the roll film's next box (its exit + 0.5)
// The bonus: a second gift box pops straight open into +5 Videos under a BONUS GIFT! ribbon.
export const T_RIB = (): number => T_CLAIM2() + 0.36             // as the pile and CLAIMED go
export const T_BOX2_IN = (): number => T_CLAIM2() + 0.46
export const BON_OFF = (): number => Math.round((T_CLAIM2() - 0.01) * FPS) / FPS   // bonus film time = t - BON_OFF from its third hop (whole frames)
export const T_B_PLAY = (): number => 0.81 + BON_OFF()
export const T_GIFT_BTN = (): number => 3.00 + BON_OFF()           // just after +5 lands, where the film would say "Tap to Continue!"
export const T_CONT = (): number => T_GIFT_BTN() + 0.22         // "Tap to Continue!" under GIFT, as the gift films say it
export const T_P4_IN = (): number => T_GIFT_BTN() + 0.22, T_P4_AT = (): number => T_GIFT_BTN() + 0.86, T_GIFT = (): number => T_GIFT_BTN() + 0.99
export const T_SHEET = (): number => T_GIFT() + 0.12              // the gift link opens (the phone's sheet; here the dialog)
export const T_P5_AT = (): number => T_SHEET() + 0.80, T_COPY = (): number => T_SHEET() + 0.93
export const T_P6_AT = (): number => T_COPY() + 0.85, T_X = (): number => T_COPY() + 0.98
export const T_SHEET_OUT = (): number => T_X() + 0.08             // the X closes the gift link only, on a fade, back on BONUS GIFT!
export const T_P7_AT = (): number => T_X() + 0.85, T_TC = (): number => T_X() + 0.98   // the click on "Tap to Continue!"
export const T_CLOSE = (): number => T_TC() + 0.08                // the reward screen fades out (its content, then its black): back on the sheet
export const BONUS_EXIT = 30                                // the bonus film's ?exit=: its +5 Videos floats on until the reward screen goes
/** The tail on the sheet after the reward screen goes, as the phone film's (its DUR = T_CLOSE() + 1.75). */
export const TAIL = 1.75
/** The film's length: the phone film's end beat (16.81 s with the roll's own landing). */
export const filmDur = (): number => T_CLOSE() + TAIL
/** The poster: BONUS GIFT!, +5 Videos settled, GIFT and "Tap to Continue!" under it (the phone film's poster time). */
export const POSTER_T = 11.5
/** Every click, in order: Day 1's CLAIM, the gift box, CLAIM under the win, GIFT, COPY, the X, "Tap to Continue!". */
export const CLICKS = (): number[] => [T_CLAIM1, T_TAPBOX - 0.06, T_CLAIM2(), T_GIFT(), T_COPY(), T_X(), T_TC()]

// ---- the phone film's helpers ------------------------------------------------------------------------------------
export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
export const smooth = (e0: number, e1: number, x: number): number => { const u = clamp01((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u) }
export const inOut = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
/** A press on a control at tp: in over 0.08 s, held 0.04 s, let go over about 0.1 s (the tint the buttons take). */
export const press = (t: number, tp: number): number => (t < tp ? 0 : t < tp + 0.08 ? (t - tp) / 0.08 : t < tp + 0.12 ? 1 : Math.exp(-(t - tp - 0.12) / 0.06))
`;export{e as default};