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

const simbad = (name: string) => ({ title: 'SIMBAD (CDS) et publications citées', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(name)}` })

export const nebulae: readonly Nebula[] = [
  { id: 'orion-neb', family: 'nebula', kind: 'emission', name: 'Nébuleuse d’Orion', ra: ra(5, 35.3), dec: dec(-5, 23), distance: 1344, diameter: 24, seed: 11,
    photo: { url: 'https://www.eso.org/public/images/eso0421a/', credit: 'ESO', alt: 'Nuages lumineux de la nébuleuse d’Orion autour d’un cœur d’étoiles brillantes' },
    fact: 'À environ 1 340 années-lumière, c’est la pouponnière d’étoiles massives la plus proche de nous. Les quatre étoiles du Trapèze, en son cœur, font briller son gaz. Distance : Menten et al. (2007).', source: simbad('M42') },
  { id: 'tete-cheval', family: 'nebula', kind: 'dark', name: 'Nébuleuse de la Tête de cheval', ra: ra(5, 41), dec: dec(-2, 27.5), distance: 1375, diameter: 3.5, seed: 12,
    photo: { url: 'https://www.eso.org/public/images/eso0202a/', credit: 'ESO', alt: 'Silhouette sombre de la Tête de cheval devant un nuage de gaz lumineux' },
    fact: 'Ce nuage de poussière froide, haut d’environ 3,5 années-lumière, se découpe en ombre chinoise devant le gaz rougeoyant de la nébuleuse IC 434.', source: simbad('Barnard 33') },
  { id: 'lyre-neb', family: 'nebula', kind: 'planetary', name: 'Nébuleuse de la Lyre', ra: ra(18, 53.6), dec: dec(33, 1.8), distance: 2570, diameter: 1.3, seed: 13,
    photo: { url: 'https://esahubble.org/images/heic1310a/', credit: 'NASA, ESA, and C. Robert O’Dell (Vanderbilt University).', alt: 'Anneau de gaz multicolore entourant le cœur bleuté de la nébuleuse de la Lyre' },
    fact: 'Cet anneau de gaz est l’enveloppe soufflée par une étoile mourante, dont le cœur est devenu une naine blanche, visible au centre.', source: simbad('M57') },
  { id: 'helice', family: 'nebula', kind: 'planetary', name: 'Nébuleuse de l’Hélice', ra: ra(22, 29.6), dec: dec(-20, 50.2), distance: 655, diameter: 2.9, seed: 14,
    photo: { url: 'https://www.eso.org/public/images/eso0907a/', credit: 'ESO', alt: 'Vaste anneau orangé autour du centre bleu de la nébuleuse de l’Hélice' },
    fact: 'À environ 650 années-lumière, c’est l’une des nébuleuses planétaires les plus proches. Elle préfigure le destin du Soleil dans quelque cinq milliards d’années.', source: simbad('NGC 7293') },
  { id: 'crabe', family: 'nebula', kind: 'remnant', name: 'Nébuleuse du Crabe', ra: ra(5, 34.5), dec: dec(22, 0.9), distance: 6500, diameter: 11, seed: 15,
    photo: { url: 'https://www.eso.org/public/images/eso0209f/', credit: 'ESO', alt: 'Réseau de filaments de gaz dans le vestige de supernova du Crabe' },
    fact: 'Ce reste de l’explosion d’une étoile, observée par des astronomes chinois en 1054, cache en son centre un pulsar qui tourne sur lui-même 30 fois par seconde.', source: simbad('M1') },
  { id: 'aigle', family: 'nebula', kind: 'emission', name: 'Nébuleuse de l’Aigle', ra: ra(18, 18.8), dec: dec(-13, 49), distance: 5700, diameter: 70, seed: 16,
    photo: { url: 'https://www.eso.org/public/images/eso0926a/', credit: 'ESO', alt: 'Les Piliers de la création se dressent dans les nuages de la nébuleuse de l’Aigle' },
    fact: 'Elle abrite les « Piliers de la création », des colonnes de gaz et de poussière d’environ 4 années-lumière de haut où naissent des étoiles.', source: simbad('M16') },
  { id: 'lagune', family: 'nebula', kind: 'emission', name: 'Nébuleuse de la Lagune', ra: ra(18, 3.6), dec: dec(-24, 23.2), distance: 4100, diameter: 110, seed: 17,
    photo: { url: 'https://www.eso.org/public/images/eso1403a/', credit: 'ESO/VPHAS+ team', alt: 'Nuages roses et bandes de poussière sombre de la nébuleuse de la Lagune' },
    fact: 'Visible à l’œil nu sous un ciel noir dans le Sagittaire, cette vaste région de formation d’étoiles s’étend sur une centaine d’années-lumière.', source: simbad('M8') },
  { id: 'carene', family: 'nebula', kind: 'emission', name: 'Nébuleuse de la Carène', ra: ra(10, 45.1), dec: dec(-59, 52.1), distance: 7500, diameter: 230, seed: 18,
    photo: { url: 'https://www.eso.org/public/images/eso1828b/', credit: 'ESO/J. Emerson/M. Irwin/J. Lewis', alt: 'Grande étendue de gaz et de poussière de la nébuleuse de la Carène, parsemée d’étoiles' },
    fact: 'L’une des plus grandes nébuleuses de la Voie lactée. Elle abrite Êta Carinae, une étoile géante instable qui a connu une éruption spectaculaire au XIXᵉ siècle. Distance : Smith (2006).', source: simbad('NGC 3372') },
  { id: "trifide", family: 'nebula', kind: "emission", name: "Nébuleuse Trifide", ra: ra(18, 2.4), dec: dec(-23, 2),
    distance: 5500, diameter: 28, seed: 31, designations: ["M20","NGC 6514"],
    fact: "Des bandes sombres de poussière divisent la région rouge en trois lobes. À côté, la poussière réfléchit la lumière bleue des étoiles voisines.", source: simbad("M20"),
    photo: { url: "https://www.eso.org/public/images/eso0930b/", credit: "ESO", alt: "Régions rouge et bleue de la Trifide séparées par des bandes sombres" } },
  { id: "omega-neb", family: 'nebula', kind: "emission", name: "Nébuleuse Oméga", ra: ra(18, 20.5), dec: dec(-16, 10),
    distance: 5500, diameter: 15, seed: 32, designations: ["M17","NGC 6618"],
    fact: "Aussi appelée nébuleuse du Cygne, cette région abrite des étoiles jeunes dont la lumière ultraviolette fait briller le gaz.", source: simbad("M17"),
    photo: { url: "https://www.eso.org/public/images/eso0925a/", credit: "ESO", alt: "Région lumineuse de la nébuleuse Oméga au milieu de nuages de poussière" } },
  { id: "rosette", family: 'nebula', kind: "emission", name: "Nébuleuse de la Rosette", ra: ra(6, 32.3), dec: dec(4, 56),
    distance: 5200, diameter: 130, seed: 33, designations: ["NGC 2237","Caldwell 49"],
    fact: "Les vents des jeunes étoiles de l’amas NGC 2244 ont creusé une cavité au milieu de ce vaste nuage d’hydrogène.", source: simbad("NGC 2237"),
    photo: { url: "https://www.eso.org/public/images/b12/", credit: "ESO/S. Brunier", alt: "Anneau de gaz rouge entourant l’amas central de la Rosette" } },
  { id: "tarentule", family: 'nebula', kind: "emission", name: "Nébuleuse de la Tarentule", ra: ra(5, 38.6), dec: dec(-69, 6),
    distance: 170000, diameter: 600, seed: 34, designations: ["30 Doradus","NGC 2070"],
    fact: "Cette région de formation d’étoiles se trouve dans le Grand Nuage de Magellan. Ses filaments lumineux lui ont donné son nom.", source: simbad("30 Doradus"),
    photo: { url: "https://www.eso.org/public/images/tarantula/", credit: "ESO/IDA/Danish 1.5 m/R. Gendler, C. C. Thöne, C. Féron, and J.-E. Ovaldsen", alt: "Filaments de gaz autour des étoiles brillantes de la Tarentule" } },
  { id: "halteres", family: 'nebula', kind: "planetary", name: "Nébuleuse des Haltères", ra: ra(19, 59.6), dec: dec(22, 43),
    distance: 1200, diameter: 3, seed: 35, designations: ["M27","NGC 6853"],
    fact: "Une étoile en fin de vie a expulsé le gaz qui forme ces lobes lumineux. Son rayonnement ultraviolet les fait encore briller.", source: simbad("M27"),
    photo: { url: "https://www.eso.org/public/images/eso9846a/", credit: "ESO/I. Appenzeller, W. Seifert, O. Stahl, M. Zamani", alt: "Deux lobes de gaz autour de l’étoile centrale de la nébuleuse des Haltères" } },
  { id: "oeil-chat", family: 'nebula', kind: "planetary", name: "Nébuleuse de l’Œil de Chat", ra: ra(17, 58.6), dec: dec(66, 38),
    distance: 3000, diameter: 0.4, seed: 36, designations: ["NGC 6543","Caldwell 6"],
    fact: "Des anneaux et des arcs entourent la partie centrale de cette nébuleuse planétaire. La taille indiquée correspond à sa région brillante.", source: simbad("NGC 6543"),
    photo: { url: "https://esahubble.org/images/heic0414a/", credit: "ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)", alt: "Arcs concentriques et structures imbriquées autour de l’Œil de Chat" } },
  { id: "papillon", family: 'nebula', kind: "planetary", name: "Nébuleuse du Papillon", ra: ra(17, 13.7), dec: dec(-37, 6),
    distance: 3800, diameter: 2.2, seed: 37, designations: ["NGC 6302","Caldwell 69"],
    fact: "Un anneau dense de poussière masque l’étoile centrale et canalise le gaz expulsé en deux lobes opposés.", source: simbad("NGC 6302"),
    photo: { url: "https://esahubble.org/images/heic0910h/", credit: "NASA, ESA and the Hubble SM4 ERO Team", alt: "Deux lobes de gaz ressemblant à des ailes, séparés par une bande sombre" } },
  { id: "voile", family: 'nebula', kind: "remnant", name: "Nébuleuse du Voile", ra: ra(20, 51), dec: dec(30, 40),
    distance: 2100, diameter: 110, seed: 38, designations: ["Boucle du Cygne","Cygnus Loop"],
    fact: "Les filaments du Voile marquent les ondes de choc laissées par une supernova. La photo à grand champ montre l’ensemble du vestige.", source: simbad("Boucle du Cygne"),
    photo: { url: "https://esahubble.org/images/heic1520b/", credit: "NASA, ESA, Digitized Sky Survey 2. Acknowledgement: Davide De Martin", alt: "Vue à grand champ des filaments de la Boucle du Cygne" } },
  { id: "vela", family: 'nebula', kind: "remnant", name: "Vestige de supernova de Vela", ra: ra(8, 35), dec: dec(-45, 50),
    distance: 800, diameter: 110, seed: 39, designations: ["Vela SNR","Supernova des Voiles"],
    fact: "Les filaments sont les restes d’une étoile massive qui a explosé dans la constellation des Voiles. La mosaïque de l’ESO en montre une partie.", source: simbad("SNR G263.9-03.3"),
    photo: { url: "https://www.eso.org/public/images/eso2214a/", credit: "ESO/VPHAS+ team. Acknowledgement: Cambridge Astronomical Survey Unit", alt: "Filaments roses et orangés du vestige de Vela parsemés d’étoiles bleues" } },
  { id: "flamme", family: 'nebula', kind: "emission", name: "Nébuleuse de la Flamme", ra: ra(5, 41.9), dec: dec(-1, 51),
    distance: 1500, diameter: 12, seed: 40, designations: ["NGC 2024","Sh2-277"],
    fact: "Dans Orion, la poussière masque les jeunes étoiles au cœur de la Flamme en lumière visible. L’image infrarouge de VISTA permet de les voir.", source: simbad("NGC 2024"),
    photo: { url: "https://www.eso.org/public/images/eso0949n/", credit: "ESO/J. Emerson/VISTA. Acknowledgment: Cambridge Astronomical Survey Unit", alt: "Vue infrarouge de la Flamme et du champ d’étoiles environnant" } },
  { id: "casque-thor", family: 'nebula', kind: "emission", name: "Nébuleuse du Casque de Thor", ra: ra(7, 18.5), dec: dec(-13, 13),
    distance: 15000, diameter: 30, seed: 41, designations: ["NGC 2359","Sh2-298"],
    fact: "Le vent d’une étoile massive de type Wolf-Rayet souffle une bulle dans le nuage moléculaire qui l’entoure.", source: simbad("NGC 2359"),
    photo: { url: "https://www.eso.org/public/images/eso1238a/", credit: "ESO/B. Bailleul", alt: "Bulle de gaz bleutée prolongée par des filaments autour du Casque de Thor" } },
  { id: "ngc2467", family: 'nebula', kind: "emission", name: "Nébuleuse de la Tête de mort", ra: ra(7, 52.5), dec: dec(-26, 26),
    distance: 4500, diameter: 15, seed: 42, designations: ["NGC 2467","Sh2-311"],
    fact: "Dans cette région de la Poupe, de jeunes étoiles éclairent le gaz et sculptent les nuages de poussière qui leur ont donné naissance.", source: simbad("NGC 2467"),
    photo: { url: "https://www.eso.org/public/images/eso1834a/", credit: "ESO", alt: "Nuages lumineux et poussières sombres de la région de formation d’étoiles NGC 2467" } },
]

export const clusters: readonly StarCluster[] = [
  { id: 'pleiades', family: 'cluster', kind: 'open', name: 'Pléiades', ra: ra(3, 47.4), dec: dec(24, 7), distance: 444, diameter: 16, stars: 1000, seed: 21,
    fact: 'Cet amas jeune d’environ 100 millions d’années compte plus d’un millier d’étoiles, dont les plus brillantes sont visibles à l’œil nu. Distance : Melis et al. (2014).', source: simbad('M45') },
  { id: 'hyades', family: 'cluster', kind: 'open', name: 'Hyades', ra: ra(4, 27), dec: dec(15, 52), distance: 153, diameter: 18, stars: 400, seed: 22,
    fact: 'Amas d’étoiles le plus proche du Soleil, à environ 150 années-lumière, il dessine le « V » de la tête du Taureau. Distance : Perryman et al. (1998).', source: simbad('Hyades') },
  { id: 'praesepe', family: 'cluster', kind: 'open', name: 'Amas de la Crèche', ra: ra(8, 40.4), dec: dec(19, 40), distance: 600, diameter: 16, stars: 1000, seed: 23,
    fact: 'Visible à l’œil nu comme une petite tache floue dans le Cancer, cet amas d’environ 600 millions d’années compte un millier d’étoiles.', source: simbad('M44') },
  { id: 'hercule-amas', family: 'cluster', kind: 'globular', name: 'Amas d’Hercule', ra: ra(16, 41.7), dec: dec(36, 27.6), distance: 23000, diameter: 145, stars: 300000, seed: 24,
    fact: 'Cet amas globulaire réunit plusieurs centaines de milliers de vieilles étoiles. En 1974, le message d’Arecibo lui a été envoyé. Distance : catalogue de Harris (2010).', source: simbad('M13') },
  { id: 'omega-centauri', family: 'cluster', kind: 'globular', name: 'Oméga du Centaure', ra: ra(13, 26.8), dec: dec(-47, 28.8), distance: 17000, diameter: 150, stars: 10_000_000, seed: 25,
    fact: 'Le plus grand amas globulaire de la Voie lactée compte environ 10 millions d’étoiles. Ce pourrait être le cœur d’une galaxie naine avalée. Distance : catalogue de Harris (2010).', source: simbad('NGC 5139') },
  { id: '47-toucan', family: 'cluster', kind: 'globular', name: '47 Toucan', ra: ra(0, 24.1), dec: dec(-72, 4.9), distance: 14700, diameter: 120, stars: 1_000_000, seed: 26,
    fact: 'Visible à l’œil nu près du Petit Nuage de Magellan, cet amas très dense rassemble environ un million d’étoiles. Distance : catalogue de Harris (2010).', source: simbad('47 Tuc') },
]

export const deepSky: readonly DeepSkyObject[] = [...nebulae, ...clusters]
