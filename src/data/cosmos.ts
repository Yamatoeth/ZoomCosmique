import { Vector3 } from 'three'
import { equatorialDirection } from '../core/galactic'

/**
 * Real sky positions for the cosmic scales.
 *
 * Scene frame: the galactic plane is horizontal (XZ) and the north galactic pole
 * points up (+Y). +X points from the Sun towards the galactic centre. Equatorial
 * coordinates (right ascension, declination, J2000) are rotated into galactic
 * coordinates with the standard IAU matrix, then mapped (x, y, z)gal → (x, z, −y).
 *
 * Simplification: the planets' orbits are drawn horizontal too, although the
 * ecliptic is really tilted by about 60° to the galactic plane.
 */

export const LY = 9.4607e15
export const KLY = 1e3 * LY
export const MLY = 1e6 * LY

/** Unit vector in the scene frame for an equatorial direction (degrees). */
export function skyDirection(raDeg: number, decDeg: number, out = new Vector3()) {
  return out.set(...equatorialDirection(raDeg, decDeg))
}

/** Right ascension given as hours and minutes. */
export const ra = (h: number, m = 0) => (h + m / 60) * 15
/** Declination given as degrees and arcminutes (sign taken from the degrees). */
export const dec = (d: number, m = 0) => (d < 0 || Object.is(d, -0) ? -1 : 1) * (Math.abs(d) + m / 60)

export interface SkyObject {
  id: string
  name: string
  ra: number
  dec: number
  /** Distance in light-years. */
  distance: number
  color: string
  /** Glow diameter in pixels. */
  size: number
}

/** The Sun's nearest neighbours and a few bright stars, at their real places. */
export const nearbyStars: readonly SkyObject[] = [
  { id: 'proxima', name: "Proxima Centauri", ra: ra(14, 29.7), dec: dec(-62, 41), distance: 4.24, color: '#ff9a6b', size: 5 },
  { id: 'alphacen', name: "Alpha Centauri", ra: ra(14, 39.6), dec: dec(-60, 50), distance: 4.37, color: '#ffe9c4', size: 9 },
  { id: 'barnard', name: "Barnard’s Star", ra: ra(17, 57.8), dec: dec(4, 41), distance: 5.96, color: '#ff9468', size: 5 },
  { id: 'wolf359', name: 'Wolf 359', ra: ra(10, 56.5), dec: dec(7, 1), distance: 7.86, color: '#ff8a62', size: 4 },
  { id: 'lalande', name: 'Lalande 21185', ra: ra(11, 3.3), dec: dec(35, 58), distance: 8.31, color: '#ff9f70', size: 5 },
  { id: 'sirius', name: 'Sirius', ra: ra(6, 45.1), dec: dec(-16, 43), distance: 8.6, color: '#cfe0ff', size: 11 },
  { id: 'luyten', name: 'Luyten 726-8', ra: ra(1, 39), dec: dec(-17, 57), distance: 8.73, color: '#ff8a62', size: 4 },
  { id: 'ross154', name: 'Ross 154', ra: ra(18, 49.8), dec: dec(-23, 50), distance: 9.69, color: '#ff8a62', size: 4 },
  { id: 'ross248', name: 'Ross 248', ra: ra(23, 41.9), dec: dec(44, 10), distance: 10.3, color: '#ff8a62', size: 4 },
  { id: 'epseri', name: 'Epsilon Eridani', ra: ra(3, 32.9), dec: dec(-9, 27), distance: 10.5, color: '#ffd29a', size: 6 },
  { id: 'lacaille', name: 'Lacaille 9352', ra: ra(23, 5.9), dec: dec(-35, 51), distance: 10.7, color: '#ff9f70', size: 4 },
  { id: 'ross128', name: 'Ross 128', ra: ra(11, 47.7), dec: dec(0, 48), distance: 11, color: '#ff8a62', size: 4 },
  { id: 'procyon', name: 'Procyon', ra: ra(7, 39.3), dec: dec(5, 14), distance: 11.46, color: '#fff3dc', size: 9 },
  { id: '61cyg', name: "61 Cygni", ra: ra(21, 6.9), dec: dec(38, 45), distance: 11.4, color: '#ffb57a', size: 5 },
  { id: 'epsind', name: 'Epsilon Indi', ra: ra(22, 3.4), dec: dec(-56, 47), distance: 11.9, color: '#ffc285', size: 5 },
  { id: 'tauceti', name: 'Tau Ceti', ra: ra(1, 44.1), dec: dec(-15, 56), distance: 11.9, color: '#ffe2b0', size: 6 },
  { id: 'altair', name: "Altair", ra: ra(19, 50.8), dec: dec(8, 52), distance: 16.7, color: '#e4ecff', size: 9 },
  { id: 'vega', name: "Vega", ra: ra(18, 36.9), dec: dec(38, 47), distance: 25, color: '#d4e3ff', size: 10 },
  { id: 'arcturus', name: 'Arcturus', ra: ra(14, 15.7), dec: dec(19, 11), distance: 36.7, color: '#ffc27e', size: 10 },
]

