import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { CAMERA_DISTANCE, clamp, smoothDamp, smoothstep } from '../core/scaleMath'
import { cameraAim } from '../core/cameraAim'
import { useReducedMotion } from '../core/useReducedMotion'
import { useScaleStore } from '../state/useScaleStore'
import { dinosaurComparison, GroundFrame } from '../core/groundFraming'
import { AzimuthDeclutter } from '../core/declutter'
import { visitTarget } from '../core/visitTargets'
import type { GroundSubject } from '../scene/ground/catalogue'
import { terrestrialComparison } from '../scene/space/layout'
import { recordMotion } from '../core/motionProbe'

const RAD = Math.PI / 180
const probeAim = new Vector3()
type Finger = { x: number; y: number }

/** Furthest tilt around the planet comparison: past the pole the image would flip over. */
const TILT_LIMIT = 85 * RAD

function span(pointers: Map<number, Finger>) {
  const [a, b] = pointers.values()
  return a && b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 1
}

export function ScaleControls({ subjects }: { subjects?: GroundSubject[] }) {
  const canvas = useThree((s) => s.gl.domElement)
  // `tilt`: the visitor's own tilt around the planet comparison, added on top of the
  // overhead view that scale imposes there.
  const orbit = useRef({ az: 0, el: 3 * RAD, tilt: 0, vx: 0, vy: 0, down: false })
  const framing = useRef(new GroundFrame())
  // Time of the last user input; after a few idle seconds the view drifts slowly.
  const lastInput = useRef(performance.now())
  const reducedMotion = useReducedMotion()
  const drawerOffset = useRef(0)
  const smoothAim = useRef({ x: 0, y: 0, z: 0, setback: 0, ready: false })
  const declutter = useRef(new AzimuthDeclutter())
  const visitPoint = useRef(new Vector3())
  // The tilt the scale imposes (looking down on the planets, rising over the orbits) eases in
  // on a spring, so a fast zoom never swings the view on a single frame. Dragging stays direct.
  const tilt = useRef({ value: 0, velocity: 0, ready: false })
  useEffect(() => {
    const state = orbit.current
    const fingers = new Map<number, Finger>()
    let lastMove = 0
    const zoom = useScaleStore.getState().zoomBy
    const touch = () => { lastInput.current = performance.now() }
    function wheel(e: WheelEvent) {
      if (document.querySelector('dialog[open]') || (e.target instanceof Element && e.target.closest('.info-card'))) return
      e.preventDefault()
      touch()
      const pixels = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1
      zoom(e.deltaY * pixels * 0.0012)
    }
    function down(e: PointerEvent) {
      if (e.button !== 0) return
      touch()
      canvas.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      state.down = true
      state.vx = state.vy = 0
      lastMove = e.timeStamp
    }
    function move(e: PointerEvent) {
      const p = fingers.get(e.pointerId)
      if (!p) return
      const oldSpan = fingers.size === 2 ? span(fingers) : 0
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (fingers.size === 2) zoom(Math.log10(oldSpan / span(fingers)))
      if (fingers.size === 1) {
        const factor = 3 / Math.max(320, canvas.clientHeight)
        const dt = clamp((e.timeStamp - lastMove) / 1000, 1 / 120, 0.1)
        state.az -= dx * factor
        // Around the planet comparison the vertical drag tilts the view freely.
        if (terrestrialComparison(useScaleStore.getState().L) > .5) state.tilt = clamp(state.tilt + dy * factor, -2 * TILT_LIMIT, 2 * TILT_LIMIT)
        else state.el = clamp(state.el + dy * factor, -10 * RAD, 80 * RAD)
        state.vx = clamp(-dx * factor / dt, -4, 4)
        state.vy = clamp(dy * factor / dt, -4, 4)
      }
      lastMove = e.timeStamp
    }
    function up(e: PointerEvent) {
      if (!fingers.delete(e.pointerId)) return
      state.down = fingers.size > 0
      if (e.timeStamp - lastMove > 100 || e.type !== 'pointerup') state.vx = state.vy = 0
    }
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')
        || (e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable]'))) return
      touch()
      if (['+', '=', 'ArrowUp', '-', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        zoom(e.key === '-' || e.key === 'ArrowDown' ? 0.25 : -0.25)
      }
    }
    // On the window so the wheel also works over labels, cards and the slider.
    window.addEventListener('wheel', wheel, { passive: false })
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('lostpointercapture', up)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', wheel)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('lostpointercapture', up)
      window.removeEventListener('keydown', key)
    }
  }, [canvas])

  useFrame(({ camera, size }, dt) => {
    useScaleStore.getState().advance(dt)
    const o = orbit.current
    if (o.down) lastInput.current = performance.now()
    else {
      // Idle drift: a slow orbit that eases in after five quiet seconds.
      const idle = (performance.now() - lastInput.current) / 1000
      if (!reducedMotion) o.az += dt * .03 * smoothstep((idle - 5) / 3)
      const decay = Math.exp(-7 * dt)
      o.az += o.vx * (1 - decay) / 7
      if (terrestrialComparison(useScaleStore.getState().L) > .5) o.tilt = clamp(o.tilt + o.vy * (1 - decay) / 7, -2 * TILT_LIMIT, 2 * TILT_LIMIT)
      else o.el = clamp(o.el + o.vy * (1 - decay) / 7, -10 * RAD, 80 * RAD)
      o.vx *= decay
      o.vy *= decay
    }
    let elevation = o.el
    let lift = 0
    let setback = 0
    let targetX = 0, targetZ = 0
    let az = o.az
    if (subjects) {
      const { L, focusWorld, selected, visit, visitWeight, flight } = useScaleStore.getState()
      if (camera instanceof PerspectiveCamera) {
        const stage = size.width <= 650 ? document.querySelector('.hud-stage')?.getBoundingClientRect() : null
        const target = stage ? clamp((size.height - stage.top - stage.bottom) / 2, 0, size.height * .29) : 0
        const previous = drawerOffset.current
        // Keep the subject in the visible stage while preserving its measured scale.
        const offset = reducedMotion || Math.abs(target - previous) < .2
          ? target : previous + (target - previous) * -Math.expm1(-10 * dt)
        drawerOffset.current = offset
        if (offset === 0) {
          if (camera.view?.enabled) camera.clearViewOffset()
        } else if (!camera.view?.enabled || camera.view.offsetY !== offset
          || camera.view.fullWidth !== size.width || camera.view.fullHeight !== size.height) {
          camera.setViewOffset(size.width, size.height, 0, offset, size.width, size.height)
        }
      }
      const unit = 10 ** L
      const groundY = -focusWorld[1] / unit
      const launch = smoothstep((L - 1.4) / 4) * (1 - smoothstep((L - 6.65) / 1.0))
      elevation += (70 * RAD - elevation) * launch
      // A shallow overhead view reveals wings and flippers around the 10–100 m scales.
      elevation += 14 * RAD * (1 - elevation / (80 * RAD)) * smoothstep((L - .9) / .55) * (1 - smoothstep((L - 2.3) / .85))
      elevation += 13 * RAD * (1 - elevation / (80 * RAD)) * dinosaurComparison(L)
      // Rise above the ecliptic so the orbits open up instead of being seen edge-on.
      // Additive, so dragging still changes the elevation.
      elevation += 48 * RAD * smoothstep((L - 9.5) / 1.3) * (1 - Math.max(0, elevation) / (85 * RAD))
      // Keep the comparison arc open during a full turn around its horizontal plane.
      const comparison = terrestrialComparison(L)
      elevation = Math.max(elevation, 55 * RAD * comparison)
      const imposed = elevation - o.el, eased = tilt.current
      if (!eased.ready || reducedMotion) Object.assign(eased, { value: imposed, velocity: 0, ready: true })
      else Object.assign(eased, smoothDamp(eased.value, imposed, eased.velocity, .32, 150 * RAD, dt))
      elevation = o.el + eased.value
      // The visitor's tilt, direct like the drag: down into the plane of the planets, the
      // giants of the comparison show up behind them. Forgotten once the comparison is left.
      if (comparison === 0) o.tilt = 0
      else {
        o.tilt = clamp(o.tilt, -TILT_LIMIT - elevation, TILT_LIMIT - elevation)
        elevation = clamp(elevation + o.tilt * comparison, -TILT_LIMIT, TILT_LIMIT)
      }
      // Shift the optical frame while the metric anchor travels inside Earth.
      // The orbit retains its 50° field and fixed radius about this frame.
      lift = Math.max(0, groundY - .30 - .42 * smoothstep((L - 6.25) / .75))
      const portrait = Math.min(1, size.width / size.height)
      // The hiker's wide setback fades out on the way down to the microscopic world.
      setback = 1.7 * (1 - smoothstep((L - .22) / 1.6)) * smoothstep((L + 1.8) / 1.2)
        + 1.05 / portrait * smoothstep((L - 6.25) / .7) * (1 - smoothstep((L - 7.35) / .95))
      // A visited object (« Y aller ») takes over the frame by its weight.
      // In flight the aim travels in a straight line from the take-off point to the object.
      const visited = visit && (visitWeight > 0 || flight) ? visitTarget(visit.id) : null
      const visitPosition = visited?.position(visitPoint.current)
      framing.current.update(subjects, L, focusWorld, size.width / size.height, lift, CAMERA_DISTANCE + setback,
        visited && visitPosition ? { position: visitPosition, sizeMeters: visited.sizeMeters, weight: visitWeight, from: flight?.origin } : undefined)
      targetX = framing.current.target.x
      lift = framing.current.target.y
      targetZ = framing.current.target.z
      setback = framing.current.distance - CAMERA_DISTANCE
      // Glide between subjects instead of snapping: ease the aim point in world
      // metres, but never let it lag more than half a screen behind the framing.
      const aim = smoothAim.current
      const wx = targetX * unit + focusWorld[0], wy = lift * unit + focusWorld[1], wz = targetZ * unit + focusWorld[2]
      if (!aim.ready || reducedMotion) Object.assign(aim, { x: wx, y: wy, z: wz, setback, ready: true })
      else {
        // A flight's curve is already smooth: follow it exactly instead of trailing behind.
        const follow = flight ? 1 : -Math.expm1(-3.2 * dt)
        let dx = aim.x - wx, dy = aim.y - wy, dz = aim.z - wz
        const lag = Math.hypot(dx, dy, dz), maxLag = .5 * unit
        if (lag > maxLag) { const k = maxLag / lag; dx *= k; dy *= k; dz *= k }
        aim.x = wx + dx * (1 - follow); aim.y = wy + dy * (1 - follow); aim.z = wz + dz * (1 - follow)
        aim.setback += (setback - aim.setback) * follow
      }
      cameraAim.point.set(aim.x, aim.y, aim.z)
      cameraAim.ready = true
      targetX = (aim.x - focusWorld[0]) / unit
      lift = (aim.y - focusWorld[1]) / unit
      targetZ = (aim.z - focusWorld[2]) / unit
      setback = aim.setback
      // Turn around the aim point so that no landmark sits behind another.
      az = o.az + declutter.current.update(subjects, L, aim, o.az, elevation, CAMERA_DISTANCE + setback, dt,
        o.down || Math.abs(o.vx) > .05, performance.now())
      // Keep above the ground, except away from Earth during a visit.
      if (L < 6 && visitWeight < .5) {
        const minSin = (groundY + .012 - lift) / (CAMERA_DISTANCE + setback)
        elevation = Math.max(elevation, Math.asin(clamp(minSin, -1, 1)))
      }
    }
    const x = Math.cos(elevation) * Math.sin(az)
    const y = Math.sin(elevation)
    const z = Math.cos(elevation) * Math.cos(az)
    const distance = CAMERA_DISTANCE + setback
    camera.position.set(targetX + distance*x, lift + distance*y, targetZ + distance*z)
    camera.lookAt(targetX + setback*x, lift + setback*y, targetZ + setback*z)
    camera.updateMatrixWorld()
    if (import.meta.env.DEV) recordMotion(camera, useScaleStore.getState().L, dt, probeAim.set(targetX + setback*x, lift + setback*y, targetZ + setback*z), useScaleStore.getState().focusWorld)
  }, -1)
  return null
}
