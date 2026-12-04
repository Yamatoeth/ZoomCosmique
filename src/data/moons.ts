/**
 * Major moons of the Solar System. Orbits come from JPL Horizons (`npm run data` →
 * public/data/satellites.json): osculating elements around the planet, ecliptic J2000,
 * propagated with the two-body problem. This file holds names, sizes and facts.
 */

export type MoonParent = 'mars' | 'jupiter' | 'saturne' | 'uranus' | 'neptune' | 'pluton'

export interface Moon {
  id: string
  name: string
  parent: MoonParent
  /** Mean diameter in kilometres. */
  diameterKm: number
  /** Relative axes for irregular moons. */
  shape?: readonly [number, number, number]
  color: string
  fact: string
}

export interface MoonOrbit {
  epoch: number
  aKm: number
  e: number
  i: number
  om: number
  w: number
  ma: number
  /** Mean motion in degrees per day. */
  n: number
}

export const MOON_SOURCE = { title: 'JPL · Planetary satellite physical parameters', url: 'https://ssd.jpl.nasa.gov/sats/phys_par/' }

export const parentNames: Record<MoonParent, string> = {
  mars: 'Mars', jupiter: 'Jupiter', saturne: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluton: 'Pluto',
}

export const moons: readonly Moon[] = [
  { id: 'phobos', name: 'Phobos', parent: 'mars', diameterKm: 22.5, shape: [1.2, 1, .82], color: '#7d6f63',
    fact: "Mars’s larger moon orbits only about 6,000 km above the surface, faster than Mars rotates. Tidal forces are slowly pulling it inward." },
  { id: 'deimos', name: 'Deimos', parent: 'mars', diameterKm: 12.4, shape: [1.23, 1, .85], color: '#8c8073',
    fact: "Mars’s smaller moon, about 12 km across, takes 30 hours to orbit. Both Martian moons may be captured asteroids or debris from an ancient impact." },
  { id: 'io', name: 'Io', parent: 'jupiter', diameterKm: 3643, color: '#e3cf6b',
    fact: "The most volcanically active body known. Tidal heating from Jupiter, sustained by its orbital resonance with Europa and Ganymede, powers hundreds of active volcanoes." },
  { id: 'europa', name: 'Europa', parent: 'jupiter', diameterKm: 3122, color: '#d9cdb8',
    fact: "Beneath an ice shell lies a global saltwater ocean holding more water than all of Earth’s oceans. NASA’s Europa Clipper, launched in 2024, is due to arrive in 2030." },
  { id: 'ganymede', name: 'Ganymede', parent: 'jupiter', diameterKm: 5268, color: '#9c8f80',
    fact: "The largest moon in the Solar System, wider than Mercury, and the only moon known to have its own magnetic field. ESA’s JUICE mission is planned to orbit it in the 2030s." },
  { id: 'callisto', name: 'Callisto', parent: 'jupiter', diameterKm: 4821, color: '#5f5650',
    fact: "Callisto has one of the most heavily cratered surfaces in the Solar System. It orbits outside the resonance of the other large moons and may hide an ocean deep below its crust." },
  { id: 'mimas', name: 'Mimas', parent: 'saturne', diameterKm: 396, color: '#c9c6c0',
    fact: "Its giant Herschel crater, about 140 km wide, spans more than a third of the moon’s diameter." },
  { id: 'enceladus', name: 'Enceladus', parent: 'saturne', diameterKm: 504, color: '#f4f6f8',
    fact: "Jets of water vapor and ice from its south pole feed Saturn’s E ring. Cassini flew through the plumes and found salts and organic molecules from a subsurface ocean." },
  { id: 'tethys', name: 'Tethys', parent: 'saturne', diameterKm: 1062, color: '#e2e0da',
    fact: "Made mostly of water ice, Tethys carries Ithaca Chasma, a canyon system more than 2,000 km long." },
  { id: 'dione', name: 'Dione', parent: 'saturne', diameterKm: 1123, color: '#d2cfc8',
    fact: "Bright ice cliffs crisscross Dione’s trailing hemisphere. Cassini gravity data suggest an ocean deep beneath its crust." },
  { id: 'rhea', name: 'Rhea', parent: 'saturne', diameterKm: 1527, color: '#c8c4bc',
    fact: "Saturn’s second-largest moon is a heavily cratered ball of ice and rock with a very thin exosphere of oxygen and carbon dioxide." },
  { id: 'titan', name: 'Titan', parent: 'saturne', diameterKm: 5150, color: '#d9a24e',
    fact: "The only moon with a thick atmosphere, denser than Earth’s. Seas of liquid methane and ethane cover its polar regions. Huygens landed there in 2005, and NASA’s Dragonfly rotorcraft is planned to arrive in 2034." },
  { id: 'hyperion', name: 'Hyperion', parent: 'saturne', diameterKm: 270, shape: [1.35, 1, .77], color: '#b3a28b',
    fact: "This irregular, sponge-like moon tumbles chaotically along its orbit, so its rotation cannot be predicted far ahead." },
  { id: 'iapetus', name: 'Iapetus', parent: 'saturne', diameterKm: 1469, color: '#a89e8c',
    fact: "One hemisphere is as dark as coal and the other as bright as snow. An equatorial ridge up to about 20 km high gives it a walnut-like profile." },
  { id: 'phoebe', name: 'Phoebe', parent: 'saturne', diameterKm: 213, color: '#4e4843',
    fact: "A dark, probably captured body that orbits Saturn backwards about 13 million km out. Dust from Phoebe feeds a huge, faint ring discovered in 2009." },
  { id: 'miranda', name: 'Miranda', parent: 'uranus', diameterKm: 472, color: '#bcb8b2',
    fact: "Miranda is a patchwork of grooved terrain and fault scarps. Its cliff Verona Rupes is one of the tallest known in the Solar System." },
  { id: 'ariel', name: 'Ariel', parent: 'uranus', diameterKm: 1158, color: '#c6c2bb',
    fact: "Ariel has the brightest and probably youngest surface of Uranus’s large moons, cut by long fault valleys." },
  { id: 'umbriel', name: 'Umbriel', parent: 'uranus', diameterKm: 1169, color: '#6f6b66',
    fact: "The darkest of Uranus’s large moons has an ancient, heavily cratered surface. A bright ring, Wunda, marks a crater near its equator." },
  { id: 'titania', name: 'Titania', parent: 'uranus', diameterKm: 1577, color: '#b6aea5',
    fact: "Uranus’s largest moon is cut by huge canyons, a sign that its crust stretched as its interior froze." },
  { id: 'oberon', name: 'Oberon', parent: 'uranus', diameterKm: 1523, color: '#a2968b',
    fact: "The outermost of Uranus’s major moons has an old cratered surface, with dark material on some crater floors. Voyager 2 imaged it in 1986." },
  { id: 'triton', name: 'Triton', parent: 'neptune', diameterKm: 2707, color: '#d8c9bf',
    fact: "Triton orbits Neptune backwards, a sign that it was captured from the Kuiper Belt. Voyager 2 saw dark plumes rising from its nitrogen ice in 1989." },
  { id: 'proteus', name: 'Proteus', parent: 'neptune', diameterKm: 420, color: '#6b655f',
    fact: "About 420 km across, Proteus is one of the largest irregular moons, close to the size at which gravity pulls a body into a sphere." },
  { id: 'nereid', name: 'Nereid', parent: 'neptune', diameterKm: 357, color: '#a7a19b',
    fact: "Nereid has one of the most eccentric orbits of any moon: its distance from Neptune varies between about 1.4 and 9.6 million km." },
  { id: 'charon', name: 'Charon', parent: 'pluton', diameterKm: 1212, color: '#a9a39c',
    fact: "Half Pluto’s diameter, Charon is so massive that both bodies orbit a point between them. They always show each other the same face." },
]

export const moonsOf = (parent: string) => moons.filter(moon => moon.parent === parent)