/** Betelgeuse in Orion. Its distance is uncertain (500 to 700 ly); 548 ly after Joyce et al. 2020. */
export const betelgeuse: SkyObject = { id: 'betelgeuse', name: "Betelgeuse", ra: ra(5, 55.2), dec: dec(7, 24), distance: 548, color: '#ff7a45', size: 12 }

export interface Galaxy extends SkyObject {
  /** Diameter in light-years. */
  diameter: number
  kind: 'spiral' | 'irregular' | 'dwarf' | 'elliptical'
  /** Disc inclination to the line of sight and position angle, in degrees. */
  inclination?: number
  positionAngle?: number
}

/** Members of the Local Group, at their real directions and distances. */
export const localGroup: readonly Galaxy[] = [
  { id: 'andromede', name: "Andromeda Galaxy", ra: ra(0, 42.7), dec: dec(41, 16), distance: 2.54e6, diameter: 2.2e5, kind: 'spiral', inclination: 77, positionAngle: 38, color: '#f3e2c4', size: 0 },
  { id: 'triangle', name: "Triangulum Galaxy", ra: ra(1, 33.9), dec: dec(30, 39), distance: 2.73e6, diameter: 6.1e4, kind: 'spiral', inclination: 54, positionAngle: 23, color: '#cfdcff', size: 0 },
  { id: 'gnm', name: "Large Magellanic Cloud", ra: ra(5, 23.6), dec: dec(-69, 45), distance: 1.6e5, diameter: 3.2e4, kind: 'irregular', color: '#dfe6ff', size: 0 },
  { id: 'pnm', name: "Small Magellanic Cloud", ra: ra(0, 52.7), dec: dec(-72, 50), distance: 2e5, diameter: 1.9e4, kind: 'irregular', color: '#dfe6ff', size: 0 },
  { id: 'm32', name: 'M32', ra: ra(0, 42.7), dec: dec(40, 52), distance: 2.49e6, diameter: 6.5e3, kind: 'elliptical', color: '#ffe6c2', size: 0 },
  { id: 'm110', name: 'M110', ra: ra(0, 40.4), dec: dec(41, 41), distance: 2.69e6, diameter: 1.7e4, kind: 'elliptical', color: '#ffe6c2', size: 0 },
  { id: 'ngc6822', name: "Barnard’s Galaxy", ra: ra(19, 44.9), dec: dec(-14, 48), distance: 1.6e6, diameter: 7e3, kind: 'irregular', color: '#d9e3ff', size: 0 },
  { id: 'leo1', name: "Leo I", ra: ra(10, 8.5), dec: dec(12, 18), distance: 8.2e5, diameter: 2e3, kind: 'dwarf', color: '#f3e5cc', size: 0 },
  { id: 'fornaxd', name: "Fornax Dwarf", ra: ra(2, 39.9), dec: dec(-34, 27), distance: 4.6e5, diameter: 2.5e3, kind: 'dwarf', color: '#f3e5cc', size: 0 },
  { id: 'sculptord', name: "Sculptor Dwarf", ra: ra(1, 0), dec: dec(-33, 43), distance: 2.9e5, diameter: 2e3, kind: 'dwarf', color: '#f3e5cc', size: 0 },
]

export interface FeaturedGalaxy extends Galaxy {
  designations: readonly string[]
  fact: string
  photo: { url: string; credit: string; alt: string }
}

