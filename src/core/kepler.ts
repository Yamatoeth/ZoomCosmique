import { Vector3 } from 'three'
import type { SmallBodyOrbit } from '../data/smallBodies'

/**
 * Keplerian orbits for the solar system.
 *
 * Planets: E. M. Standish, « Keplerian Elements for Approximate Positions of the
 * Major Planets » (JPL), table 1 (valid 1800–2050): elements at J2000 and their
 * rates per Julian century. Small bodies: osculating elements of the JPL
 * Small-Body Database, propagated with the two-body problem (perturbations are
 * ignored, so far from their epoch the positions drift slightly).
 *
 * Positions are heliocentric ecliptic J2000 coordinates in astronomical units.
 * In the scene the ecliptic is drawn horizontal (see the README): x → X, y → −Z, z → Y.
 */

export const J2000 = 2451545
/** Julian date at page load. Moving positions read the simulated date from `useTimeStore` instead. */
export const orbitalEpoch = Date.now() / 86_400_000 + 2_440_587.5

export interface OrbitElements {
  /** Semi-major axis (AU), eccentricity, then angles in degrees. */
  a: number; e: number; i: number; om: number; w: number; M: number
}

type Row = readonly [a: number, e: number, i: number, L: number, varpi: number, node: number]
const planets: Record<string, readonly [Row, Row]> = {
  mercure: [[.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081]],
  venus: [[.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [.0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418]],
  // Earth–Moon barycentre.
  terre: [[1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0], [.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0]],
  mars: [[1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343]],
  jupiter: [[5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106]],
  saturne: [[9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]],
  uranus: [[19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503], [-.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589]],
  neptune: [[30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [.00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664]],
}

export function planetElements(id: string, jd: number): OrbitElements {
  const [base, rate] = planets[id]!
  const T = (jd - J2000) / 36525
  const [a, e, i, L, varpi, node] = base.map((value, k) => value + rate[k]! * T) as unknown as Row
  return { a, e, i, om: node, w: varpi - node, M: L - varpi }
}

export function smallBodyElements(orbit: SmallBodyOrbit, jd: number): OrbitElements {
  return { a: orbit.a, e: orbit.e, i: orbit.i, om: orbit.om, w: orbit.w, M: orbit.ma + orbit.n * (jd - orbit.epoch) }
}

const RAD = Math.PI / 180

/** Eccentric anomaly from the mean anomaly (radians), by Newton's method. */
function eccentricAnomaly(M: number, e: number) {
  const m = ((M % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
  let E = e < .8 ? m : Math.PI * Math.sign(m || 1)
  for (let k = 0; k < 50; k++) {
    const step = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= step
    if (Math.abs(step) < 1e-12) break
  }
  return E
}

/** Orbital-plane position for an eccentric anomaly, rotated to ecliptic coordinates (AU). */
function fromAnomaly(el: OrbitElements, E: number, out: Vector3) {
  const x = el.a * (Math.cos(E) - el.e), y = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E)
  const w = el.w * RAD, o = el.om * RAD, i = el.i * RAD
  const px = x * Math.cos(w) - y * Math.sin(w), py = x * Math.sin(w) + y * Math.cos(w)
  const ex = px * Math.cos(o) - py * Math.cos(i) * Math.sin(o)
  const ey = px * Math.sin(o) + py * Math.cos(i) * Math.cos(o)
  const ez = py * Math.sin(i)
  return out.set(ex, ez, -ey) // ecliptic → scene axes (ecliptic horizontal)
}

/** Position in scene axes, in astronomical units from the Sun. */
export function orbitPosition(el: OrbitElements, out = new Vector3()) {
  return fromAnomaly(el, eccentricAnomaly(el.M * RAD, el.e), out)
}

/** Points along the whole ellipse (scene axes, AU), sampled evenly in eccentric anomaly. */
export function orbitPath(el: OrbitElements, count = 360) {
  return Array.from({ length: count }, (_, k) => fromAnomaly(el, k / count * 2 * Math.PI, new Vector3()))
}
