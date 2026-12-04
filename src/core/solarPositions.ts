import { Vector3 } from 'three'
import { moons, type Moon, type MoonOrbit, type MoonParent } from '../data/moons'
import { objects } from '../data/objects'
import { AU } from '../data/orbits'
import { SUN } from '../scene/cosmic/anchors'
import { satelliteData, smallBodyOrbits } from '../scene/space/smallBodyData'
import { equatorialToScene } from './galactic'
import { orbitPosition, planetElements, smallBodyElements } from './kepler'

/** Planets shown at their real positions with a 3D model. Earth also keeps its dedicated comparison view. */
export const visitablePlanets = ['mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune'] as const
export type VisitablePlanet = typeof visitablePlanets[number]

export const planetDiameter = (id: string) => objects.find(object => object.id === id)!.sizeMeters
export const planetName = (id: string) => objects.find(object => object.id === id)!.name

/** Heliocentric position of a planet or of Pluto, in world metres. Null while Pluto's orbit loads. */
export function parentPosition(parent: MoonParent | VisitablePlanet, jd: number, out: Vector3): Vector3 | null {
  if (parent === 'pluton') {
    const orbit = smallBodyOrbits()?.pluton
    if (!orbit) return null
    return orbitPosition(smallBodyElements(orbit, jd), out).multiplyScalar(AU).add(SUN)
  }
  return orbitPosition(planetElements(parent, jd), out).multiplyScalar(AU).add(SUN)
}

/** Offset of a moon from its planet's centre, in metres (ecliptic J2000, two-body propagation). */
export function moonOffset(orbit: MoonOrbit, jd: number, out: Vector3) {
  return orbitPosition({ a: orbit.aKm * 1000, e: orbit.e, i: orbit.i, om: orbit.om, w: orbit.w, M: orbit.ma + orbit.n * (jd - orbit.epoch) }, out)
}

/** Distance from Earth to the Sun–Earth L2 point, in metres. */
export const L2_DISTANCE = 1.5e9
const earth = new Vector3()
/** The Sun–Earth L2 point, 1.5 million km beyond Earth on the line from the Sun (JWST's halo orbit is centred on it). */
export function l2Position(jd: number, out: Vector3) {
  parentPosition('terre', jd, earth)
  return out.copy(earth).sub(SUN).normalize().multiplyScalar(L2_DISTANCE).add(earth)
}

const parent = new Vector3()
export function moonPosition(moon: Moon, jd: number, out: Vector3): Vector3 | null {
  const orbit = satelliteData()?.moons[moon.id]
  if (!orbit || !parentPosition(moon.parent, jd, parent)) return null
  return moonOffset(orbit, jd, out).add(parent)
}

export const moonById = (id: string) => moons.find(moon => moon.id === id)

type StateVector = { epoch: string; positionKm: [number, number, number]; velocityKmS: [number, number, number] }

/** Offset of a spacecraft from the Sun in metres, at constant velocity from its JPL Horizons state vector. */
export function probeOffset(state: StateVector, jd: number, out: Vector3) {
  const seconds = ((jd - 2_440_587.5) * 86_400_000 - Date.parse(state.epoch)) / 1000
  const [x, y, z] = state.positionKm.map((value, i) => value + state.velocityKmS[i]! * seconds)
  return out.set(...equatorialToScene(x!, y!, z!)).multiplyScalar(1000)
}
