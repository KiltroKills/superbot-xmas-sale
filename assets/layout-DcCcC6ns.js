var e=`// Where things stand on the desktop cut's 1920 x 1366 stage (the desktop films' render size).
//
// The app: the TypeScript desktop sheet (ts/reward-sheet-scroll/desktop.html) fills the stage in an iframe; it fits its
// 1487 x 1058 mockup frame to the window, so one app px is APP_K stage px. The pointer, the gift link dialog and the
// dialog's numbers are in app px, drawn at APP_K like the sheet.
//
// The reward screen: the phone film's reward screen content (the 1080 square of the gift films, CLAIM / GIFT,
// "Tap to Continue!", BONUS GIFT!) laid out in the phone film's own 1080 px wide space, scaled RS_K = 0.8 (the square
// 864 px) and centred: horizontally on the stage, vertically as one group from the square's top to the foot of
// "Tap to Continue!", so every spacing is the phone film's times 0.8.

export type Point = [x: number, y: number]

export const STAGE_W = 1920, STAGE_H = 1366
export const APP_W = 1487, APP_H = 1058
/** One desktop app px in stage px: the sheet's own fit, min(1920 / 1487, 1366 / 1058). */
export const APP_K = Math.min(STAGE_W / APP_W, STAGE_H / APP_H)

// ---- the phone film's reward screen, in its own px (src/ts-films/claim-flow/index.ts) ----------------------------
export const SQ_TOP = 420                 // the gift films' 1080 square: x 0, y 420
export const BTN_Y = SQ_TOP + 958         // the films' button line (their CLAIM_Y / GIFT row): CLAIM and GIFT are centred on it
export const CONT_Y = BTN_Y + 59 + 44     // the top of "Tap to Continue!" under GIFT
export const CONT_H = 54                  // its line (54 px, line-height 1)
// ---- placed on the stage ------------------------------------------------------------------------------------------
export const RS_K = 0.8
export const RS_X = (STAGE_W - 1080 * RS_K) / 2                                       // 528
export const RS_Y = (STAGE_H - RS_K * (CONT_Y + CONT_H - SQ_TOP)) / 2 - RS_K * SQ_TOP    // -99: the square's top at 237
/** A point of the phone film's reward screen, on the stage. */
export const rs = (x: number, y: number): Point => [RS_X + RS_K * x, RS_Y + RS_K * y]

// ---- the gift link dialog (app px), centred on the stage --------------------------------------------------------
export const DLG_W = 640, DLG_H = 296          // ts/claim-flow/desktop.html lays its insides out in these px (#dlg)
export const DLG_PAD = 32
export const DLG_X_SIZE = 36, DLG_X_INSET = 16    // the round close X, 16 px in from the top right corner (the sheet's #close)
export const DLG_BTN_Y = 216, DLG_BTN_H = 48, DLG_BTN_GAP = 12
export const DLG_BTN_W = (DLG_W - 2 * DLG_PAD - DLG_BTN_GAP) / 2
/** The dialog's box on the stage before its scale (its layout box, app px, centred so APP_K about its middle centres it). */
export const DLG_LEFT = STAGE_W / 2 - DLG_W / 2, DLG_TOP = STAGE_H / 2 - DLG_H / 2
/** A point of the dialog (app px from its top left) on the stage, at its full size. */
export const dlg = (x: number, y: number): Point => [STAGE_W / 2 + APP_K * (x - DLG_W / 2), STAGE_H / 2 + APP_K * (y - DLG_H / 2)]
`;export{e as default};