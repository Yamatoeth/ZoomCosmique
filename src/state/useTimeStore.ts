import { create } from 'zustand'

/**
 * Simulated date of the Solar System, as a Julian date.
 *
 * The Standish planetary elements are valid from 1800 to 2050, so the date stays in that range.
 * `rate` is in simulated days per real second, negative to go back in time.
 */
export const UNIX_EPOCH_JD = 2_440_587.5
export const MIN_JD = 2_378_496.5 // 1800-01-01
export const MAX_JD = 2_470_171.5 // 2050-12-31
export const REAL_TIME = 1 / 86_400

/** Speeds offered by the controls, in days per second, from fastest backwards to fastest forwards. */
export const RATES = [-365, -30, -7, -1, -REAL_TIME, REAL_TIME, 1, 7, 30, 365] as const

export const jdFromDate = (date: Date) => date.getTime() / 86_400_000 + UNIX_EPOCH_JD
export const dateFromJd = (jd: number) => new Date((jd - UNIX_EPOCH_JD) * 86_400_000)
const nowJd = () => jdFromDate(new Date())
const clampJd = (jd: number) => Math.min(MAX_JD, Math.max(MIN_JD, jd))

interface TimeState {
  jd: number
  rate: number
  paused: boolean
  /** Follows the real clock (the date shown at page load, advancing in real time). */
  live: boolean
  setRate: (rate: number) => void
  togglePause: () => void
  setJd: (jd: number) => void
  resetToNow: () => void
  advance: (seconds: number) => void
}

export const useTimeStore = create<TimeState>((set, get) => ({
  jd: nowJd(),
  rate: REAL_TIME,
  paused: false,
  live: true,
  setRate: rate => set({ rate, paused: false, live: false }),
  togglePause: () => set(({ paused }) => ({ paused: !paused, live: false })),
  setJd: jd => set({ jd: clampJd(jd), live: false }),
  resetToNow: () => set({ jd: nowJd(), rate: REAL_TIME, paused: false, live: true }),
  advance: seconds => {
    const { jd, rate, paused, live } = get()
    if (live) { set({ jd: nowJd() }); return }
    if (paused) return
    const next = clampJd(jd + rate * seconds)
    // Pause at the edges of the valid range instead of pushing against them.
    set(next === MIN_JD || next === MAX_JD ? { jd: next, paused: true } : { jd: next })
  },
}))

/** Current simulated Julian date, for per-frame code. */
export const simulatedJd = () => useTimeStore.getState().jd
