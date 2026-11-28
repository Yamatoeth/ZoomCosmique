import type { WorldPoint } from '../core/scaleMath'

export const HIKER_YAW = -.55
export const HAND_LENGTH = .19
export const PHONE_LENGTH = .15

function hikerWorld(x: number, y: number, z: number): WorldPoint {
  const cos = Math.cos(HIKER_YAW), sin = Math.sin(HIKER_YAW)
  return [x * cos + z * sin, y, z * cos - x * sin]
}

// The right palm is in the same pose and coordinate frame as the coat sleeve.
export const HAND_POSITION = hikerWorld(.236, .845, .084)
export const PHONE_POSITION = hikerWorld(.241, .841, .132)
