/**
 * Small bodies of the solar system shown at their real places. Orbital elements
 * come from the JPL Small-Body Database (`npm run data` → public/data/petits-corps.json);
 * this file holds what the API does not give: names, families, shapes and facts.
 */

export type SmallBodyFamily = 'asteroid' | 'comet' | 'dwarf'

export interface SmallBody {
  id: string
  name: string
  /** Designation queried in the JPL Small-Body Database. */
  sbdb: string
  family: SmallBodyFamily
  /** Mean diameter in kilometres (used when the database gives none). */
  diameterKm: number
  /** Relative axes of the body, for elongated or flattened shapes. */
  shape?: readonly [number, number, number]
  color: string
  fact: string
  source: { title: string; url: string }
}

const sbdb = (designation: string) => ({ title: 'JPL Small-Body Database', url: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(designation)}` })

export const smallBodies: readonly SmallBody[] = [
  { id: 'ceres', name: "Ceres", sbdb: '1', family: 'dwarf', diameterKm: 939.4, color: '#b8b3a8',
    fact: "The largest object in the asteroid belt, this 940 km dwarf planet was explored by the Dawn spacecraft, which discovered bright salt deposits in Occator crater.", source: sbdb('1') },
  { id: 'vesta', name: 'Vesta', sbdb: '4', family: 'asteroid', diameterKm: 525.4, shape: [1.1, .86, 1], color: '#c9bba3',
    fact: "Vesta (525 km) has a huge impact crater, Rheasilvia, almost as wide as the asteroid itself. Dawn studied it in 2011 and 2012.", source: sbdb('4') },
  { id: 'pallas', name: 'Pallas', sbdb: '2', family: 'asteroid', diameterKm: 512, shape: [1.08, .94, 1], color: '#a9a69d',
    fact: "Pallas (512 km) follows a steeply inclined orbit, tilted by nearly 35° relative to the plane of the planets.", source: sbdb('2') },
  { id: 'hygie', name: "Hygiea", sbdb: '10', family: 'asteroid', diameterKm: 434, color: '#8e8a83',
    fact: "Hygiea (434 km) is almost spherical and may one day be classified as a dwarf planet.", source: sbdb('10') },
  { id: 'psyche', name: "Psyche", sbdb: '16', family: 'asteroid', diameterKm: 222, shape: [1.25, .85, .8], color: '#b4a998',
    fact: "Psyche (about 220 km) is thought to be rich in metal. The Psyche spacecraft, launched in 2023, is scheduled to reach it in 2029.", source: sbdb('16') },
  { id: 'eros', name: "Eros", sbdb: '433', family: 'asteroid', diameterKm: 16.8, shape: [2.05, .67, .67], color: '#b49a7c',
    fact: "Eros, a 34 km-long peanut-shaped object, was the first asteroid a spacecraft landed on. NEAR Shoemaker touched down in 2001.", source: sbdb('433') },
  { id: 'apophis', name: 'Apophis', sbdb: '99942', family: 'asteroid', diameterKm: .34, shape: [1.3, .9, .8], color: '#9b9087',
    fact: "Apophis (about 340 m) will pass about 32,000 km above Earth’s surface on April 13, 2029, closer than geostationary satellites and without risk of impact.", source: sbdb('99942') },
  { id: 'bennu', name: 'Bennu', sbdb: '101955', family: 'asteroid', diameterKm: .49, shape: [1.04, 1, .93], color: '#6f6862',
    fact: "OSIRIS-REx collected samples from Bennu (490 m) in 2020 and brought them back to Earth in 2023.", source: sbdb('101955') },
  { id: 'ryugu', name: 'Ryugu', sbdb: '162173', family: 'asteroid', diameterKm: .9, shape: [1.05, 1, .9], color: '#5e5852',
    fact: "Japan’s Hayabusa2 returned samples from Ryugu, a roughly 900 m top-shaped asteroid, in 2020.", source: sbdb('162173') },
  { id: 'halley-comete', name: "Halley’s Comet", sbdb: '1P', family: 'comet', diameterKm: 11, shape: [1.36, .74, .74], color: '#8a7d70',
    fact: "Halley’s Comet returns about every 76 years. After traveling far past the planets, it will next come closest to the Sun in 2061.", source: sbdb('1P') },
  { id: 'hale-bopp', name: 'Hale-Bopp', sbdb: 'C/1995 O1', family: 'comet', diameterKm: 60, color: '#8c8278',
    fact: "Visible to the naked eye for 18 months in 1996 and 1997, Hale-Bopp has an unusually large nucleus estimated at around 60 km.", source: sbdb('C/1995 O1') },
  { id: '67p', name: "67P/Churyumov–Gerasimenko", sbdb: '67P', family: 'comet', diameterKm: 3.4, shape: [1.2, .95, .85], color: '#4f4a46',
    fact: "Rosetta followed this comet from 2014 to 2016 and delivered the Philae lander to its surface.", source: sbdb('67P') },
  { id: 'encke', name: "Encke’s Comet", sbdb: '2P', family: 'comet', diameterKm: 4.8, color: '#6a625b',
    fact: "At 3.3 years, Encke has the shortest orbital period of the major comets.", source: sbdb('2P') },
  { id: 'pluton', name: "Pluto", sbdb: '134340', family: 'dwarf', diameterKm: 2376.6, color: '#d8c3a5',
    fact: "New Horizons flew past Pluto (2,377 km) in 2015 and revealed a vast heart-shaped plain of nitrogen ice.", source: sbdb('134340') },
  { id: 'eris', name: "Eris", sbdb: '136199', family: 'dwarf', diameterKm: 2326, color: '#ecebe6',
    fact: "Eris (2,326 km), nearly as large as Pluto, was discovered in 2005. Its discovery led to the creation of the dwarf planet category.", source: sbdb('136199') },
  { id: 'haumea', name: "Haumea", sbdb: '136108', family: 'dwarf', diameterKm: 1632, shape: [1.29, 1.03, .66], color: '#e6e4dd',
    fact: "Haumea spins in under four hours, stretching it into an ellipsoid. It also has a ring, discovered in 2017.", source: sbdb('136108') },
  { id: 'makemake', name: "Makemake", sbdb: '136472', family: 'dwarf', diameterKm: 1430, color: '#cf9f7c',
    fact: "Makemake, a Kuiper Belt dwarf planet around 1,430 km across, is covered with reddish methane ice.", source: sbdb('136472') },
]

/** Orbital elements written by the data script (angles in degrees, epoch as Julian day). */
export interface SmallBodyOrbit {
  epoch: number
  e: number
  a: number
  i: number
  om: number
  w: number
  ma: number
  /** Mean motion, degrees per day. */
  n: number
  diameterKm?: number
}

export const familyNames: Record<SmallBodyFamily, string> = { asteroid: 'Asteroid', comet: 'Comet', dwarf: 'Dwarf planet' }
export const familyColors: Record<SmallBodyFamily, string> = { asteroid: '#c9b79c', comet: '#9fd4ff', dwarf: '#e7c8a8' }
