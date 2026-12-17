import { Vector3, type Camera } from 'three'

/**
 * Development-only recorder for camera motion, used to measure how smooth
 * transitions are. From the console:
 *   __motion.start(); …make a transition…; __motion.stop()  // returns the samples
 * Each sample holds the time, the scale L, the camera's view direction and its aim point
 * in world metres, so speeds, accelerations and jerks can be derived frame by frame.
 */
export type MotionSample = { t: number; dt: number; L: number; dir: [number, number, number]; aim: [number, number, number] }

const direction = new Vector3()
let samples: MotionSample[] | null = null

export const motionProbe = {
  start() { samples = [] },
  stop() { const recorded = samples ?? []; samples = null; return recorded },
  get recording() { return samples !== null },
}

/** `aim` is in scene units around `focus` (world metres), one unit being 10^L metres. */
export function recordMotion(camera: Camera, L: number, dt: number, aim: Vector3, focus: readonly [number, number, number]) {
  if (!samples) return
  camera.getWorldDirection(direction)
  const unit = 10 ** L
  samples.push({ t: performance.now(), dt, L, dir: [direction.x, direction.y, direction.z],
    aim: [focus[0] + aim.x * unit, focus[1] + aim.y * unit, focus[2] + aim.z * unit] })
}

if (import.meta.env.DEV) (window as unknown as { __motion: typeof motionProbe }).__motion = motionProbe
