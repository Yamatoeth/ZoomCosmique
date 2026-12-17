export const MIN_L = -36
export const MAX_L = 27.5
export const COSMIC_CARD_FROM = 12.95
// Once the Sun no longer fills the view, the planets leave for their real orbits.
export const SOLAR_ORBITS_FROM = 10.2
export const FOV = 50
export const CAMERA_DISTANCE = 0.5 / Math.tan((FOV * Math.PI) / 360)
export type WorldPoint = readonly [number, number, number]

export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max))

export function dampScale(current: number, target: number, dt: number) {
  const gap = target - current
  return Math.abs(gap) < 1e-8 ? target : current + gap * -Math.expm1(-2.8 * dt)
}

export type ScaleMotion = { maxSpeed: number; acceleration: number; settle: number; response: number }
/** Free zoom: eases in, cruises at a speed that grows with the distance to cover, eases out. */
export const FREE_ZOOM: ScaleMotion = { maxSpeed: 6, acceleration: 30, settle: 3.2, response: 9 }

/**
 * Moves the scale toward its target with its own velocity, in decades per second.
 * The wanted speed is the smallest of three limits: a cruise speed that grows with the
 * gap, the speed from which the zoom can still brake in time, and a linear spring near the
 * target that settles it like the former exponential damping. The velocity reaches that
 * speed through a capped acceleration that itself builds up, so a move never starts or
 * stops on a single frame.
 */
export function springScale(current: number, velocity: number, target: number, dt: number, motion: ScaleMotion) {
  const gap = target - current
  if (Math.abs(gap) < 1e-6 && Math.abs(velocity) < 1e-4) return { L: target, velocity: 0 }
  const distance = Math.abs(gap)
  const cruise = motion.maxSpeed + .5 * distance
  const wanted = Math.sign(gap) * Math.min(cruise, Math.sqrt(2 * motion.acceleration * distance), motion.settle * distance)
  const acceleration = clamp((wanted - velocity) * motion.response, -motion.acceleration, motion.acceleration)
  const next = velocity + acceleration * dt
  let L = current + next * dt
  // Never cross the target: arrive on it instead of bouncing back.
  if ((target - L) * gap < 0) return { L: target, velocity: 0 }
  if (Math.abs(target - L) < 1e-6 && Math.abs(next) < 1e-3) L = target
  return { L, velocity: L === target ? 0 : next }
}

/**
 * Critically damped spring (Game Programming Gems 4, « Critically Damped Ease-In/Ease-Out
 * Smoothing »): follows a moving target without overshoot, at most `maxSpeed` per second.
 */
export function smoothDamp(current: number, target: number, velocity: number, smoothTime: number, maxSpeed: number, dt: number) {
  const omega = 2 / smoothTime
  const x = omega * dt
  const decay = 1 / (1 + x + .48 * x * x + .235 * x * x * x)
  const limit = maxSpeed * smoothTime
  const change = clamp(current - target, -limit, limit)
  const goal = current - change
  const temp = (velocity + omega * change) * dt
  let next = (velocity - omega * temp) * decay
  let value = goal + (change + temp) * decay
  if ((target - current > 0) === (value > target)) { value = target; next = 0 }
  return { value, velocity: next }
}

/** One continuous flight: zoom out, travel and zoom in at once, never stopping halfway. */
export interface ZoomPath {
  /** Length of the path; the flight runs `s` from 0 to `length`. */
  length: number
  /** Scale (L) and share of the distance covered (0 → 1) at `s`. */
  at: (s: number) => { L: number; travelled: number }
}

const RHO = Math.SQRT2
const LN10 = Math.LN10
/** ln(cosh x), exact for any x (cosh itself overflows past |x| ≈ 710). */
const logCosh = (x: number) => Math.abs(x) + Math.log1p(Math.exp(-2 * Math.abs(x))) - Math.LN2

/**
 * Optimal zoom-and-pan path of van Wijk and Nuij (« Smooth and efficient zooming and
 * panning », 2003), as in d3.interpolateZoom. The view keeps a steady perceived speed:
 * it climbs only as high as the distance needs, crosses the top without slowing to a stop
 * and lands on the object. Widths are visible heights, 10^L metres; the distance is in
 * metres. Computed relative to the start width, in logs, so any range of scales works.
 */
export function zoomPath(fromL: number, toL: number, distance: number): ZoomPath {
  const u1 = distance / 10 ** fromL
  const w1 = 10 ** (toL - fromL)
  if (!(u1 > 1e-9) || !Number.isFinite(u1)) {
    const k = (toL - fromL) * LN10
    return { length: Math.abs(k) / RHO, at: s => ({ L: fromL + Math.sign(k) * RHO * s / LN10, travelled: 1 }) }
  }
  const b0 = (w1 * w1 - 1 + RHO ** 4 * u1 * u1) / (2 * RHO * RHO * u1)
  const b1 = (w1 * w1 - 1 - RHO ** 4 * u1 * u1) / (2 * w1 * RHO * RHO * u1)
  // ln(√(b²+1) − b) = −asinh(b), without the cancellation of the direct form.
  const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1)
  const length = (r1 - r0) / RHO
  return {
    length,
    at: s => {
      const r = RHO * s + r0
      // cosh r0 · tanh r − sinh r0 = sinh(r − r0) / cosh r: the same distance without the
      // cancellation of two huge terms when the trip starts far zoomed out.
      const u = Math.sinh(RHO * s) * Math.exp(-logCosh(r)) / (RHO * RHO)
      return { L: fromL + (logCosh(r0) - logCosh(r)) / LN10, travelled: clamp(u / u1, 0, 1) }
    },
  }
}

export function smoothstep(t: number) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

/**
 * Objects never fade with the scale: they stay fully opaque. They are only culled
 * once they are far below a pixel, or so large that the camera sits inside them.
 */
export function visibility(logSize: number, L: number) {
  const offset = logSize - L
  return offset >= -4 && offset <= 2.5 ? 1 : 0
}

// Subtract in JS double precision before sending coordinates to WebGL.
export function sceneCoordinate(world: number, focus: number, unit: number) {
  return (world - focus) / unit
}
