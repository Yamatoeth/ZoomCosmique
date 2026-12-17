import { Vector3 } from 'three'
import type { GroundSubject } from '../scene/ground/catalogue'
import { smoothstep, type WorldPoint } from './scaleMath'
import { groundToEarth } from './focus'
import { cosmicAim, interstellarFramingRadius } from '../scene/cosmic/anchors'
import { sagittarius } from '../data/blackHoles'
import { blackHoleFade } from '../scene/space/blackHole'
import { terrestrialBodies, terrestrialCenter, terrestrialComparison } from '../scene/space/layout'

/** Width, in decades, of the band of sizes that shares the frame. */
const SIGMA = .28
const TAN_HALF_FOV = Math.tan(25 * Math.PI / 180)
export const dinosaurComparison = (L: number) => smoothstep((L - .95) / .15) * (1 - smoothstep((L - 1.47) / .28))

/**
 * Frames every landmark near the current scale at once instead of jumping from
 * one to the next. Each subject weighs by how close its size is to 10^L, so the
 * aim point glides continuously and nearby sizes share the shot. The fixed arc
 * around Earth is framed together as the view leaves the globe.
 */
/** An object visited with “Go to object”: its world position (metres), size and weight in the frame. */
export interface FramedVisit {
  position: Vector3; sizeMeters: number; weight: number
  /** During a flight: the world point (metres) the trip left from, which replaces the usual frame. */
  from?: WorldPoint
}

export class GroundFrame {
  readonly target = new Vector3()
  distance = 0
  private readonly center = new Vector3()
  private readonly groupCenter = new Vector3()

  update(subjects: GroundSubject[], L: number, focus: WorldPoint, aspect: number, originalLift: number, originalDistance: number,
    visit?: FramedVisit) {
    const unit = 10 ** L
    const blend = groundToEarth(L)
    // Weights relative to the nearest scale: they never all underflow to zero,
    // even far from any landmark, so the aim point stays continuous everywhere.
    let best = -Infinity
    for (const s of subjects) best = Math.max(best, this.logWeight(s, L))
    const halfAngle = Math.atan(.76 * Math.min(1, aspect) * TAN_HALF_FOV)
    if (!Number.isFinite(best)) {
      this.target.set(0, originalLift, 0)
      this.distance = originalDistance
      this.blendVisit(visit, focus, unit, halfAngle, originalDistance)
      return
    }
    // Between widely separated microscopic landmarks the exact origin is a
    // quieter frame than chasing an oversized object far from its own scale.
    const microscopic = L < -1.7
    const gap = SIGMA * Math.sqrt(-2 * best)
    const nearby = microscopic ? 1 - smoothstep((gap - .55) / .55) : 1
    let total = 0
    this.target.set(0, 0, 0)
    for (const s of subjects) {
      const w = Math.exp(this.logWeight(s, L) - best)
      if (w < 1e-6) continue
      this.locate(s, blend, focus, unit)
      this.target.addScaledVector(this.center, w)
      total += w
    }
    this.target.multiplyScalar(nearby / total)
    const terrestrial = terrestrialComparison(L)
    this.groupCenter.set(terrestrialCenter.x - focus[0], terrestrialCenter.y - focus[1], terrestrialCenter.z - focus[2]).divideScalar(unit)
    this.target.lerp(this.groupCenter, terrestrial)
    // Beyond the solar system the aim follows an explicit path (galactic centre,
    // Local Group, Laniakea) instead of jumping between anchors light-years apart.
    const aim = cosmicAim(L)
    this.target.x += aim.x / unit
    this.target.y += aim.y / unit
    this.target.z += aim.z / unit

    // Fit the landmarks that really share the frame, eased in by weight so the
    // distance never jumps when one joins or leaves the group.
    let radius = interstellarFramingRadius(L) / unit
    const dinosaurs = dinosaurComparison(L)
    for (const s of subjects) {
      const natural = smoothstep((Math.exp(this.logWeight(s, L) - best) - .45) / .4)
      let share = (1 - terrestrial) * natural + (terrestrialBodies.has(s.data.visual) ? terrestrial : 0)
      if (s.data.visual === 'trex' || s.data.visual === 'diplodocus') share = Math.max(share, dinosaurs)
      if (s.data.visual === 'whale') share = Math.max(share, dinosaurs * smoothstep((L - 1.2) / .18))
      if (share === 0) continue
      this.locate(s, blend, focus, unit)
      const extent = this.center.distanceTo(this.target) + s.radius * s.data.sizeMeters / unit
      radius = Math.max(radius, nearby * share * extent)
    }
    this.distance = Math.max(radius / Math.sin(halfAngle), originalDistance)
    this.blendVisit(visit, focus, unit, halfAngle, originalDistance)
  }

  /** Hands the frame over to a visited object, by its weight. */
  private blendVisit(visit: FramedVisit | undefined, focus: WorldPoint, unit: number, halfAngle: number, originalDistance: number) {
    if (!visit) return
    if (visit.from) this.target.set(visit.from[0] - focus[0], visit.from[1] - focus[1], visit.from[2] - focus[2]).divideScalar(unit)
    if (visit.weight <= 0) return
    this.center.set(visit.position.x - focus[0], visit.position.y - focus[1], visit.position.z - focus[2]).divideScalar(unit)
    this.target.lerp(this.center, visit.weight)
    const fit = Math.max(originalDistance, visit.sizeMeters * .55 / unit / Math.sin(halfAngle))
    this.distance += (fit - this.distance) * visit.weight
  }

  private logWeight(s: GroundSubject, L: number) {
    // Cosmic anchors follow their own path; Betelgeuse is 550 light-years away and
    // only shows up at the scale of the distance, not at the scale of its size.
    if (s.data.layer === 'cosmic' || s.data.visual === 'betelgeuse') return -Infinity
    const d = (s.logSize - L) / SIGMA
    const hole = blackHoleFade(L)
    if (s.data.visual === 'sagittarius-a') return hole > 0 ? -.5 * d * d + Math.log(hole) : -Infinity
    if (s.data.visual === 'soleil' && hole > 0) {
      const comparison = (Math.log10(sagittarius.sizeMeters) - L) / SIGMA
      return Math.log(Math.exp(-.5 * d * d) + .19 * hole * Math.exp(-.5 * comparison * comparison))
    }
    let factor = 1
    // Subjects that only appear at some scale (Betelgeuse) must not pull the frame before.
    if (s.appearL !== undefined) factor *= smoothstep((L - s.appearL) / .25)
    if (s.vanishL !== undefined) factor *= 1 - smoothstep((L - s.vanishL) / .4)
    return factor > 0 ? -.5 * d * d + Math.log(factor) : -Infinity
  }

  /** Centre of the subject in scene units, relative to the focus. */
  private locate(s: GroundSubject, blend: number, focus: WorldPoint, unit: number) {
    const height = s.y + s.sag * blend + (s.bounds.max.y + s.bounds.min.y) * s.data.sizeMeters * .5
    this.center.set((s.x - focus[0]) / unit, (height - focus[1]) / unit, (s.z - focus[2]) / unit)
  }
}
