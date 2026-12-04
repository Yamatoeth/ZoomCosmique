import { Vector3 } from 'three'
import { betelgeuse, clusters, featuredGalaxies, GALACTIC_CENTER_DISTANCE, localGroup, LY, nearbyStars, skyPosition } from '../../data/cosmos'
import { HELIOPAUSE, LOCAL_CLOUD_RADIUS, PROXIMA_DISTANCE } from '../../data/interstellar'
import { AU } from '../../data/orbits'
import type { CosmicKind } from '../../data/objects'
import { spacePosition } from '../space/layout'
import { probes } from '../../data/probes'

/** The Sun, origin of every sky position (metres, scene frame). */
export const SUN = spacePosition('soleil').clone()
/** The galactic centre lies along +X from the Sun. */
export const GALACTIC_CENTER = SUN.clone().add(new Vector3(GALACTIC_CENTER_DISTANCE * LY, 0, 0))
/** M87 in the Virgo Cluster, at the direction and distance measured by Hubble. */
export const M87_POSITION = SUN.clone().add(skyPosition(featuredGalaxies.find(g => g.id === 'galaxie-m87')!))

/** Betelgeuse, about 550 light-years away in Orion. */
export const BETELGEUSE = SUN.clone().add(skyPosition(betelgeuse))
export const PROXIMA = SUN.clone().add(skyPosition(nearbyStars.find(star => star.id === 'proxima')!))
export const PROXIMA_MIDPOINT = SUN.clone().lerp(PROXIMA, .5)
export const VOYAGER = SUN.clone(), SEDNA_APHELION_POSITION = SUN.clone()
/** Outbound spacecraft, moved with the simulated date. */
export const PROBES: Record<string, Vector3> = Object.fromEntries(probes.map(probe => [probe.id, SUN.clone()]))
const sednaCenter = new Vector3()
let ephemeridesReadyAt: number | undefined

/** Moves Voyager 1 as the simulated date changes. */
export function moveVoyager(voyagerOffset: Vector3) {
  VOYAGER.copy(SUN).add(voyagerOffset)
}

export function setEphemerisAnchors(voyagerOffset: Vector3, sednaOffsetAU: Vector3, aphelionAU: Vector3) {
  VOYAGER.copy(SUN).add(voyagerOffset)
  sednaCenter.copy(sednaOffsetAU).multiplyScalar(AU)
  SEDNA_APHELION_POSITION.copy(SUN).addScaledVector(aphelionAU, AU)
  ephemeridesReadyAt = performance.now()
}

const andromeda = skyPosition(localGroup.find(g => g.id === 'andromede')!)
const greatAttractor = skyPosition(clusters.find(c => c.id === 'norma')!)

/** Framing anchors of the cosmic structures, in metres. */
const anchors: Record<CosmicKind, Vector3> = {
  oort: SUN,
  neighbours: SUN,
  milkyway: GALACTIC_CENTER,
  // Roughly the barycentre of the Milky Way and Andromeda.
  localgroup: SUN.clone().addScaledVector(andromeda, .42),
  // Laniakea's heart lies towards the Great Attractor.
  laniakea: SUN.clone().addScaledVector(greatAttractor, .6),
  // The observable universe is, by definition, centred on us.
  universe: SUN,
  m87: M87_POSITION,
  heliosphere: SUN,
  voyager: VOYAGER,
  sedna: SEDNA_APHELION_POSITION,
  'proxima-distance': PROXIMA_MIDPOINT,
  'local-cloud': SUN,
}

export const cosmicPosition = (kind: CosmicKind) => anchors[kind]

const ss = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
const band = (L: number, from: number, to: number, ease: number) => ss((L - from) / ease) * (1 - ss((L - to) / ease))
const aim = new Vector3()
export const ephemeridesBlend = () => ephemeridesReadyAt === undefined ? 0 : ss((performance.now() - ephemeridesReadyAt) / 900)

/** Radius reserved for the interstellar landmark near its comparison scale. */
export function interstellarFramingRadius(L: number) {
  return Math.max(
    HELIOPAUSE * band(L, 13.05, 13.55, .38),
    sednaCenter.length() * 1.15 * band(L, 13.6, 14.3, .45) * ephemeridesBlend(),
    PROXIMA_DISTANCE * .5 * band(L, 16.3, 16.75, .35),
    LOCAL_CLOUD_RADIUS * band(L, 17.25, 17.66, .4),
  )
}

/**
 * Offset of the aim point from the Sun, in metres. Each structure takes the
 * centre of the frame only once it nearly fits on screen, so the camera glides
 * a fraction of a screen at a time.
 */
export function cosmicAim(L: number) {
  aim.set(0, 0, 0)
  const sampled = ephemeridesBlend()
  const traveller = band(L, 12.95, 13.62, .52) * .24 * sampled
  aim.addScaledVector(VOYAGER, traveller).addScaledVector(SUN, -traveller)
  aim.addScaledVector(sednaCenter, band(L, 13.55, 14.32, .51) * .8 * sampled)
  const nearest = band(L, 16.1, 16.75, .52)
  aim.addScaledVector(PROXIMA_MIDPOINT, nearest).addScaledVector(SUN, -nearest)
  if (L < 17.6) return aim
  // Leaving the Sun's neighbourhood, glide to the middle of the Sun–Betelgeuse
  // segment so that both stars and the distance between them share the frame.
  const toBetelgeuse = band(L, 18.1, 20.3, .6) * .5
  aim.addScaledVector(BETELGEUSE, toBetelgeuse).addScaledVector(SUN, -toBetelgeuse)
  aim.addScaledVector(GALACTIC_CENTER, band(L, 20.1, 22.5, .9)).addScaledVector(SUN, -band(L, 20.1, 22.5, .9))
  aim.addScaledVector(anchors.localgroup, band(L, 22.5, 24.3, .7)).addScaledVector(SUN, -band(L, 22.5, 24.3, .7))
  aim.addScaledVector(anchors.laniakea, band(L, 24.3, 25.7, .6)).addScaledVector(SUN, -band(L, 24.3, 25.7, .6))
  return aim
}
