/**
 * Major moons of the Solar System. Orbits come from JPL Horizons (`npm run data` →
 * public/data/satellites.json): osculating elements around the planet, ecliptic J2000,
 * propagated with the two-body problem. This file holds names, sizes and facts.
 */

export type MoonParent = 'terre' | 'mars' | 'jupiter' | 'saturne' | 'uranus' | 'neptune' | 'pluton'

export interface Moon {
  id: string
  name: string
  parent: MoonParent
  /** Mean diameter in kilometres. */
  diameterKm: number
  /** Relative axes for irregular moons. */
  shape?: readonly [number, number, number]
  color: string
  /** Year and discoverer. */
  discovered: string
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
  terre: 'Earth', mars: 'Mars', jupiter: 'Jupiter', saturne: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluton: 'Pluto',
}

export const moons: readonly Moon[] = [
  { id: 'lune', discovered: 'Known since prehistory', name: 'Moon', parent: 'terre', diameterKm: 3474.8, color: '#a9a9a4',
    fact: "Earth’s only natural satellite probably formed from debris after a Mars-sized body struck the young Earth. It is drifting away by about 3.8 cm a year, measured with laser reflectors left by Apollo astronauts." },
  { id: 'phobos', discovered: '1877 · Asaph Hall', name: 'Phobos', parent: 'mars', diameterKm: 22.5, shape: [1.2, 1, .82], color: '#7d6f63',
    fact: "Mars’s larger moon orbits only about 6,000 km above the surface, faster than Mars rotates. Tidal forces are slowly pulling it inward." },
  { id: 'deimos', discovered: '1877 · Asaph Hall', name: 'Deimos', parent: 'mars', diameterKm: 12.4, shape: [1.23, 1, .85], color: '#8c8073',
    fact: "Mars’s smaller moon, about 12 km across, takes 30 hours to orbit. Both Martian moons may be captured asteroids or debris from an ancient impact." },
  { id: 'io', discovered: '1610 · Galileo Galilei', name: 'Io', parent: 'jupiter', diameterKm: 3643, color: '#e3cf6b',
    fact: "The most volcanically active body known. Tidal heating from Jupiter, sustained by its orbital resonance with Europa and Ganymede, powers hundreds of active volcanoes." },
  { id: 'europa', discovered: '1610 · Galileo Galilei', name: 'Europa', parent: 'jupiter', diameterKm: 3122, color: '#d9cdb8',
    fact: "Beneath an ice shell lies a global saltwater ocean holding more water than all of Earth’s oceans. NASA’s Europa Clipper, launched in 2024, is due to arrive in 2030." },
  { id: 'ganymede', discovered: '1610 · Galileo Galilei', name: 'Ganymede', parent: 'jupiter', diameterKm: 5268, color: '#9c8f80',
    fact: "The largest moon in the Solar System, wider than Mercury, and the only moon known to have its own magnetic field. ESA’s JUICE mission is planned to orbit it in the 2030s." },
  { id: 'callisto', discovered: '1610 · Galileo Galilei', name: 'Callisto', parent: 'jupiter', diameterKm: 4821, color: '#5f5650',
    fact: "Callisto has one of the most heavily cratered surfaces in the Solar System. It orbits outside the resonance of the other large moons and may hide an ocean deep below its crust." },
  { id: 'amalthea', discovered: '1892 · Edward Emerson Barnard', name: 'Amalthea', parent: 'jupiter', diameterKm: 167, shape: [1.71, 1, .88], color: '#a8553f',
    fact: "One of the reddest objects in the Solar System. Galileo spacecraft data show it is so porous that it may be a loosely bound pile of rubble. Dust knocked off its surface feeds Jupiter’s faint gossamer ring." },
  { id: 'thebe', discovered: '1979 · Voyager 1 images (Stephen Synnott)', name: 'Thebe', parent: 'jupiter', diameterKm: 98.6, shape: [1.25, 1, .87], color: '#8a6a58',
    fact: "Thebe orbits just outside Amalthea. Dust blasted from it by meteoroid impacts spreads into the outermost of Jupiter’s gossamer rings." },
  { id: 'himalia', discovered: '1904 · Charles Dillon Perrine', name: 'Himalia', parent: 'jupiter', diameterKm: 170, color: '#7d7670',
    fact: "The largest of Jupiter’s irregular moons orbits about 11 million km out on a tilted, eccentric path. It is probably the largest fragment of an asteroid captured long ago." },
  { id: 'mimas', discovered: '1789 · William Herschel', name: 'Mimas', parent: 'saturne', diameterKm: 396, color: '#c9c6c0',
    fact: "Its giant Herschel crater, about 140 km wide, spans more than a third of the moon’s diameter." },
  { id: 'enceladus', discovered: '1789 · William Herschel', name: 'Enceladus', parent: 'saturne', diameterKm: 504, color: '#f4f6f8',
    fact: "Jets of water vapor and ice from its south pole feed Saturn’s E ring. Cassini flew through the plumes and found salts and organic molecules from a subsurface ocean." },
  { id: 'tethys', discovered: '1684 · Giovanni Domenico Cassini', name: 'Tethys', parent: 'saturne', diameterKm: 1062, color: '#e2e0da',
    fact: "Made mostly of water ice, Tethys carries Ithaca Chasma, a canyon system more than 2,000 km long." },
  { id: 'dione', discovered: '1684 · Giovanni Domenico Cassini', name: 'Dione', parent: 'saturne', diameterKm: 1123, color: '#d2cfc8',
    fact: "Bright ice cliffs crisscross Dione’s trailing hemisphere. Cassini gravity data suggest an ocean deep beneath its crust." },
  { id: 'rhea', discovered: '1672 · Giovanni Domenico Cassini', name: 'Rhea', parent: 'saturne', diameterKm: 1527, color: '#c8c4bc',
    fact: "Saturn’s second-largest moon is a heavily cratered ball of ice and rock with a very thin exosphere of oxygen and carbon dioxide." },
  { id: 'janus', discovered: '1966 · Audouin Dollfus', name: 'Janus', parent: 'saturne', diameterKm: 178.4, shape: [1.27, 1.2, 1], color: '#bcb6ac',
    fact: "Janus shares almost the same orbit as Epimetheus. Every four years the two moons approach each other and swap orbits, the inner one moving out and the outer one moving in." },
  { id: 'epimetheus', discovered: '1966 · Richard Walker (confirmed 1978)', name: 'Epimetheus', parent: 'saturne', diameterKm: 116.4, shape: [1.24, 1.14, 1], color: '#b6b0a6',
    fact: "Epimetheus and Janus trade places every four years. Astronomers long took the pair for a single moon, until observations showed two bodies on nearly the same orbit." },
  { id: 'prometheus', discovered: '1980 · Voyager 1 images', name: 'Prometheus', parent: 'saturne', diameterKm: 86.2, shape: [1.6, 1.1, 1], color: '#c1b8a8',
    fact: "The inner shepherd of Saturn’s narrow F ring. Each time it passes, its gravity draws streamers and dark channels in the ring." },
  { id: 'pandora', discovered: '1980 · Voyager 1 images', name: 'Pandora', parent: 'saturne', diameterKm: 81.2, shape: [1.5, 1.2, 1], color: '#c4bcad',
    fact: "Pandora orbits just outside Saturn’s F ring and, with Prometheus, helps confine it. Cassini found it coated in fine dust that softens its craters." },
  { id: 'titan', discovered: '1655 · Christiaan Huygens', name: 'Titan', parent: 'saturne', diameterKm: 5150, color: '#d9a24e',
    fact: "The only moon with a thick atmosphere, denser than Earth’s. Seas of liquid methane and ethane cover its polar regions. Huygens landed there in 2005, and NASA’s Dragonfly rotorcraft is planned to arrive in 2034." },
  { id: 'hyperion', discovered: '1848 · William Cranch Bond, George Phillips Bond and William Lassell', name: 'Hyperion', parent: 'saturne', diameterKm: 270, shape: [1.35, 1, .77], color: '#b3a28b',
    fact: "This irregular, sponge-like moon tumbles chaotically along its orbit, so its rotation cannot be predicted far ahead." },
  { id: 'iapetus', discovered: '1671 · Giovanni Domenico Cassini', name: 'Iapetus', parent: 'saturne', diameterKm: 1469, color: '#a89e8c',
    fact: "One hemisphere is as dark as coal and the other as bright as snow. An equatorial ridge up to about 20 km high gives it a walnut-like profile." },
  { id: 'phoebe', discovered: '1899 · William Henry Pickering', name: 'Phoebe', parent: 'saturne', diameterKm: 213, color: '#4e4843',
    fact: "A dark, probably captured body that orbits Saturn backwards about 13 million km out. Dust from Phoebe feeds a huge, faint ring discovered in 2009." },
  { id: 'miranda', discovered: '1948 · Gerard Kuiper', name: 'Miranda', parent: 'uranus', diameterKm: 472, color: '#bcb8b2',
    fact: "Miranda is a patchwork of grooved terrain and fault scarps. Its cliff Verona Rupes is one of the tallest known in the Solar System." },
  { id: 'ariel', discovered: '1851 · William Lassell', name: 'Ariel', parent: 'uranus', diameterKm: 1158, color: '#c6c2bb',
    fact: "Ariel has the brightest and probably youngest surface of Uranus’s large moons, cut by long fault valleys." },
  { id: 'umbriel', discovered: '1851 · William Lassell', name: 'Umbriel', parent: 'uranus', diameterKm: 1169, color: '#6f6b66',
    fact: "The darkest of Uranus’s large moons has an ancient, heavily cratered surface. A bright ring, Wunda, marks a crater near its equator." },
  { id: 'titania', discovered: '1787 · William Herschel', name: 'Titania', parent: 'uranus', diameterKm: 1577, color: '#b6aea5',
    fact: "Uranus’s largest moon is cut by huge canyons, a sign that its crust stretched as its interior froze." },
  { id: 'oberon', discovered: '1787 · William Herschel', name: 'Oberon', parent: 'uranus', diameterKm: 1523, color: '#a2968b',
    fact: "The outermost of Uranus’s major moons has an old cratered surface, with dark material on some crater floors. Voyager 2 imaged it in 1986." },
  { id: 'triton', discovered: '1846 · William Lassell', name: 'Triton', parent: 'neptune', diameterKm: 2707, color: '#d8c9bf',
    fact: "Triton orbits Neptune backwards, a sign that it was captured from the Kuiper Belt. Voyager 2 saw dark plumes rising from its nitrogen ice in 1989." },
  { id: 'proteus', discovered: '1989 · Voyager 2', name: 'Proteus', parent: 'neptune', diameterKm: 420, color: '#6b655f',
    fact: "About 420 km across, Proteus is one of the largest irregular moons, close to the size at which gravity pulls a body into a sphere." },
  { id: 'larissa', discovered: '1981 · Harold Reitsema and colleagues (confirmed by Voyager 2 in 1989)', name: 'Larissa', parent: 'neptune', diameterKm: 192, shape: [1.29, 1.21, 1], color: '#6f6862',
    fact: "Irregular and heavily cratered, Larissa orbits inside the distance at which Neptune’s tides would tear apart a loose body. Its orbit is slowly shrinking." },
  { id: 'galatea', discovered: '1989 · Voyager 2', name: 'Galatea', parent: 'neptune', diameterKm: 158, shape: [1.25, 1.2, 1], color: '#67615c',
    fact: "Galatea’s gravity is thought to hold the bright arcs of Neptune’s Adams ring in place, clumps that would otherwise spread around the ring." },
  { id: 'despina', discovered: '1989 · Voyager 2', name: 'Despina', parent: 'neptune', diameterKm: 148, shape: [1.18, 1.1, 1], color: '#605a55',
    fact: "Despina orbits just inside Neptune’s Le Verrier ring and probably acts as its shepherd. Voyager 2 caught its shadow on Neptune’s cloud tops in 1989." },
  { id: 'nereid', discovered: '1949 · Gerard Kuiper', name: 'Nereid', parent: 'neptune', diameterKm: 357, color: '#a7a19b',
    fact: "Nereid has one of the most eccentric orbits of any moon: its distance from Neptune varies between about 1.4 and 9.6 million km." },
  { id: 'charon', discovered: '1978 · James Christy', name: 'Charon', parent: 'pluton', diameterKm: 1212, color: '#a9a39c',
    fact: "Half Pluto’s diameter, Charon is so massive that both bodies orbit a point between them. They always show each other the same face." },
  { id: 'nix', discovered: '2005 · Hubble Space Telescope (Harold Weaver, Alan Stern and colleagues)', name: 'Nix', parent: 'pluton', diameterKm: 36, shape: [1.5, 1.05, 1], color: '#c9c3bc',
    fact: "Found by Hubble with Hydra in 2005. New Horizons showed an elongated body about 50 km long, with a reddish patch around one crater." },
  { id: 'hydra', discovered: '2005 · Hubble Space Telescope (Harold Weaver, Alan Stern and colleagues)', name: 'Hydra', parent: 'pluton', diameterKm: 37, shape: [1.5, 1.1, 1], color: '#d6d2cc',
    fact: "Pluto’s outermost known moon spins about once every 10 hours, tumbling chaotically. New Horizons found its surface is mostly clean water ice." },
  { id: 'kerberos', discovered: '2011 · Hubble Space Telescope (Mark Showalter and colleagues)', name: 'Kerberos', parent: 'pluton', diameterKm: 12, shape: [1.6, 1, .9], color: '#c2bdb6',
    fact: "New Horizons revealed a double-lobed body about 19 km long, probably two small objects that merged. It is far brighter than astronomers expected." },
  { id: 'styx', discovered: '2012 · Hubble Space Telescope (Mark Showalter and colleagues)', name: 'Styx', parent: 'pluton', diameterKm: 10.4, shape: [1.5, 1, .9], color: '#c6c1ba',
    fact: "Pluto’s smallest known moon was spotted while astronomers searched the system for debris that could threaten New Horizons on its way in." },
]

export const moonsOf = (parent: string) => moons.filter(moon => moon.parent === parent)
