// Standalone (no imports) so that the data scripts can load this file directly.
/** Right ascension given as hours and minutes, in degrees. */
const ra = (h: number, m = 0) => (h + m / 60) * 15
/** Declination given as degrees and arcminutes (sign taken from the degrees). */
const dec = (d: number, m = 0) => (d < 0 || Object.is(d, -0) ? -1 : 1) * (Math.abs(d) + m / 60)

/**
 * Nebulae and star clusters at their real places. Coordinates are J2000
 * (SIMBAD); distances and sizes are rounded published values. Sizes follow
 * from the apparent size and the distance. The shapes drawn are illustrative.
 */

export type NebulaKind = 'emission' | 'planetary' | 'remnant' | 'dark'
export type ClusterKind = 'open' | 'globular'

interface DeepSkyBase {
  id: string
  name: string
  ra: number
  dec: number
  /** Distance in light-years. */
  distance: number
  /** Characteristic diameter in light-years. */
  diameter: number
  fact: string
  source: { title: string; url: string }
  designations?: readonly string[]
  seed: number
}

export interface ObservationPhoto { url: string; credit: string; alt: string }
export interface Nebula extends DeepSkyBase { family: 'nebula'; kind: NebulaKind; photo: ObservationPhoto }
export interface StarCluster extends DeepSkyBase { family: 'cluster'; kind: ClusterKind; stars: number }
export type DeepSkyObject = Nebula | StarCluster

