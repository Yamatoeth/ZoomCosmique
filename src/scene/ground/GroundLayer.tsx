import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { hudBlocks } from '../../core/hudBlocks'
import { Camera, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { EARTH_RADIUS, groundToEarth } from '../../core/focus'
import { dinosaurComparison } from '../../core/groundFraming'
import { clamp, COSMIC_CARD_FROM, smoothstep, visibility } from '../../core/scaleMath'
import { useScaleStore, zoomCardFollowing } from '../../state/useScaleStore'
import { setModelOpacity, type GroundSubject } from './catalogue'
import { useReducedMotion } from '../../core/useReducedMotion'
import { blackHoleFade } from '../space/blackHole'
import { terrestrialBodies, terrestrialComparison } from '../space/layout'

interface Rect { left: number; right: number; top: number; bottom: number }

const intersects = (a: Rect, b: Rect, gap = 0) =>
  a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap

class ProjectedSubject {
  readonly rect: Rect = { left: 0, top: 0, right: 0, bottom: 0 }
  readonly labelRect: Rect = { ...this.rect }
  readonly center = new Vector3()
  readonly position = new Vector3()
  readonly rotation = new Quaternion()
  readonly scale = new Vector3()
  readonly matrix = new Matrix4()
  label: HTMLElement | null = null
  width = 0
  height = 0
  distance = 0
  opacity = 0
  labelOpacity = 0
  behindEarth = false
  offset = 0
  constructor(readonly subject: GroundSubject) {}

  project(camera: Camera, width: number, height: number, point: Vector3) {
    const { min, max } = this.subject.bounds
    const rect = this.rect
    this.subject.bounds.getCenter(this.center).applyMatrix4(this.matrix).applyMatrix4(camera.matrixWorldInverse)
    this.distance = -this.center.z
    if (this.subject.data.layer === 'space' || this.subject.data.layer === 'cosmic') {
      // Project the tangent rays of the bounding sphere; a cube overestimates
      // the limb and can leave no room for labels on a portrait viewport.
      const r = this.subject.radius * this.scale.x, d = this.distance
      if (d > r + .001) {
        const den = d * d - r * r
        const dx = r * Math.sqrt(den + this.center.x ** 2)
        const dy = r * Math.sqrt(den + this.center.y ** 2)
        const projection = camera.projectionMatrix.elements
        const px = width * .5 * projection[0]! / den
        const py = height * .5 * projection[5]! / den
        const originX = width * .5 * (1 - projection[8]!)
        const originY = height * .5 * (1 + projection[9]!)
        rect.left = originX + px * (this.center.x * d - dx)
        rect.right = originX + px * (this.center.x * d + dx)
        rect.top = originY - py * (this.center.y * d + dy)
        rect.bottom = originY - py * (this.center.y * d - dy)
        return
      }
    }
    rect.left = rect.top = Infinity
    rect.right = rect.bottom = -Infinity
    for (let i = 0; i < 8; i++) {
      point.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
      point.applyMatrix4(this.matrix).applyMatrix4(camera.matrixWorldInverse)
      if (point.z >= -.001) continue
      point.applyMatrix4(camera.projectionMatrix)
      const x = (.5 + point.x * .5) * width, y = (.5 - point.y * .5) * height
      rect.left = Math.min(rect.left, x); rect.right = Math.max(rect.right, x)
      rect.top = Math.min(rect.top, y); rect.bottom = Math.max(rect.bottom, y)
    }
  }
}

function placeLabel(entry: ProjectedSubject, occupied: Rect[], width: number, height: number) {
  const box = entry.rect, tag = entry.labelRect
  if (!Number.isFinite(box.left) || box.right < 0 || box.left > width || box.top > height || box.bottom < 0) return false
  const w = entry.width, h = entry.height
  const middleX = (box.left + box.right) / 2, middleY = (box.top + box.bottom) / 2
  // Long captions can sit just left of the slider on narrow screens.
  const extra = entry.subject.data.measure && width <= 650 ? 2 : 0
  for (let i = 0; i < 4 + extra; i++) {
    const x = i < 2 ? middleX - w / 2 : i === 2 ? box.right + 8 : i === 3 ? box.left - w - 8 : 8
    const y = i === 0 || i === 4 ? box.top - h - 7 : i === 1 || i === 5 ? box.bottom + 7 : middleY - h / 2
    tag.left = clamp(x, 8, width - w - 8); tag.right = tag.left + w
    tag.top = y; tag.bottom = y + h
    if (extra && (i === 2 || i === 3) && intersects(box, tag)) continue
    if (tag.top < 8 || tag.bottom > height - 8 || occupied.some(other => intersects(other, tag, 5))) continue
    return true
  }
  return false
}

export function GroundLayer({ subjects, labels }: {
  subjects: GroundSubject[]; labels: RefObject<HTMLDivElement>
}) {
  const entries = useMemo(() => subjects.map(subject => new ProjectedSubject(subject)), [subjects])
  const order = useMemo(() => [...entries], [entries])
  const occupied = useMemo<Rect[]>(() => [], [])
  const point = useMemo(() => new Vector3(), [])
  const toCenter = useMemo(() => new Vector3(), [])
  const nucleus = useRef<HTMLElement | null>(null)
  const reducedMotion = useReducedMotion()
  const spin = useMemo(() => new Quaternion(), [])
  const up = useMemo(() => new Vector3(0, 1, 0), [])

  useLayoutEffect(() => {
    const overlay = labels.current
    if (!overlay) return
    nucleus.current = overlay.querySelector('[data-hydrogen-nucleus]')
    const measure = () => {
      for (const entry of entries) {
        const el = entry.label
        if (el) { entry.width = el.offsetWidth; entry.height = el.offsetHeight }
      }
    }
    for (const entry of entries) entry.label = overlay.querySelector(`[data-object="${entry.subject.data.id}"]`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(overlay)
    return () => observer.disconnect()
  }, [entries, labels])

  useFrame(({ camera, size, clock, gl }, dt) => {
    const state = useScaleStore.getState()
    const { L, focusWorld } = state
    const unit = 10 ** L, globe = groundToEarth(L)
    const dpr = gl.getPixelRatio()
    const terrestrial = terrestrialComparison(L)
    const dinosaurs = dinosaurComparison(L)
    toCenter.set(-focusWorld[0], -EARTH_RADIUS - focusWorld[1], -focusWorld[2]).divideScalar(unit).sub(camera.position)
    for (const entry of entries) {
      const s = entry.subject, model = s.model
      const planck = s.data.visual === 'planck'
      entry.offset = s.logSize - L
      entry.opacity = (planck ? 1 : visibility(s.logSize, L)) * (s.appearL === undefined ? 1 : smoothstep((L - s.appearL) / .25))
        * (s.vanishL === undefined ? 1 : 1 - smoothstep((L - s.vanishL) / .4))
      if (s.data.visual === 'atom') {
        const middle = smoothstep((L + 10.62) / .29) * (1 - smoothstep((L + 10.18) / .20))
        entry.opacity = smoothstep((L + 13.1) / .75) * smoothstep((entry.offset + 3) / .5) * (1 - .82 * middle)
      }
      if (s.data.visual === 'helium') entry.opacity *= smoothstep((L + 10.5) / .24) * (1 - smoothstep((L + 10.18) / .21))
      if (s.data.visual === 'sagittarius-a') entry.opacity = blackHoleFade(L)
      if (s.data.layer === 'ground') entry.opacity *= 1 - dinosaurs * smoothstep((entry.offset - .46) / .34)
      if (model) {
        model.visible = entry.opacity > .001
        if (model.visible) {
          const time = reducedMotion && s.data.measure ? 0 : clock.elapsedTime
          setModelOpacity(s, entry.opacity, time, entry.offset, dpr)
        }
      }
      if (entry.opacity === 0) continue
      entry.position.set(s.x - focusWorld[0], s.y + s.sag * globe - focusWorld[1], s.z - focusWorld[2]).divideScalar(unit)
      entry.scale.setScalar(s.data.sizeMeters / unit)
      entry.rotation.identity().slerp(s.tilt, globe)
      if (s.billboard) entry.rotation.copy(camera.quaternion)
      if (s.data.visual === 'station' && !reducedMotion) entry.rotation.multiply(spin.setFromAxisAngle(up, .18 * Math.sin(clock.elapsedTime * .13)))
      entry.matrix.compose(entry.position, entry.rotation, entry.scale)
      if (model) {
        model.position.copy(entry.position)
        model.scale.copy(entry.scale)
        model.quaternion.copy(entry.rotation)
      }
      entry.project(camera, size.width, size.height, point)
      entry.behindEarth = false
      if (globe === 1 && s.data.visual !== 'terre' && entry.offset >= -1 && entry.offset <= .5) {
        point.copy(entry.center).applyMatrix4(camera.matrixWorld).sub(camera.position)
        const length = point.length()
        if (length > 0) {
          point.divideScalar(length)
          const along = toCenter.dot(point)
          const chord2 = (EARTH_RADIUS / unit) ** 2 - (toCenter.lengthSq() - along * along)
          entry.behindEarth = chord2 > 0 && along > 0 && along - Math.sqrt(chord2) < length - .002
        }
      }
    }
    order.sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset))
    const current = order[0]!
    occupied.length = 0
    const blocks = hudBlocks(clock.elapsedTime)
    occupied.push(...blocks)
    for (const entry of order) {
      const el = entry.label
      if (!el) continue
      const solarCompanion = entry.subject.data.visual === 'soleil' ? .5 * blackHoleFade(L) : 0
      const planetComparison = terrestrialBodies.has(entry.subject.data.visual) ? terrestrial : 0
      const planck = entry.subject.data.visual === 'planck'
      const labelLimit = entry.subject.data.visual === 'string' ? .68 : .5
      const zoomOutLimit = entry.subject.data.visual === 'hurricane' ? .5 : 1
      let fade = planck ? smoothstep((entry.opacity - .15) / .45)
        : entry.opacity * smoothstep((entry.offset + zoomOutLimit + solarCompanion + .25 * planetComparison) / .12)
          * smoothstep((labelLimit - entry.offset + .55 * planetComparison) / .10)
      if (fade > 0 && entry.distance > 0 && (!entry.behindEarth || entry === current) && placeLabel(entry, occupied, size.width, size.height)) {
        const r = entry.labelRect
        occupied.push(r)
        el.style.transform = `translate3d(${Math.round(r.left)}px,${Math.round(r.top)}px,0)`
      } else fade = 0
      // A rejected label frees its space immediately; accepted labels ease in.
      entry.labelOpacity = fade === 0 ? 0 : entry.labelOpacity + (fade - entry.labelOpacity) * -Math.expm1(-14 * dt)
      el.style.opacity = String(entry.labelOpacity)
      el.style.visibility = entry.labelOpacity > .008 ? 'visible' : 'hidden'
      if (entry === current && fade > 0) occupied.push(entry.rect)
    }
    if (L < COSMIC_CARD_FROM && zoomCardFollowing(state)) {
      const visible = (entry: ProjectedSubject) => {
        const { rect, subject, offset, opacity, distance, behindEarth } = entry
        return subject.data.layer !== 'cosmic' && Math.abs(offset) < 1
          && opacity > .2 && distance > 0 && !behindEarth && Number.isFinite(rect.left)
          && rect.right > 0 && rect.left < size.width && rect.bottom > 0 && rect.top < size.height
      }
      // The labels already give priority to objects whose size is closest to the view.
      const next = order.find(visible)
      const previous = order.find(entry => entry.subject.data.id === state.selected && visible(entry))
      if (next && (!previous || Math.abs(next.offset) + .045 < Math.abs(previous.offset))) {
        state.selectZoomCard(next.subject.data.id)
      }
    }
    const tag = nucleus.current
    if (tag) {
      let alpha = smoothstep((L + 13.1) / .75) * (1 - smoothstep((L + 9.7) / .55))
      // Share the hydrogen marker's projection, while avoiding the other labels.
      if (alpha > 0) {
        point.set(0, 0, 0).project(camera)
        const left = (.5 + point.x * .5) * size.width + 10
        const center = (.5 - point.y * .5) * size.height
        const right = left + tag.offsetWidth, height = tag.offsetHeight
        const top = [center + 7, center + 34, center - height - 12].find(top => top >= 8 && top + height <= size.height - 8
          && !blocks.some(block => intersects(block, { left, top, right, bottom: top + height }, 5))
          && !entries.some(entry => entry.labelOpacity > .008 && intersects(entry.labelRect, { left, top, right, bottom: top + height }, 4)))
        if (point.z < -1 || point.z > 1 || left < 8 || right > size.width - 8 || top === undefined) alpha = 0
        else tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`
      }
      tag.style.opacity = String(alpha)
      tag.style.visibility = alpha > .008 ? 'visible' : 'hidden'
    }
  }, -.5)
  const select = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    // Ignore the click that ends an orbit drag, and models faded out of view.
    if (e.delta > 6) return
    for (let o: Object3D | null = e.object; o; o = o.parent) if (!o.visible) return
    e.stopPropagation()
    useScaleStore.getState().select(id, true)
  }
  return <>{subjects.map(s => s.model &&
    <primitive key={s.data.id} object={s.model} name={s.data.name} onClick={select(s.data.id)} />)}</>
}

