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
  { id: 'ceres', name: 'Cérès', sbdb: '1', family: 'dwarf', diameterKm: 939.4, color: '#b8b3a8',
    fact: 'Plus gros objet de la ceinture d’astéroïdes, cette planète naine de 940 km a été explorée par la sonde Dawn, qui y a découvert des dépôts de sels brillants dans le cratère Occator.', source: sbdb('1') },
  { id: 'vesta', name: 'Vesta', sbdb: '4', family: 'asteroid', diameterKm: 525.4, shape: [1.1, .86, 1], color: '#c9bba3',
    fact: 'Vesta (525 km) porte un immense cratère d’impact, Rheasilvia, presque aussi large qu’elle. La sonde Dawn l’a étudiée en 2011 et 2012.', source: sbdb('4') },
  { id: 'pallas', name: 'Pallas', sbdb: '2', family: 'asteroid', diameterKm: 512, shape: [1.08, .94, 1], color: '#a9a69d',
    fact: 'Pallas (512 km) circule sur une orbite très inclinée, à près de 35° du plan des planètes.', source: sbdb('2') },
  { id: 'hygie', name: 'Hygie', sbdb: '10', family: 'asteroid', diameterKm: 434, color: '#8e8a83',
    fact: 'Hygie (434 km) est presque sphérique : elle pourrait un jour être classée parmi les planètes naines.', source: sbdb('10') },
  { id: 'psyche', name: 'Psyché', sbdb: '16', family: 'asteroid', diameterKm: 222, shape: [1.25, .85, .8], color: '#b4a998',
    fact: 'Psyché (environ 220 km) serait riche en métal. La sonde Psyche, lancée en 2023, doit l’atteindre en 2029.', source: sbdb('16') },
  { id: 'eros', name: 'Éros', sbdb: '433', family: 'asteroid', diameterKm: 16.8, shape: [2.05, .67, .67], color: '#b49a7c',
    fact: 'Éros, une « cacahuète » de 34 km de long, est le premier astéroïde sur lequel une sonde s’est posée : NEAR Shoemaker, en 2001.', source: sbdb('433') },
  { id: 'apophis', name: 'Apophis', sbdb: '99942', family: 'asteroid', diameterKm: .34, shape: [1.3, .9, .8], color: '#9b9087',
    fact: 'Apophis (environ 340 m) passera le 13 avril 2029 à environ 32 000 km de la surface terrestre, plus près que les satellites géostationnaires, sans risque d’impact.', source: sbdb('99942') },
  { id: 'bennu', name: 'Bennu', sbdb: '101955', family: 'asteroid', diameterKm: .49, shape: [1.04, 1, .93], color: '#6f6862',
    fact: 'La sonde OSIRIS-REx a prélevé des échantillons de Bennu (490 m) en 2020 et les a rapportés sur Terre en 2023.', source: sbdb('101955') },
  { id: 'ryugu', name: 'Ryugu', sbdb: '162173', family: 'asteroid', diameterKm: .9, shape: [1.05, 1, .9], color: '#5e5852',
    fact: 'La sonde japonaise Hayabusa2 a rapporté en 2020 des échantillons de Ryugu, un astéroïde en forme de toupie d’environ 900 m.', source: sbdb('162173') },
  { id: 'halley-comete', name: 'Comète de Halley', sbdb: '1P', family: 'comet', diameterKm: 11, shape: [1.36, .74, .74], color: '#8a7d70',
    fact: 'La comète de Halley revient environ tous les 76 ans. Partie loin du Soleil, elle reviendra au plus près de lui en 2061.', source: sbdb('1P') },
  { id: 'hale-bopp', name: 'Hale-Bopp', sbdb: 'C/1995 O1', family: 'comet', diameterKm: 60, color: '#8c8278',
    fact: 'Visible à l’œil nu pendant 18 mois en 1996 et 1997, Hale-Bopp possède un noyau exceptionnellement grand, estimé à environ 60 km.', source: sbdb('C/1995 O1') },
  { id: '67p', name: '67P/Tchourioumov-Guérassimenko', sbdb: '67P', family: 'comet', diameterKm: 3.4, shape: [1.2, .95, .85], color: '#4f4a46',
    fact: 'La sonde Rosetta a accompagné cette comète de 2014 à 2016 et y a posé l’atterrisseur Philae.', source: sbdb('67P') },
  { id: 'encke', name: 'Comète d’Encke', sbdb: '2P', family: 'comet', diameterKm: 4.8, color: '#6a625b',
    fact: 'Avec une période de 3,3 ans, Encke est la grande comète qui revient le plus souvent près du Soleil.', source: sbdb('2P') },
  { id: 'pluton', name: 'Pluton', sbdb: '134340', family: 'dwarf', diameterKm: 2376.6, color: '#d8c3a5',
    fact: 'Pluton (2 377 km) a été survolée par New Horizons en 2015, qui y a révélé une vaste plaine de glace d’azote en forme de cœur.', source: sbdb('134340') },
  { id: 'eris', name: 'Éris', sbdb: '136199', family: 'dwarf', diameterKm: 2326, color: '#ecebe6',
    fact: 'Éris (2 326 km), presque aussi grande que Pluton, a été découverte en 2005. Elle a conduit à créer la catégorie des planètes naines.', source: sbdb('136199') },
  { id: 'haumea', name: 'Hauméa', sbdb: '136108', family: 'dwarf', diameterKm: 1632, shape: [1.29, 1.03, .66], color: '#e6e4dd',
    fact: 'Hauméa tourne sur elle-même en moins de 4 heures, ce qui l’a étirée en ellipsoïde. Elle possède même un anneau, découvert en 2017.', source: sbdb('136108') },
  { id: 'makemake', name: 'Makémaké', sbdb: '136472', family: 'dwarf', diameterKm: 1430, color: '#cf9f7c',
    fact: 'Makémaké, planète naine de la ceinture de Kuiper d’environ 1 430 km, est recouverte de glace de méthane rougeâtre.', source: sbdb('136472') },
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

export const familyNames: Record<SmallBodyFamily, string> = { asteroid: 'Astéroïde', comet: 'Comète', dwarf: 'Planète naine' }
export const familyColors: Record<SmallBodyFamily, string> = { asteroid: '#c9b79c', comet: '#9fd4ff', dwarf: '#e7c8a8' }