/** Individually visitable galaxies beyond the Local Group, with indicative diameters. */
export const featuredGalaxies: readonly FeaturedGalaxy[] = [
  { id: "m51", name: "Whirlpool Galaxy", kind: "spiral", ra: ra(13, 29.9), dec: dec(47, 12),
    distance: 25000000, diameter: 76000, color: '#dedfff', size: 0, inclination: 22, positionAngle: 170,
    designations: ["M51","NGC 5194"], fact: "M51’s two arms stand out clearly. The smaller galaxy NGC 5195 interacts with M51 and helps accentuate its spiral structure.",
    photo: { url: "https://esahubble.org/images/heic0506a/", credit: "NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)", alt: "The spiral arms of M51 and its companion galaxy NGC 5195" } },
  { id: "m101", name: "Pinwheel Galaxy", kind: "spiral", ra: ra(14, 3.2), dec: dec(54, 21),
    distance: 23000000, diameter: 170000, color: '#dedfff', size: 0, inclination: 18, positionAngle: 39,
    designations: ["M101","NGC 5457"], fact: "Seen almost face-on, this large spiral reveals many regions where stars are forming.",
    photo: { url: "https://esahubble.org/images/heic0602a/", credit: "European Space Agency & NASA. Acknowledgements: K.D. Kuntz (GSFC), F. Bresolin (University of Hawaii), J. Trauger (JPL), J. Mould (NOAO), Y.-H. Chu (University of Illinois, Urbana); Davide De Martin (ESA/Hubble); CFHT/J.-C. Cuillandre/Coelum; George Jacoby, Bruce Bohannan, Mark Hanna/NOAO/AURA/NSF", alt: "The arms of the Pinwheel Galaxy, seen almost face-on" } },
  { id: "galaxie-m81", name: "Bode’s Galaxy", kind: "spiral", ra: ra(9, 55.6), dec: dec(69, 4),
    distance: 12000000, diameter: 95000, color: '#dedfff', size: 0, inclination: 59, positionAngle: 157,
    designations: ["M81","NGC 3031"], fact: "This spiral in Ursa Major is the main galaxy in the M81 Group, which also includes the Cigar Galaxy.",
    photo: { url: "https://esahubble.org/images/heic0710b/", credit: "NASA, ESA and A. Zezas (Harvard-Smithsonian Centre for Astrophysics); GALEX data: NASA, JPL-Caltech, GALEX Team, J. Huchra et al. (Harvard-Smithsonian Centre for Astrophysics); Spitzer data: NASA/JPL/Caltech/Harvard-Smithsonian Centre for Astrophysics.", alt: "Composite image of M81 and its spiral arms" } },
  { id: "m82", name: "Cigar Galaxy", kind: "spiral", ra: ra(9, 55.9), dec: dec(69, 41),
    distance: 13000000, diameter: 40000, color: '#dedfff', size: 0, inclination: 80, positionAngle: 65,
    designations: ["M82","NGC 3034"], fact: "Stars are forming rapidly in the central region. Plumes of hot gas escape from both sides of the disk.",
    photo: { url: "https://esahubble.org/images/heic0604a/", credit: "NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: J. Gallagher (University of Wisconsin), M. Mountain (STScI) and P. Puxley (NSF).", alt: "Edge-on galaxy emitting red plumes from its center" } },
  { id: "sombrero", name: "Sombrero Galaxy", kind: "spiral", ra: ra(12, 40), dec: dec(-11, 37),
    distance: 30000000, diameter: 50000, color: '#dedfff', size: 0, inclination: 84, positionAngle: 90,
    designations: ["M104","NGC 4594"], fact: "An almost edge-on disk of dust crosses the bright bulge, giving the galaxy its hat-like appearance.",
    photo: { url: "https://esahubble.org/images/heic2506a/", credit: "ESA/Hubble & NASA, K. Noll", alt: "Bright bulge crossed by the Sombrero Galaxy’s dark, tilted disk" } },
  { id: "m83", name: "Southern Pinwheel Galaxy", kind: "spiral", ra: ra(13, 37), dec: dec(-29, 52),
    distance: 15000000, diameter: 40000, color: '#dedfff', size: 0, inclination: 24, positionAngle: 45,
    designations: ["M83","NGC 5236"], fact: "Like the Milky Way, this spiral galaxy in Hydra has a bar of stars crossing its center.",
    photo: { url: "https://www.eso.org/public/images/eso0825a/", credit: "ESO", alt: "Barred spiral M83, with pink regions along its arms" } },
  { id: "ngc253", name: "Sculptor Galaxy", kind: "spiral", ra: ra(0, 47.6), dec: dec(-25, 17),
    distance: 13000000, diameter: 90000, color: '#dedfff', size: 0, inclination: 78, positionAngle: 52,
    designations: ["NGC 253","Caldwell 65"], fact: "This highly inclined spiral is forming stars at a steady pace. Infrared light reveals stars hidden by dust.",
    photo: { url: "https://www.eso.org/public/images/eso1025a/", credit: "ESO/J. Emerson/VISTA. Acknowledgment: Cambridge Astronomical Survey Unit", alt: "Infrared view of NGC 253 and its steeply inclined disk" } },
  { id: "cena", name: "Centaurus A", kind: "elliptical", ra: ra(13, 25.5), dec: dec(-43, 1),
    distance: 12000000, diameter: 60000, color: '#ffe6c2', size: 0,
    designations: ["NGC 5128","Caldwell 77"], fact: "A broad dust lane crosses this elliptical galaxy, whose active nucleus powers jets.",
    photo: { url: "https://www.eso.org/public/images/eso1221a/", credit: "ESO", alt: "Elliptical galaxy Centaurus A crossed by a broad dust lane" } },
  { id: "ngc1365", name: "Great Barred Spiral Galaxy (NGC 1365)", kind: "spiral", ra: ra(3, 33.6), dec: dec(-36, 8),
    distance: 61000000, diameter: 200000, color: '#dedfff', size: 0, inclination: 55, positionAngle: 220,
    designations: ["NGC 1365"], fact: "In the Fornax Cluster, a long bar of stars connects the center of NGC 1365 to its two large spiral arms.",
    photo: { url: "https://www.eso.org/public/images/potw1037a/", credit: "ESO/IDA/Danish 1.5 m/ R. Gendler, J-E. Ovaldsen, C. Thöne, and C. Feron.", alt: "Central bar and bluish arms of the great spiral galaxy NGC 1365" } },
  { id: "galaxie-m87", name: "Elliptical galaxy M87", kind: "elliptical", ra: ra(12, 30 + 49.42 / 60), dec: dec(12, 23 + 28.02 / 60),
    distance: 54e6, diameter: 120000, color: '#ffe6c2', size: 0,
    designations: ["Messier 87","M87","NGC 4486"], fact: "This giant galaxy in the Virgo Cluster hosts the black hole M87*. Its central region emits a jet of matter at high speed.",
    photo: { url: "https://www.eso.org/public/images/eso1907b/", credit: "ESO", alt: "Bright halo of Messier 87 and a jet near its center" } },
  { id: "ngc1300", name: "Barred spiral galaxy NGC 1300", kind: "spiral", ra: ra(3, 19.7), dec: dec(-19, 25),
    distance: 60000000, diameter: 110000, color: '#dedfff', size: 0, inclination: 35, positionAngle: 106,
    designations: ["NGC 1300"], fact: "The galaxy’s large arms begin at either end of a bar of stars. Hubble also shows a small spiral close to the nucleus.",
    photo: { url: "https://esahubble.org/images/opo0501a/", credit: "NASA, ESA, and The Hubble Heritage Team (STScI/AURA)", alt: "Spiral arms connected to the ends of the stellar bar in NGC 1300" } },
  { id: "ngc4565", name: "Needle Galaxy", kind: "spiral", ra: ra(12, 36.3), dec: dec(25, 59),
    distance: 40000000, diameter: 130000, color: '#dedfff', size: 0, inclination: 87, positionAngle: 136,
    designations: ["NGC 4565","Caldwell 38"], fact: "We see the disk almost exactly edge-on. The dust lane reveals how thin the stellar disk is.",
    photo: { url: "https://esahubble.org/images/potw1228a/", credit: "ESA/Hubble & NASA", alt: "Close-up of the edge-on disk and dust lanes of NGC 4565" } },
]

