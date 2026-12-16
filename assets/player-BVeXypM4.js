var e=`// player.ts: plays a TypeScript film live in the browser.
//
// Every film under src/ts-films/ is a pure function of time: \`seek(t)\` paints the instant t (seconds) from scratch and
// carries no state between calls, exactly as the film page it was ported from (films/<film>/<page>.html), so the same
// code paints the rendered MP4 frame by frame and plays here in real time. startLive() is the one clock:
//
//   - window.seek is set to the film's seek, so the motion-reel renderer (films/*/scripts/render.mjs) can still render
//     the TypeScript page frame by frame, and scripts/ts-films-compare.mjs can hold it against the original page.
//   - Under that renderer (window.__RENDER__) it starts nothing: the renderer drives seek on its virtual clock.
//   - ?t=<s> paints that one instant and holds it (posters, checks). ?driven=1 starts no clock either: a parent film
//     (the claim flow) drives this page through its window.seek from its own clock.
//   - Otherwise a requestAnimationFrame loop calls seek(elapsed mod dur). Elapsed time only runs while playing, so a
//     pause holds the frame and play carries on from it. A seek that returns a promise (a film that drives other
//     films) is awaited before the next frame is asked for, so two seeks never overlap.
//   - The page that embeds this one in an iframe pauses and plays it with postMessage({ tsFilm: 'pause' | 'play' }).
//   - Under prefers-reduced-motion it holds its poster frame (posterT) and starts again when that is switched off.

export interface LiveFilm {
  /** The loop's length in seconds: elapsed time wraps at it. */
  readonly dur: number
  /** Paints the instant t, from scratch. */
  readonly seek: (t: number) => void | Promise<void>
  /** The frame held under reduced motion and while paused before the first play (the page's poster time). */
  readonly posterT?: number
  /** Told when the live clock starts (true) or holds (false): a film with media that plays on its own (a <video>)
   *  plays and pauses it with the clock. Never called under the renderer, ?t= or ?driven=1. */
  readonly onPlayState?: (playing: boolean) => void
}

export interface LiveControl {
  play(): void
  pause(): void
  readonly playing: boolean
}

/** A message that pauses or plays a TypeScript film in an iframe. */
export interface FilmMessage {
  tsFilm: 'pause' | 'play'
}

const isFilmMessage = (d: unknown): d is FilmMessage =>
  typeof d === 'object' && d !== null && ((d as FilmMessage).tsFilm === 'pause' || (d as FilmMessage).tsFilm === 'play')

/** The longest real gap one frame may advance the film by: a tab that slept, or a frame that stalled, carries on
 *  where it was rather than jumping ahead. */
const MAX_STEP_S = 0.25

export function startLive(film: LiveFilm): LiveControl | null {
  const w = window as Window
  w.seek = film.seek
  w.tsFilmDur = film.dur
  if (w.__RENDER__) return null

  const params = new URLSearchParams(location.search)
  const fixed = params.get('t')
  if (fixed !== null) {
    void film.seek(Number(fixed) || 0)
    return null
  }
  if (params.get('driven') === '1') return null

  const posterT = film.posterT ?? 0
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let wanted = params.get('paused') !== '1'
  let elapsed = 0
  let last: number | null = null
  let raf = 0
  let busy = false

  const running = () => wanted && !reduce.matches

  const frame = (now: number) => {
    raf = 0
    if (!running()) return
    if (last !== null) elapsed += Math.min(MAX_STEP_S, Math.max(0, (now - last) / 1000))
    last = now
    const t = ((elapsed % film.dur) + film.dur) % film.dur
    const out = film.seek(t)
    if (out && typeof (out as Promise<void>).then === 'function') {
      busy = true
      ;(out as Promise<void>).then(
        () => {
          busy = false
          schedule()
        },
        (err: unknown) => {
          busy = false
          console.error(err)
          schedule()
        },
      )
    } else schedule()
  }
  const schedule = () => {
    if (!raf && !busy && running()) raf = requestAnimationFrame(frame)
  }
  const hold = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    last = null
  }
  let told: boolean | null = null
  const tell = (playing: boolean) => {
    if (told === playing) return
    told = playing
    film.onPlayState?.(playing)
  }
  const apply = () => {
    tell(running())
    if (running()) schedule()
    else {
      hold()
      // Before the first frame, or under reduced motion, show the poster frame; a pause keeps the frame it is on.
      if (reduce.matches || elapsed === 0) void film.seek(posterT)
    }
  }

  reduce.addEventListener('change', apply)
  // A hidden tab gets no animation frames; when it comes back the next frame's step is capped, so it resumes in place.
  document.addEventListener('visibilitychange', () => {
    last = null
  })
  window.addEventListener('message', (e: MessageEvent) => {
    if (!isFilmMessage(e.data)) return
    wanted = e.data.tsFilm === 'play'
    apply()
  })

  apply()
  return {
    play() {
      wanted = true
      apply()
    },
    pause() {
      wanted = false
      apply()
    },
    get playing() {
      return running()
    },
  }
}

/** Scales a fixed-size stage (the film's own pixel frame) to fit the window, centred, as the film pages do, and keeps
 *  it fitted as the window (or the iframe that holds the page) changes size. */
export function fitStage(stage: HTMLElement, width: number, height: number): void {
  const fit = () => {
    const k = Math.min(innerWidth / width, innerHeight / height)
    stage.style.transformOrigin = '0 0'
    stage.style.left = (innerWidth - width * k) / 2 + 'px'
    stage.style.top = (innerHeight - height * k) / 2 + 'px'
    stage.style.transform = 'scale(' + k + ')'
  }
  fit()
  addEventListener('resize', fit)
}
`;export{e as default};