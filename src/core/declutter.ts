import type { GroundSubject } from '../scene/ground/catalogue'
import { groundToEarth } from './focus'
import { smoothstep, visibility } from './scaleMath'

const RAD = Math.PI / 180
/**
 * Azimuth offsets tried around the visitor's own angle. Limited to ±60° so the
 * correction never undoes a turn the visitor just made with the mouse.
 */
const CANDIDATES = Array.from({ length: 17 }, (_, i) => (i - 8) * 7.5 * RAD)
const MAX = 60 * RAD

interface Box { left: number; right: number; bottom: number; top: number; weight: number }

/**
 * Turns the camera around its aim point so that no landmark hides behind
 * another. A few times per second it projects the visible landmarks for a set
 * of azimuths around the visitor's chosen angle, measures how much their
 * screen boxes overlap, and eases towards the clearest angle. Dragging the view
 * always wins: the search pauses while the visitor turns the camera.
 */
export class AzimuthDeclutter {
  offset = 0
  private target = 0
  private frame = 0
  private pausedUntil = 0
  private readonly boxes: Box[] = []
  private distance = 1

  /** `distance`: camera distance to the aim point, in scene units (screen heights). */
  update(subjects: GroundSubject[], L: number, aim: { x: number; y: number; z: number }, baseAz: number,
    elevation: number, distance: number, dt: number, userTurning: boolean, now: number) {
    this.distance = distance
    if (userTurning) {
      // Hand control back to the visitor, then resume a little after release.
      this.target = this.offset
      this.pausedUntil = now + 1200
    } else if (now > this.pausedUntil && this.frame++ % 4 === 0) {
      const current = this.score(subjects, L, aim, baseAz + this.target, elevation) + this.bias(this.target)
      let best = this.target, bestScore = current
      for (const delta of CANDIDATES) {
        const s = this.score(subjects, L, aim, baseAz + delta, elevation) + this.bias(delta)
        if (s < bestScore) { best = delta; bestScore = s }
      }
      // Only move for a clear gain, so the camera never hesitates between angles.
      if (bestScore < current - .06) this.target = best
    }
    this.offset += (this.target - this.offset) * -Math.expm1(-1.3 * dt)
    return this.offset
  }

  /** Prefer the visitor's own angle and small corrections. */
  private bias(delta: number) {
    return .2 * (delta / MAX) ** 2
  }

  /** Sum of weighted overlaps between the projected boxes of visible landmarks. */
  private score(subjects: GroundSubject[], L: number, aim: { x: number; y: number; z: number }, az: number, elevation: number) {
    const unit = 10 ** L, blend = groundToEarth(L)
    // Perspective camera on the orbit: position aim + distance·d, looking along −d.
    const dx = Math.cos(elevation) * Math.sin(az), dy = Math.sin(elevation), dz = Math.cos(elevation) * Math.cos(az)
    const rx = Math.cos(az), rz = -Math.sin(az)
    const ux = -Math.sin(elevation) * Math.sin(az), uy = Math.cos(elevation), uz = -Math.sin(elevation) * Math.cos(az)
    const cx = dx * this.distance, cy0 = dy * this.distance, cz = dz * this.distance
    this.boxes.length = 0
    // Landmarks that come right in front of the lens block the view outright.
    let blocking = 0
    for (const s of subjects) {
      if (s.data.layer === 'cosmic' || (!s.model && s.data.visual !== 'terre' && s.data.visual !== 'human')) continue
      let weight = visibility(s.logSize, L) * Math.exp(-.5 * ((s.logSize - L) / .5) ** 2)
      if (s.appearL !== undefined) weight *= smoothstep((L - s.appearL) / .25)
      if (s.vanishL !== undefined) weight *= 1 - smoothstep((L - s.vanishL) / .4)
      const size = s.data.sizeMeters
      if (weight < .08) continue
      const cy = s.y + s.sag * blend
      const box: Box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity, weight }
      let behind = false
      for (let i = 0; i < 8; i++) {
        // Corner relative to the camera, in scene units.
        const px = (s.x + (i & 1 ? s.bounds.max.x : s.bounds.min.x) * size - aim.x) / unit - cx
        const py = (cy + (i & 2 ? s.bounds.max.y : s.bounds.min.y) * size - aim.y) / unit - cy0
        const pz = (s.z + (i & 4 ? s.bounds.max.z : s.bounds.min.z) * size - aim.z) / unit - cz
        const depth = -(px * dx + py * dy + pz * dz)
        if (depth < .02) { behind = true; if (depth > -this.distance) blocking += weight; break }
        const u = (px * rx + pz * rz) / depth, v = (px * ux + py * uy + pz * uz) / depth
        box.left = Math.min(box.left, u); box.right = Math.max(box.right, u)
        box.bottom = Math.min(box.bottom, v); box.top = Math.max(box.top, v)
      }
      // Specks and screen-filling backdrops do not clutter the frame. Judge by the
      // apparent size (the visible height is about 0.93 in these units).
      const apparent = Math.max(box.right - box.left, box.top - box.bottom)
      if (behind) continue
      // Larger than the screen because it sits between the camera and the aim point.
      const near = -(((s.x - aim.x) / unit - cx) * dx + ((cy - aim.y) / unit - cy0) * dy + ((s.z - aim.z) / unit - cz) * dz) < this.distance * .8
      if (apparent >= 1.6) { if (near) blocking += weight; continue }
      if (apparent > .02) this.boxes.push(box)
    }
    let total = blocking * 1.5
    for (let i = 0; i < this.boxes.length; i++) {
      const a = this.boxes[i]!
      for (let j = i + 1; j < this.boxes.length; j++) {
        const b = this.boxes[j]!
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const h = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom)
        if (w <= 0 || h <= 0) continue
        const smaller = Math.min((a.right - a.left) * (a.top - a.bottom), (b.right - b.left) * (b.top - b.bottom))
        total += Math.min(1, w * h / Math.max(1e-9, smaller)) * a.weight * b.weight
      }
    }
    return total
  }
}
