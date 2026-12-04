import { horizonsSource } from './interstellar'

/**
 * Spacecraft leaving the Solar System. Their heliocentric state vectors come from
 * JPL Horizons for November 28, 2026 (`npm run data` → public/data/satellites.json)
 * and are extrapolated at constant velocity. Before the last planetary flyby the
 * straight-line extrapolation would be wrong, so the markers are hidden.
 */
export interface Probe {
  id: string
  name: string
  color: string
  /** Julian date of the last planetary flyby. */
  escapeJd: number
  launch: string
  fact: string
}

export const PROBE_SOURCE = horizonsSource

export const probes: readonly Probe[] = [
  { id: 'voyager-2', name: 'Voyager 2', color: '#ffd59a', escapeJd: 2_447_763.5, launch: 'August 20, 1977',
    fact: "The only spacecraft to have flown past Uranus (1986) and Neptune (1989). It crossed the heliopause in November 2018. NASA has been switching off instruments one by one to save its fading power." },
  { id: 'pioneer-10', name: 'Pioneer 10', color: '#b9d8ff', escapeJd: 2_442_020.5, launch: 'March 3, 1972',
    fact: "The first spacecraft to cross the asteroid belt and fly past Jupiter, in December 1973. Its last signal reached Earth in January 2003. It carries a plaque showing where and who sent it." },
  { id: 'pioneer-11', name: 'Pioneer 11', color: '#c9c4ff', escapeJd: 2_444_117.5, launch: 'April 6, 1973',
    fact: "After a Jupiter flyby in 1974, Pioneer 11 became the first spacecraft to fly past Saturn, in September 1979. Contact was lost in 1995." },
  { id: 'new-horizons', name: 'New Horizons', color: '#9ff0c8', escapeJd: 2_454_159.5, launch: 'January 19, 2006',
    fact: "New Horizons flew past Pluto in July 2015, then Arrokoth on January 1, 2019, the most distant object ever explored up close. It is heading out of the Solar System after a Jupiter gravity assist in 2007." },
]
