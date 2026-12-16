var e=`// The globals the film pages share with the motion-reel renderer (films/*/scripts/render.mjs) and with each other.
export {}

declare global {
  interface Window {
    /** Paints the instant t (s): the film's one entry point, for the renderer, a parent film and the live clock. */
    seek?: (t: number) => void | Promise<void>
    /** Set by the renderer before any page script runs: the page must not start its own clock. */
    __RENDER__?: boolean
    /** The film's loop length in seconds, set by startLive(). */
    tsFilmDur?: number
  }
}
`;export{e as default};