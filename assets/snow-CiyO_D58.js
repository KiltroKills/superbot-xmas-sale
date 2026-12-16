var e=`// The winter scene's snowfall, in TypeScript: films/reward-sheet-scroll/winter-scene/snow.html's script, line for line.
//
// The snowfall laid over the generated winter scene (screen-blended, so a flake's brightness is its opacity): the
// owner, 2026-12-15, "tone down the snowfall: less rate, slower and more semi-transparent". About 24 soft flakes in
// view at once, falling 12-30 px/s with a slow sway, 30-55% opacity at the core, each living 5 or 10 s with a fade in
// and out, so the 10 s film loops seamlessly. Drawn at the scene's 1518 x 452 on black, as compose.sh renders it;
// index.ts lays the canvas over the scene loop with mix-blend-mode: screen.

const DUR = 10, W = 1518, H = 452, N = 30

/** One flake's fixed traits (its place is re-drawn from the hash each lifetime). */
interface Flake {
  /** lifetime (s), a divisor of the loop */
  readonly L: number
  /** phase (s) */
  readonly p: number
  /** px/s down */
  readonly v: number
  /** radius (px) */
  readonly r: number
  /** peak opacity */
  readonly a: number
  /** sway amplitude (px) */
  readonly sw: number
  /** sways per loop */
  readonly sk: number
  /** sway phase (rad) */
  readonly sp: number
  readonly big: boolean
}

const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const flakes: readonly Flake[] = Array.from({ length: N }, (_, i): Flake => {
  const big = i % 6 === 0
  return {
    L: i % 3 === 0 ? 5 : 10,                 // lifetime, a divisor of the loop
    p: hash(i + 0.5) * 10,                   // phase
    v: big ? 22 + 8 * hash(i + 3.1) : 12 + 12 * hash(i + 3.1),     // px/s down
    r: big ? 3.2 + 1.2 * hash(i + 4.2) : 1.6 + 1.0 * hash(i + 4.2), // radius
    a: big ? 0.36 + 0.12 * hash(i + 5.3) : 0.3 + 0.25 * hash(i + 5.3), // peak opacity
    sw: 4 + 6 * hash(i + 6.4), sk: 1 + Math.floor(hash(i + 7.5) * 2), sp: hash(i + 8.6) * 6.283,
    big,
  }
})

/** The snowfall's length (s): it loops on it. */
export const SNOW_DUR = DUR

/** Binds the snowfall to its canvas (1518 x 452) and returns its seek: paints the instant t (s) from scratch. */
export function snowfall(canvas: HTMLCanvasElement): (t: number) => void {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  return (t: number): void => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
    flakes.forEach((f, i) => {
      const s = t + f.p, u = (s % f.L + f.L) % f.L / f.L
      const c = ((Math.floor(s / f.L) % (DUR / f.L)) + DUR / f.L) % (DUR / f.L)
      const k = i * 13 + c * 7
      const x0 = 12 + (W - 24) * hash(k + 0.11), y0 = -10 + (H * 0.72) * hash(k + 0.37)
      const y = y0 + f.v * u * f.L
      const x = x0 + f.sw * Math.sin(6.283 * f.sk * t / DUR + f.sp)
      const env = Math.pow(Math.sin(Math.PI * u), 0.9)
      const a = f.a * env
      if (a < 0.004) return
      const g = ctx.createRadialGradient(x, y, 0, x, y, f.r * (f.big ? 1.9 : 1.5))
      g.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')')
      g.addColorStop(0.55, 'rgba(244,242,255,' + (a * 0.7).toFixed(3) + ')')
      g.addColorStop(1, 'rgba(244,242,255,0)')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(x, y, f.r * (f.big ? 1.9 : 1.5), 0, 6.283); ctx.fill()
    })
  }
}
`;export{e as default};