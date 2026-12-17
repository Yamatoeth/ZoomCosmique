import { create } from 'zustand'
import { Vector3 } from 'three'
import { focusHeight } from '../core/focus'
import { clamp, FREE_ZOOM, MAX_L, MIN_L, smoothstep, springScale, zoomPath, type WorldPoint, type ZoomPath } from '../core/scaleMath'
import { cameraAim } from '../core/cameraAim'
import { visitTarget } from '../core/visitTargets'
import { objects } from '../data/objects'
import { m87, sagittarius } from '../data/blackHoles'

/**
 * Flight to a visited object along one continuous zoom-and-pan curve. `origin` is the world
 * point the camera framed at take-off (metres); the view travels from it to the object.
 */
export interface Flight { path: ZoomPath; duration: number; elapsed: number; origin: WorldPoint }
const visitPoint = new Vector3()
const easeSine = (t: number) => (1 - Math.cos(Math.PI * clamp(t, 0, 1))) / 2
/** Seconds for a path: short hops stay quick, the longest trips last a little over four seconds. */
export const flightDuration = (length: number) => clamp(1.2 + .11 * length, 1.6, 4.2)

interface ScaleState {
  L: number
  /** Speed of the scale, in decades per second. */
  Lv: number
  targetL: number
  focusWorld: WorldPoint
  /** Object whose info card is open. */
  selected: string | null
  /** An open card follows the foreground during relative zoom. */
  followZoom: boolean
  touring: boolean
  tourPaused: boolean
  tourIndex: number
  tourRevision: number
  sliderJump: boolean
  /** Object with a real position the camera has flown to (« Y aller »). */
  visit: { id: string; scale: number } | null
  /** 0 → 1 while flying to the object, 1 → 0 when leaving it. */
  visitBlend: number
  /** Weight of the visit in the framing: the blend, faded when zooming far out. */
  visitWeight: number
  flight: Flight | null
  leaving: boolean
  /** Scale the visitor was at before « Y aller », restored by « Retour au parcours ». */
  returnL: number | null
  /** Families whose markers and labels are hidden in the scene. */
  hiddenFamilies: string[]
  showPlanetOrbits: boolean
  togglePlanetOrbits: () => void
  showSmallBodyOrbits: boolean
  toggleSmallBodyOrbits: () => void
  visitTo: (id: string, attempt?: number) => void
  leaveVisit: () => void
  toggleFamily: (family: string) => void
  /** User zoom: relative, cancels the guided tour. */
  zoomBy: (delta: number) => void
  /** User jump to an absolute scale (slider): cancels the guided tour. */
  jumpTo: (L: number) => void
  /** Programmatic target, used by the tour. */
  setTarget: (L: number, snap?: boolean) => void
  /** Opens a card; with `frame`, zooms to the object's own scale. */
  select: (id: string | null, frame?: boolean) => void
  selectZoomCard: (id: string) => void
  setTouring: (touring: boolean) => void
  toggleTourPause: () => void
  seekTourStop: (index: number) => void
  advance: (dt: number) => void
}

/** Scale at which an object is framed on its own. */
export const frameScale = (id: string) => {
  if (id === m87.id) return m87.scale
  if (id === sagittarius.id) return sagittarius.scale
  const object = objects.find(o => o.id === id)
  return object ? clamp(Math.log10(object.sizeMeters) + .08, MIN_L, MAX_L) : null
}

export const zoomCardFollowing = (state: ScaleState) =>
  state.followZoom && state.selected !== null && !state.visit && !state.touring && state.L !== state.targetL

