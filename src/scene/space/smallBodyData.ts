import type { SmallBodyOrbit } from '../../data/smallBodies'
import { catalogueResponse, lazyCatalogue } from '../cosmic/catalogues'

/** JPL orbital elements of the small bodies (`npm run data`). Undefined until loaded. */
export const smallBodyOrbits = lazyCatalogue(async () => {
  const data = await (await catalogueResponse('petits-corps.json')).json() as Record<string, SmallBodyOrbit>
  for (const orbit of Object.values(data)) {
    if (![orbit.epoch, orbit.e, orbit.a, orbit.i, orbit.om, orbit.w, orbit.ma, orbit.n].every(Number.isFinite) || orbit.e >= 1) {
      throw new Error('Orbites des petits corps invalides')
    }
  }
  return data
})

/** Real member stars of the nearby open clusters: [x, y, z (ly from the centre), r, g, b, size]. */
export const clusterStars = lazyCatalogue(async () =>
  await (await catalogueResponse('amas-etoiles.json')).json() as Record<string, number[][]>)
