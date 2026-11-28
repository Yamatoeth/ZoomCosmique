import { create } from 'zustand'
import { Vector3 } from 'three'
import { focusHeight } from '../core/focus'
import { clamp, dampScale, MAX_L, MIN_L, smoothstep, type WorldPoint } from '../core/scaleMath'
import { visitTarget } from '../core/visitTargets'
import { objects } from '../data/objects'
import { m87 } from '../data/blackHoles'

/** Flight to a visited object: zoom out, travel, zoom back in. */
interface Flight { from: number; peak: number; to: number; elapsed: number; up: number; down: number }
const visitPoint = new Vector3()
const easeInOut = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

interface ScaleState {
  L: number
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
  const object = objects.find(o => o.id === id)
  return object ? clamp(Math.log10(object.sizeMeters) + .08, MIN_L, MAX_L) : null
}

export const zoomCardFollowing = (state: ScaleState) =>
  state.followZoom && state.selected !== null && !state.visit && !state.touring && state.L !== state.targetL

export const useScaleStore = create<ScaleState>((set, get) => ({
  L: 0,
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
    const { L, focusWorld } = get()
    const position = target?.position(visitPoint)
    // Orbits may still be loading: try again shortly rather than ignoring the request.
    if (target && !position && attempt < 20) { setTimeout(() => get().visitTo(id, attempt + 1), 250); return }
    if (!target || !position) return
    // Zoom out until both the current view and the object fit, then dive in.
    const separation = position.distanceTo(new Vector3(...focusWorld))
    const peak = clamp(Math.max(L, target.scale, Math.log10(Math.max(separation, 1)) + .55), MIN_L, MAX_L)
    // A few seconds at most, however many decades separate the two.
    const up = Math.min(3.2, Math.max(.5, (peak - L) / 2.4)), down = Math.min(3, Math.max(.8, (peak - target.scale) / 2))
    set(({ visit, returnL }) => ({ visit: { id, scale: target.scale }, flight: { from: L, peak, to: target.scale, elapsed: 0, up, down },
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
    set(snap ? { L: targetL, targetL, focusWorld: [0, focusHeight(targetL), 0], followZoom: false, sliderJump: false }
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
    ({ touring, tourPaused: false, tourIndex: 0, tourRevision: tourRevision + 1, targetL: L, selected: null, followZoom: false, sliderJump: false })),
  toggleTourPause: () => set(({ L, tourPaused, touring }) =>
    touring ? { tourPaused: !tourPaused, targetL: L } : {}),
  seekTourStop: (tourIndex) => set(({ L, touring, tourRevision }) => touring
    ? { tourIndex, tourRevision: tourRevision + 1, tourPaused: false, targetL: L, selected: null } : {}),
  advance: (dt) => {
    const state = get()
    // Nothing moves: keep the store quiet so subscribers are not woken every frame.
    if (!state.flight && !state.leaving && !state.visit && state.L === state.targetL) return
    let { visit, visitBlend, flight, leaving, targetL } = state
    if (flight) {
      // Scripted scale while flying; any user zoom or tour cancels the flight.
      flight = { ...flight, elapsed: flight.elapsed + dt }
      const { from, peak, to, elapsed, up, down } = flight
      targetL = elapsed < up ? from + (peak - from) * easeInOut(elapsed / up)
        : peak + (to - peak) * easeInOut(Math.min(1, (elapsed - up) / down))
      visitBlend = smoothstep(elapsed / (up + down * .45))
      if (elapsed >= up + down) flight = null
    } else if (leaving) {
      visitBlend = Math.max(0, visitBlend - dt / .9)
      if (visitBlend === 0) { visit = null; leaving = false }
    }
    const L = flight ? dampScale(state.L, targetL, dt * 2.2) : dampScale(state.L, targetL, dt)
    // Zooming far out of a visited object hands the camera back to the usual path.
    if (visit && !flight && !leaving && L > visit.scale + 3.1) { visit = null; visitBlend = 0 }
    const visitWeight = visit ? visitBlend * (1 - smoothstep((L - visit.scale - 1.5) / 1.5)) : 0
    const target = visit ? visitTarget(visit.id) : null
    const position = visitWeight > 1e-3 ? target?.position(visitPoint) : null
    // During a visit the scene is re-centred on the object, so its surroundings keep
    // full double precision even millions of kilometres from the usual focus.
    const focusWorld: WorldPoint = position ? [position.x, position.y, position.z] : [0, focusHeight(L), 0]
    set({ L, targetL, focusWorld, visit, visitBlend, visitWeight, flight, leaving })
  },
}))

// Development helper: jump to a scale from the console, e.g. __scale.getState().jumpTo(21).
if (import.meta.env.DEV) (window as unknown as { __scale: typeof useScaleStore }).__scale = useScaleStore
