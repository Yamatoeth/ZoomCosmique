import { smoothstep } from './scaleMath'

export const EARTH_RADIUS = 6_371_000
export const HUMAN_HEIGHT = 1.7

// Local metric world: boots at y=0, north along +Y, Earth below the observer.
export function focusHeight(L: number) {
  // Below the hiker's scale the focus settles on the ground between the boots,
  // exactly at the origin, where the microscopic world is laid out.
  const crouch = smoothstep((L + 1.7) / 1.5)
  if (L < 1) return HUMAN_HEIGHT / 2 * crouch
  const descent = smoothstep((L - 5.5) / 1.5)
  return HUMAN_HEIGHT / 2 - descent * (EARTH_RADIUS + HUMAN_HEIGHT / 2)
}

/** From the ground to the microscopic void: the landscape fades out. */
export const toMicro = (L: number) => smoothstep((-L - 2) / 1.5)

export const groundToEarth = (L: number) => smoothstep((L - 4.5) / 1.5)
export const skyToSpace = (L: number) => smoothstep((L - 4) / 2)
