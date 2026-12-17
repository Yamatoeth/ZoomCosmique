import { Vector3 } from 'three'
import { visitableGalaxies, LY, nearbyStars, skyPosition } from '../data/cosmos'
import { cosmicFeatures } from '../data/cosmicFeatures'
import { deepSky } from '../data/deepSky'
import { AU } from '../data/orbits'
import { smallBodies } from '../data/smallBodies'
import { surveyObject } from '../data/surveyObjects'
import { BETELGEUSE, GALACTIC_CENTER, SUN } from '../scene/cosmic/anchors'
import { BLACK_HOLE_EXTENT } from '../scene/cosmic/blackHole'
import { sagittarius } from '../data/blackHoles'
import { loadStarPositions } from '../scene/cosmic/catalogues'
import { smallBodyOrbits } from '../scene/space/smallBodyData'
import { simulatedJd } from '../state/useTimeStore'
import { orbitPosition, smallBodyElements } from './kepler'
import { moons, parentNames } from '../data/moons'
import { probes } from '../data/probes'
import { satelliteData } from '../scene/space/smallBodyData'
import { JWST } from '../data/jwst'
import { l2Position, moonPosition, parentPosition, planetDiameter, planetName, probeOffset, visitablePlanets } from './solarPositions'

/**
 * Objects with a real position that the camera can fly to (“Go to object”).
 * `position` returns world metres, or null while the data is still loading.
 */
export interface VisitTarget {
  id: string
  name: string
  /** Size used to frame the object, in metres. */
  sizeMeters: number
  /** Scale (L) at which the object is shown on its own. */
  scale: number
  /** Inside the solar system, even when zooming in to the scale of Earth objects. */
  solarSystem: boolean
  position: (out: Vector3) => Vector3 | null
}

const targets = new Map<string, VisitTarget>()
const add = (target: VisitTarget) => targets.set(target.id, target)

for (const body of smallBodies) {
  const longest = Math.max(...(body.shape ?? [1, 1, 1]))
  const size = () => (smallBodyOrbits()?.[body.id]?.diameterKm ?? body.diameterKm) * 1000 * longest
  add({
    id: body.id, name: body.name, solarSystem: true,
    get sizeMeters() { return size() },
    get scale() { return Math.log10(size()) + .2 },
    position: out => {
      const orbit = smallBodyOrbits()?.[body.id]
      if (!orbit) return null
      return orbitPosition(smallBodyElements(orbit, simulatedJd()), out).multiplyScalar(AU).add(SUN)
    },
  })
}

// Planets at their real positions, framed with a little room around the globe.
for (const planet of visitablePlanets) {
  const size = planetDiameter(planet)
  add({ id: planet, name: planetName(planet), sizeMeters: size, scale: Math.log10(size) + .35, solarSystem: true,
    position: out => parentPosition(planet, simulatedJd(), out) })
}

for (const moon of moons) {
  const size = moon.diameterKm * 1000 * Math.max(...(moon.shape ?? [1, 1, 1]))
  add({ id: moon.id, name: `${moon.name} (${parentNames[moon.parent]})`, sizeMeters: size, scale: Math.log10(size) + .3, solarSystem: true,
    position: out => moonPosition(moon, simulatedJd(), out) })
}

// Spacecraft are points: the framing span shows them against the heliosphere.
for (const probe of probes) {
  const span = 40 * AU
  add({ id: probe.id, name: probe.name, sizeMeters: span, scale: Math.log10(span) + .3, solarSystem: true,
    position: out => {
      const state = satelliteData()?.probes[probe.id]
      return state ? probeOffset(state, simulatedJd(), out).add(SUN) : null
    } })
}

// JWST: framed so that Earth, the Moon's orbit and L2 share the screen.
{
  const span = 3.4e9
  add({ id: JWST.id, name: JWST.name, sizeMeters: span, scale: Math.log10(span) + .15, solarSystem: true,
    position: out => l2Position(simulatedJd(), out) })
}

for (const object of deepSky) {
  const offset = skyPosition(object)
  const size = object.diameter * LY
  add({ id: object.id, name: object.name, sizeMeters: size, scale: Math.log10(size) + .15, solarSystem: false,
    position: out => out.copy(SUN).add(offset) })
}

for (const galaxy of visitableGalaxies) {
  const offset = skyPosition(galaxy)
  const size = galaxy.diameter * LY
  add({ id: galaxy.id, name: galaxy.name, sizeMeters: size, scale: Math.log10(size) + .12, solarSystem: false,
    position: out => out.copy(SUN).add(offset) })
}

for (const feature of cosmicFeatures) {
  const position = skyPosition(feature.location).add(SUN)
  add({
    id: feature.id, name: feature.name, sizeMeters: feature.sizeMeters,
    scale: Math.log10(feature.sizeMeters) + (feature.model === 'pulsar' ? .3 : .15),
    solarSystem: false, position: out => out.copy(position),
  })
}

for (const star of nearbyStars) {
  const fallback = skyPosition(star).add(SUN)
  // Frame the star as a point of light in the neighbourhood map.
  add({ id: star.id, name: star.name, sizeMeters: LY * .15, scale: 16, solarSystem: false,
    position: out => out.copy(loadStarPositions()?.get(star.id) ?? fallback) })
}

add({ id: 'betelgeuse', name: 'Betelgeuse', sizeMeters: 1.06e12, scale: Math.log10(1.06e12) + .1, solarSystem: false,
  position: out => out.copy(BETELGEUSE) })

// Sagittarius A* at the galactic centre, framed at its real size with its accretion disk.
{
  const span = sagittarius.sizeMeters * BLACK_HOLE_EXTENT
  add({ id: sagittarius.id, name: sagittarius.name, sizeMeters: span, scale: Math.log10(span) + .15, solarSystem: false,
    position: out => out.copy(GALACTIC_CENTER) })
}

export function visitTarget(id: string): VisitTarget | null {
  const target = targets.get(id)
  if (target) return target
  const object = surveyObject(id)
  if (!object?.positionLy) return null
  const position = object.positionLy
  // Point sources use a framing distance only. It is never presented as the object's size.
  const span = object.sizeLy ?? (object.redshift ? 180_000 : 16)
  const sizeMeters = span * LY
  return {
    id, name: object.name, sizeMeters, scale: Math.log10(sizeMeters) + .3, solarSystem: false,
    position: out => out.fromArray(position).multiplyScalar(LY).add(SUN),
  }
}

export const isVisitable = (id: string) => targets.has(id) || !!surveyObject(id)?.positionLy