export const visitableGalaxies = [...localGroup, ...featuredGalaxies]

/** Nearby galaxies and great clusters beyond the Local Group (members ≈ population). */
export const clusters: readonly (SkyObject & { members: number; spread: number })[] = [
  { id: 'm81', name: "M81 Group", ra: ra(9, 55.6), dec: dec(69, 4), distance: 1.18e7, color: '#e8e2d6', size: 7, members: 40, spread: 1.2e6 },
  { id: 'cena', name: 'Centaurus A', ra: ra(13, 25.5), dec: dec(-43, 1), distance: 1.2e7, color: '#f0dcc0', size: 7, members: 40, spread: 1.3e6 },
  { id: 'sculpteur', name: "Sculptor Group", ra: ra(0, 47.6), dec: dec(-25, 17), distance: 1.14e7, color: '#dfe4ff', size: 6, members: 30, spread: 1.5e6 },
  { id: 'm101', name: "Pinwheel Galaxy", ra: ra(14, 3.2), dec: dec(54, 21), distance: 2.1e7, color: '#d8e2ff', size: 6, members: 20, spread: 1e6 },
  { id: 'm51', name: "Whirlpool Galaxy", ra: ra(13, 29.9), dec: dec(47, 12), distance: 2.3e7, color: '#d8e2ff', size: 6, members: 15, spread: 8e5 },
  { id: 'sombrero', name: "Sombrero Galaxy", ra: ra(12, 40), dec: dec(-11, 37), distance: 3.1e7, color: '#ffe6c2', size: 6, members: 15, spread: 9e5 },
  { id: 'vierge', name: "Virgo Cluster", ra: ra(12, 27), dec: dec(12, 43), distance: 5.4e7, color: '#fff0d6', size: 10, members: 900, spread: 7e6 },
  { id: 'fourneau', name: "Fornax Cluster", ra: ra(3, 38), dec: dec(-35, 27), distance: 6.2e7, color: '#fff0d6', size: 8, members: 250, spread: 4e6 },
  { id: 'hydre', name: "Hydra Cluster", ra: ra(10, 36.9), dec: dec(-27, 31), distance: 1.6e8, color: '#fff0d6', size: 8, members: 400, spread: 8e6 },
  { id: 'norma', name: "Norma Cluster (Great Attractor)", ra: ra(16, 15), dec: dec(-60, 54), distance: 2.2e8, color: '#ffe8cc', size: 9, members: 600, spread: 1e7 },
  { id: 'persee', name: "Perseus Cluster", ra: ra(3, 18), dec: dec(41, 30), distance: 2.4e8, color: '#fff0d6', size: 9, members: 700, spread: 1.1e7 },
  { id: 'coma', name: "Coma Cluster", ra: ra(12, 59.8), dec: dec(27, 59), distance: 3.21e8, color: '#fff0d6', size: 9, members: 900, spread: 1.2e7 },
  { id: 'shapley', name: "Shapley Supercluster", ra: ra(13, 25), dec: dec(-31, 0), distance: 6.5e8, color: '#ffe8cc', size: 10, members: 1600, spread: 4e7 },
]