export const useScaleStore = create<ScaleState>((set, get) => ({
  L: 0,
  Lv: 0,
  targetL: 0,
  focusWorld: [0, focusHeight(0), 0],
  selected: null,
  followZoom: false,
  touring: false,
  tourPaused: false,
  tourIndex: 0,
  tourRevision: 0,
  sliderJump: false,
  visit: null,
  visitBlend: 0,
  visitWeight: 0,
  flight: null,
  leaving: false,
  returnL: null,
  hiddenFamilies: [],
  showPlanetOrbits: true,
  togglePlanetOrbits: () => set(({ showPlanetOrbits }) => ({ showPlanetOrbits: !showPlanetOrbits })),
  showSmallBodyOrbits: false,
  toggleSmallBodyOrbits: () => set(({ showSmallBodyOrbits }) => ({ showSmallBodyOrbits: !showSmallBodyOrbits })),
  visitTo: (id, attempt = 0) => {
    const target = visitTarget(id)
    const { L } = get()
    const position = target?.position(visitPoint)
    // Orbits may still be loading: try again shortly rather than ignoring the request.
    if (target && !position && attempt < 20) { setTimeout(() => get().visitTo(id, attempt + 1), 250); return }
    if (!target || !position) return
    // Start from what the camera frames now, so a chained visit leaves from the last object.
    const { focusWorld } = get()
    const origin = cameraAim.ready ? cameraAim.point.clone() : new Vector3(...focusWorld)
    const path = zoomPath(L, target.scale, position.distanceTo(origin))
    const flight: Flight = { path, duration: flightDuration(path.length), elapsed: 0, origin: [origin.x, origin.y, origin.z] }
    set(({ visit, returnL }) => ({ visit: { id, scale: target.scale }, flight,
      leaving: false, selected: id, followZoom: false, touring: false, sliderJump: false, returnL: visit ? returnL : L }))
  },
  leaveVisit: () => set(({ visit, returnL, targetL }) => visit
    ? { leaving: true, flight: null, selected: null, followZoom: false, targetL: returnL ?? targetL, returnL: null } : {}),
  toggleFamily: (family) => set(({ hiddenFamilies }) => ({
    hiddenFamilies: hiddenFamilies.includes(family) ? hiddenFamilies.filter(f => f !== family) : [...hiddenFamilies, family],
  })),
  zoomBy: (delta) => set(({ targetL, selected }) => ({
    targetL: clamp(targetL + delta, MIN_L, MAX_L), followZoom: selected !== null, touring: false, sliderJump: false, flight: null,
  })),
  jumpTo: (L) => set(({ visit }) => ({
    targetL: clamp(L, MIN_L, MAX_L), followZoom: false, touring: false, sliderJump: true, flight: null, leaving: Boolean(visit),
  })),
  setTarget: (L, snap = false) => {
    const targetL = clamp(L, MIN_L, MAX_L)
    set(snap ? { L: targetL, Lv: 0, targetL, focusWorld: [0, focusHeight(targetL), 0], followZoom: false, sliderJump: false }
      : { targetL, followZoom: false, sliderJump: false })
  },
  select: (id, frame = false) => {
    const L = id && frame ? frameScale(id) : null
    set(L === null ? { selected: id, followZoom: false }
      : { selected: id, followZoom: false, targetL: L, touring: false, sliderJump: false })
  },
  selectZoomCard: (id) => {
    const state = get()
    if (zoomCardFollowing(state) && state.selected !== id) set({ selected: id })
  },
  setTouring: (touring) => set(({ L, tourRevision }) =>
    ({ touring, tourPaused: false, tourIndex: 0, tourRevision: tourRevision + 1, targetL: L, Lv: 0, selected: null, followZoom: false, sliderJump: false })),
  toggleTourPause: () => set(({ L, tourPaused, touring }) =>
    touring ? { tourPaused: !tourPaused, targetL: L, Lv: 0 } : {}),
  seekTourStop: (tourIndex) => set(({ L, touring, tourRevision }) => touring
    ? { tourIndex, tourRevision: tourRevision + 1, tourPaused: false, targetL: L, Lv: 0, selected: null } : {}),
  advance: (dt) => {
    const state = get()
    // Nothing moves: keep the store quiet so subscribers are not woken every frame.
    if (!state.flight && !state.leaving && !state.visit && state.L === state.targetL) return
    let { visit, visitBlend, flight, leaving, targetL } = state
    if (flight) {
      // Scripted scale while flying; any user zoom or tour cancels the flight.
      // Zoom and travel come from the same point of the curve, so neither ever stops alone.
      flight = { ...flight, elapsed: flight.elapsed + dt }
      const point = flight.path.at(flight.path.length * easeSine(flight.elapsed / flight.duration))
      targetL = clamp(point.L, MIN_L, MAX_L)
      visitBlend = point.travelled
      if (flight.elapsed >= flight.duration) { flight = null; visitBlend = 1 }
    } else if (leaving) {
      visitBlend = Math.max(0, visitBlend - dt / .9)
      if (visitBlend === 0) { visit = null; leaving = false }
    }
    // In flight the scale sits exactly on the curve: a lagging zoom would make the travel look
    // several times too fast. The spring takes over afterwards with the curve's last speed.
    const { L, velocity: Lv } = flight ? { L: targetL, velocity: dt > 0 ? (targetL - state.L) / dt : 0 }
      : springScale(state.L, state.Lv, targetL, dt, FREE_ZOOM)
    // Zooming far out of a visited object hands the camera back to the usual path.
    if (visit && !flight && !leaving && L > visit.scale + 3.1) { visit = null; visitBlend = 0 }
    // In flight the weight is the share of the trip covered; afterwards, zooming far out fades it.
    const visitWeight = !visit ? 0 : flight ? visitBlend : visitBlend * (1 - smoothstep((L - visit.scale - 1.5) / 1.5))
    const target = visit ? visitTarget(visit.id) : null
    const position = visitWeight > 1e-3 ? target?.position(visitPoint) : null
    // During a visit the scene is re-centred on the object, so its surroundings keep
    // full double precision even millions of kilometres from the usual focus.
    const focusWorld: WorldPoint = position ? [position.x, position.y, position.z] : [0, focusHeight(L), 0]
    set({ L, Lv, targetL, focusWorld, visit, visitBlend, visitWeight, flight, leaving })
  },
}))

// Development helper: jump to a scale from the console, e.g. __scale.getState().jumpTo(21).
if (import.meta.env.DEV) (window as unknown as { __scale: typeof useScaleStore }).__scale = useScaleStore
