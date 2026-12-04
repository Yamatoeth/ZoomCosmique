import type { SmallBodyOrbit } from '../../data/smallBodies'
import { catalogueResponse, lazyCatalogue } from '../cosmic/catalogues'

/** JPL orbital elements of the small bodies (`npm run data`). Undefined until loaded. */
export const smallBodyOrbits = lazyCatalogue(async () => {
  const data = await (await catalogueResponse('petits-corps.json')).json() as Record<string, SmallBodyOrbit>
  for (const orbit of Object.values(data)) {
    if (![orbit.epoch, orbit.e, orbit.a, orbit.i, orbit.om, orbit.w, orbit.ma, orbit.n].every(Number.isFinite) || orbit.e >= 1) {
      throw new Error('Invalid small-body orbits')
    }
  }
  return data
})

/** Real member stars of the nearby open clusters: [x, y, z (ly from the centre), r, g, b, size]. */
export const clusterStars = lazyCatalogue(async () =>
  await (await catalogueResponse('amas-etoiles.json')).json() as Record<string, number[][]>)

type StateVector = { epoch: string; positionKm: [number, number, number]; velocityKmS: [number, number, number] }

/** Orbits of the major moons and state vectors of the outbound spacecraft, from JPL Horizons (`npm run data`). */
export const satelliteData = lazyCatalogue(async () => {
  const data = await (await catalogueResponse('satellites.json')).json() as {
    moons: Record<string, import('../../data/moons').MoonOrbit>; probes: Record<string, StateVector>
  }
  for (const orbit of Object.values(data.moons)) {
    if (![orbit.epoch, orbit.aKm, orbit.e, orbit.i, orbit.om, orbit.w, orbit.ma, orbit.n].every(Number.isFinite) || orbit.e >= 1) {
      throw new Error('Invalid moon orbits')
    }
  }
  for (const state of Object.values(data.probes)) {
    if (!Number.isFinite(Date.parse(state.epoch)) || ![...state.positionKm, ...state.velocityKmS].every(Number.isFinite)) {
      throw new Error('Invalid spacecraft states')
    }
  }
  return data
})
