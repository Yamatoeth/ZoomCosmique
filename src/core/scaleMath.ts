export const MIN_L = -36
export const MAX_L = 27.5
export const COSMIC_CARD_FROM = 12.95
// End the Sagittarius A* size comparison before showing the real planetary orbits.
export const SOLAR_ORBITS_FROM = 10.8
export const FOV = 50
export const CAMERA_DISTANCE = 0.5 / Math.tan((FOV * Math.PI) / 360)
export type WorldPoint = readonly [number, number, number]

export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max))

export function dampScale(current: number, target: number, dt: number) {
  const gap = target - current
  return Math.abs(gap) < 1e-8 ? target : current + gap * -Math.expm1(-2.8 * dt)
}

export function smoothstep(t: number) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

export function visibility(logSize: number, L: number) {
  const offset = logSize - L
  return smoothstep((offset + 3) / 0.5) * smoothstep((2 - offset) / 0.5)
}

// Subtract in JS double precision before sending coordinates to WebGL.
export function sceneCoordinate(world: number, focus: number, unit: number) {
  return (world - focus) / unit
}
