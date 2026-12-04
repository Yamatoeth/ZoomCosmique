import { buildTextures } from './textures.mjs'
import { buildStars } from './stars.mjs'
import { buildGalaxies } from './galaxies.mjs'
import { buildEphemerides } from './ephemerides.mjs'
import { buildSmallBodies } from './smallbodies.mjs'
import { buildClusters } from './clusters.mjs'
import { buildGalacticObjects } from './galactic-objects.mjs'
import { buildDesi } from './desi.mjs'
import { buildSatellites } from './satellites.mjs'
import { buildExoplanets } from './exoplanets.mjs'

await buildTextures()
await buildStars()
await buildGalaxies()
await buildEphemerides()
await buildSmallBodies()
await buildClusters()
await buildGalacticObjects()
await buildDesi()
await buildSatellites()
await buildExoplanets()