const simbad = (name: string) => ({ title: "SIMBAD (CDS) and cited publications", url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(name)}` })

export const nebulae: readonly Nebula[] = [
  { id: 'orion-neb', family: 'nebula', kind: 'emission', name: "Orion Nebula", ra: ra(5, 35.3), dec: dec(-5, 23), distance: 1344, diameter: 24, seed: 11,
    photo: { url: 'https://www.eso.org/public/images/eso0421a/', credit: 'ESO', alt: "Glowing clouds in the Orion Nebula surrounding a core of bright stars" },
    fact: "At about 1,340 light-years away, this is the nearest nursery for massive stars. The four Trapezium stars at its heart make the surrounding gas glow. Distance from Menten et al. (2007).", source: simbad('M42') },
  { id: 'tete-cheval', family: 'nebula', kind: 'dark', name: "Horsehead Nebula", ra: ra(5, 41), dec: dec(-2, 27.5), distance: 1375, diameter: 3.5, seed: 12,
    photo: { url: 'https://www.eso.org/public/images/eso0202a/', credit: 'ESO', alt: "Dark silhouette of the Horsehead against a luminous gas cloud" },
    fact: "This cold dust cloud, about 3.5 light-years tall, is silhouetted against the glowing gas of IC 434.", source: simbad('Barnard 33') },
  { id: 'lyre-neb', family: 'nebula', kind: 'planetary', name: "Ring Nebula", ra: ra(18, 53.6), dec: dec(33, 1.8), distance: 2570, diameter: 1.3, seed: 13,
    photo: { url: 'https://esahubble.org/images/heic1310a/', credit: 'NASA, ESA, and C. Robert O’Dell (Vanderbilt University).', alt: "Multicolored ring of gas around the bluish center of the Ring Nebula" },
    fact: "This ring of gas is the outer envelope cast off by a dying star. Its core became a white dwarf, visible at the center.", source: simbad('M57') },
  { id: 'helice', family: 'nebula', kind: 'planetary', name: "Helix Nebula", ra: ra(22, 29.6), dec: dec(-20, 50.2), distance: 655, diameter: 2.9, seed: 14,
    photo: { url: 'https://www.eso.org/public/images/eso0907a/', credit: 'ESO', alt: "Broad orange ring surrounding the blue center of the Helix Nebula" },
    fact: "At about 650 light-years away, this is one of the nearest planetary nebulae. It offers a preview of the Sun’s fate in roughly five billion years.", source: simbad('NGC 7293') },
  { id: 'crabe', family: 'nebula', kind: 'remnant', name: "Crab Nebula", ra: ra(5, 34.5), dec: dec(22, 0.9), distance: 6500, diameter: 11, seed: 15,
    photo: { url: 'https://www.eso.org/public/images/eso0209f/', credit: 'ESO', alt: "Network of gas filaments in the Crab supernova remnant" },
    fact: "This remnant of a stellar explosion observed by Chinese astronomers in 1054 harbors a pulsar that spins 30 times per second.", source: simbad('M1') },
  { id: 'aigle', family: 'nebula', kind: 'emission', name: "Eagle Nebula", ra: ra(18, 18.8), dec: dec(-13, 49), distance: 5700, diameter: 70, seed: 16,
    photo: { url: 'https://www.eso.org/public/images/eso0926a/', credit: 'ESO', alt: "The Pillars of Creation rise from clouds in the Eagle Nebula" },
    fact: "It contains the Pillars of Creation, columns of gas and dust about four light-years tall where stars form.", source: simbad('M16') },
  { id: 'lagune', family: 'nebula', kind: 'emission', name: "Lagoon Nebula", ra: ra(18, 3.6), dec: dec(-24, 23.2), distance: 4100, diameter: 110, seed: 17,
    photo: { url: 'https://www.eso.org/public/images/eso1403a/', credit: 'ESO/VPHAS+ team', alt: "Pink clouds and dark dust lanes in the Lagoon Nebula" },
    fact: "Visible to the naked eye under dark skies in Sagittarius, this vast star-forming region spans about 100 light-years.", source: simbad('M8') },
  { id: 'carene', family: 'nebula', kind: 'emission', name: "Carina Nebula", ra: ra(10, 45.1), dec: dec(-59, 52.1), distance: 7500, diameter: 230, seed: 18,
    photo: { url: 'https://www.eso.org/public/images/eso1828b/', credit: 'ESO/J. Emerson/M. Irwin/J. Lewis', alt: "Vast expanse of gas and dust in the Carina Nebula, dotted with stars" },
    fact: "This is one of the largest nebulae in the Milky Way. It contains Eta Carinae, an unstable giant star that underwent a spectacular eruption in the 19th century. Distance from Smith (2006).", source: simbad('NGC 3372') },
  { id: "trifide", family: 'nebula', kind: "emission", name: "Trifid Nebula", ra: ra(18, 2.4), dec: dec(-23, 2),
    distance: 5500, diameter: 28, seed: 31, designations: ["M20","NGC 6514"],
    fact: "Dark lanes of dust divide the red region into three lobes. Nearby dust reflects the blue light of neighboring stars.", source: simbad("M20"),
    photo: { url: "https://www.eso.org/public/images/eso0930b/", credit: "ESO", alt: "Red and blue regions of the Trifid Nebula separated by dark lanes" } },
  { id: "omega-neb", family: 'nebula', kind: "emission", name: "Omega Nebula", ra: ra(18, 20.5), dec: dec(-16, 10),
    distance: 5500, diameter: 15, seed: 32, designations: ["M17","NGC 6618"],
    fact: "Also known as the Swan Nebula, this region contains young stars whose ultraviolet light makes the gas glow.", source: simbad("M17"),
    photo: { url: "https://www.eso.org/public/images/eso0925a/", credit: "ESO", alt: "Bright section of the Omega Nebula amid clouds of dust" } },
  { id: "rosette", family: 'nebula', kind: "emission", name: "Rosette Nebula", ra: ra(6, 32.3), dec: dec(4, 56),
    distance: 5200, diameter: 130, seed: 33, designations: ["NGC 2237","Caldwell 49"],
    fact: "Winds from young stars in the NGC 2244 cluster carved out a cavity inside this vast cloud of hydrogen.", source: simbad("NGC 2237"),
    photo: { url: "https://www.eso.org/public/images/b12/", credit: "ESO/S. Brunier", alt: "A ring of red gas surrounds the Rosette Nebula’s central cluster" } },
  { id: "tarentule", family: 'nebula', kind: "emission", name: "Tarantula Nebula", ra: ra(5, 38.6), dec: dec(-69, 6),
    distance: 170000, diameter: 600, seed: 34, designations: ["30 Doradus","NGC 2070"],
    fact: "This star-forming region is in the Large Magellanic Cloud. It takes its name from its bright filaments.", source: simbad("30 Doradus"),
    photo: { url: "https://www.eso.org/public/images/tarantula/", credit: "ESO/IDA/Danish 1.5 m/R. Gendler, C. C. Thöne, C. Féron, and J.-E. Ovaldsen", alt: "Gas filaments surrounding the bright stars of the Tarantula Nebula" } },
  { id: "halteres", family: 'nebula', kind: "planetary", name: "Dumbbell Nebula", ra: ra(19, 59.6), dec: dec(22, 43),
    distance: 1200, diameter: 3, seed: 35, designations: ["M27","NGC 6853"],
    fact: "A dying star expelled the gas that forms these glowing lobes. Its ultraviolet radiation still lights them up.", source: simbad("M27"),
    photo: { url: "https://www.eso.org/public/images/eso9846a/", credit: "ESO/I. Appenzeller, W. Seifert, O. Stahl, M. Zamani", alt: "Two gas lobes around the central star of the Dumbbell Nebula" } },
  { id: "oeil-chat", family: 'nebula', kind: "planetary", name: "Cat’s Eye Nebula", ra: ra(17, 58.6), dec: dec(66, 38),
    distance: 3000, diameter: 0.4, seed: 36, designations: ["NGC 6543","Caldwell 6"],
    fact: "Rings and arcs surround the central part of this planetary nebula. The size given refers to its bright region.", source: simbad("NGC 6543"),
    photo: { url: "https://esahubble.org/images/heic0414a/", credit: "ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)", alt: "Concentric arcs and nested structures in the Cat’s Eye Nebula" } },
  { id: "papillon", family: 'nebula', kind: "planetary", name: "Butterfly Nebula", ra: ra(17, 13.7), dec: dec(-37, 6),
    distance: 3800, diameter: 2.2, seed: 37, designations: ["NGC 6302","Caldwell 69"],
    fact: "A dense ring of dust obscures the central star and channels its expelled gas into two opposing lobes.", source: simbad("NGC 6302"),
    photo: { url: "https://esahubble.org/images/heic0910h/", credit: "NASA, ESA and the Hubble SM4 ERO Team", alt: "Two wing-like lobes of gas separated by a dark band" } },
  { id: "voile", family: 'nebula', kind: "remnant", name: "Veil Nebula", ra: ra(20, 51), dec: dec(30, 40),
    distance: 2100, diameter: 110, seed: 38, designations: ["Boucle du Cygne","Cygnus Loop"],
    fact: "The Veil’s filaments trace the shock waves left by a supernova. The wide-field image shows the entire remnant.", source: simbad("Boucle du Cygne"),
    photo: { url: "https://esahubble.org/images/heic1520b/", credit: "NASA, ESA, Digitized Sky Survey 2. Acknowledgement: Davide De Martin", alt: "Wide-field view of the Cygnus Loop’s filaments" } },
  { id: "vela", family: 'nebula', kind: "remnant", name: "Vela Supernova Remnant", ra: ra(8, 35), dec: dec(-45, 50),
    distance: 800, diameter: 110, seed: 39, designations: ["Vela SNR","Supernova des Voiles"],
    fact: "These filaments are what remains of a massive star that exploded in the constellation Vela. The ESO mosaic shows a part of it.", source: simbad("SNR G263.9-03.3"),
    photo: { url: "https://www.eso.org/public/images/eso2214a/", credit: "ESO/VPHAS+ team. Acknowledgement: Cambridge Astronomical Survey Unit", alt: "Pink and orange filaments of the Vela remnant dotted with blue stars" } },
  { id: "flamme", family: 'nebula', kind: "emission", name: "Flame Nebula", ra: ra(5, 41.9), dec: dec(-1, 51),
    distance: 1500, diameter: 12, seed: 40, designations: ["NGC 2024","Sh2-277"],
    fact: "In Orion, dust hides young stars at the heart of the Flame Nebula from visible light. The VISTA infrared image reveals them.", source: simbad("NGC 2024"),
    photo: { url: "https://www.eso.org/public/images/eso0949n/", credit: "ESO/J. Emerson/VISTA. Acknowledgment: Cambridge Astronomical Survey Unit", alt: "Infrared view of the Flame Nebula and the surrounding star field" } },
  { id: "casque-thor", family: 'nebula', kind: "emission", name: "Thor’s Helmet Nebula", ra: ra(7, 18.5), dec: dec(-13, 13),
    distance: 15000, diameter: 30, seed: 41, designations: ["NGC 2359","Sh2-298"],
    fact: "The wind from a massive Wolf–Rayet star blows a bubble in the molecular cloud around it.", source: simbad("NGC 2359"),
    photo: { url: "https://www.eso.org/public/images/eso1238a/", credit: "ESO/B. Bailleul", alt: "Blue gas bubble with filaments around Thor’s Helmet" } },
  { id: "ngc2467", family: 'nebula', kind: "emission", name: "Skull and Crossbones Nebula", ra: ra(7, 52.5), dec: dec(-26, 26),
    distance: 4500, diameter: 15, seed: 42, designations: ["NGC 2467","Sh2-311"],
    fact: "In this region of Puppis, young stars light up the gas and sculpt the clouds of dust from which they formed.", source: simbad("NGC 2467"),
    photo: { url: "https://www.eso.org/public/images/eso1834a/", credit: "ESO", alt: "Bright gas clouds and dark dust in the star-forming region NGC 2467" } },
]

export const clusters: readonly StarCluster[] = [
  { id: 'pleiades', family: 'cluster', kind: 'open', name: "Pleiades", ra: ra(3, 47.4), dec: dec(24, 7), distance: 444, diameter: 16, stars: 1000, seed: 21,
    fact: "This young cluster is about 100 million years old and has more than a thousand stars. The brightest can be seen with the naked eye. Distance from Melis et al. (2014).", source: simbad('M45') },
  { id: 'hyades', family: 'cluster', kind: 'open', name: "Hyades", ra: ra(4, 27), dec: dec(15, 52), distance: 153, diameter: 18, stars: 400, seed: 22,
    fact: "The nearest star cluster to the Sun, at about 150 light-years, forms the V of Taurus’s head. Distance from Perryman et al. (1998).", source: simbad('Hyades') },
  { id: 'praesepe', family: 'cluster', kind: 'open', name: "Beehive Cluster", ra: ra(8, 40.4), dec: dec(19, 40), distance: 600, diameter: 16, stars: 1000, seed: 23,
    fact: "Visible to the naked eye as a fuzzy patch in Cancer, this 600-million-year-old cluster contains about a thousand stars.", source: simbad('M44') },
  { id: 'hercule-amas', family: 'cluster', kind: 'globular', name: "Hercules Cluster", ra: ra(16, 41.7), dec: dec(36, 27.6), distance: 23000, diameter: 145, stars: 300000, seed: 24,
    fact: "This globular cluster contains several hundred thousand old stars. The Arecibo message was sent toward it in 1974. Distance from the Harris catalog (2010).", source: simbad('M13') },
  { id: 'omega-centauri', family: 'cluster', kind: 'globular', name: "Omega Centauri", ra: ra(13, 26.8), dec: dec(-47, 28.8), distance: 17000, diameter: 150, stars: 10_000_000, seed: 25,
    fact: "The largest globular cluster in the Milky Way contains about 10 million stars. It may be the core of a dwarf galaxy the Milky Way swallowed. Distance from the Harris catalog (2010).", source: simbad('NGC 5139') },
  { id: '47-toucan', family: 'cluster', kind: 'globular', name: "47 Tucanae", ra: ra(0, 24.1), dec: dec(-72, 4.9), distance: 14700, diameter: 120, stars: 1_000_000, seed: 26,
    fact: "Visible to the naked eye near the Small Magellanic Cloud, this dense cluster contains about a million stars. Distance from the Harris catalog (2010).", source: simbad('47 Tuc') },
]

export const deepSky: readonly DeepSkyObject[] = [...nebulae, ...clusters]