/** Distance from the Sun to the galactic centre, in light-years. */
export const GALACTIC_CENTER_DISTANCE = 26_000
/** Radius of the observable universe today, in light-years. */
export const UNIVERSE_RADIUS = 4.65e10

/** Position in metres relative to the Sun. */
export function skyPosition(o: Pick<SkyObject, 'ra' | 'dec' | 'distance'>, out = new Vector3()) {
  return skyDirection(o.ra, o.dec, out).multiplyScalar(o.distance * LY)
}

/**
 * Normal of a galaxy disc from its inclination and position angle: the major
 * axis lies on the sky along the position angle (north through east) and the
 * normal leans away from the line of sight by the inclination.
 */
export function discNormal(g: Galaxy, out = new Vector3()) {
  const a = g.ra * Math.PI / 180, d = g.dec * Math.PI / 180
  const toEq = (v: number[]) => {
    // Convert an equatorial vector to the scene through RA/Dec of its direction.
    const r = Math.hypot(v[0]!, v[1]!, v[2]!)
    return skyDirection(Math.atan2(v[1]!, v[0]!) * 180 / Math.PI, Math.asin(v[2]! / r) * 180 / Math.PI, new Vector3())
  }
  const los = toEq([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)])
  const east = toEq([-Math.sin(a), Math.cos(a), 0])
  const north = toEq([-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)])
  const pa = (g.positionAngle ?? 0) * Math.PI / 180, inc = (g.inclination ?? 0) * Math.PI / 180
  const major = north.multiplyScalar(Math.cos(pa)).addScaledVector(east, Math.sin(pa))
  const minor = new Vector3().crossVectors(los, major).normalize()
  return out.copy(los).multiplyScalar(Math.cos(inc)).addScaledVector(minor, Math.sin(inc)).normalize()
}
