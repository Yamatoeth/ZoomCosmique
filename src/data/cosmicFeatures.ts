import { clusters, featuredGalaxies, LY, type SkyObject } from './cosmos'
import { nebulae } from './deepSky'
import type { CatalogPhoto } from './observationPhotos'

export type FeatureFamily = 'stellar-remnant' | 'active-galaxy' | 'galaxy-cluster-lens'
type FeatureModel = 'white-dwarf' | 'pulsar' | 'jet' | 'quasar' | 'cluster' | 'lens'

export interface CosmicFeature {
  id: string
  name: string
  family: FeatureFamily
  model: FeatureModel
  designations: readonly string[]
  location: Pick<SkyObject, 'ra' | 'dec' | 'distance'>
  sizeMeters: number
  caption: string
  measure: string
  fact: string
  source: { title: string; url: string }
  photo: CatalogPhoto
}

export const cosmicFeatures: readonly CosmicFeature[] = [
  {
    id: 'sirius-b', name: 'Sirius B', family: 'stellar-remnant', model: 'white-dwarf',
    designations: ['Sirius B', 'WD 0642−166'],
    location: { ra: 101.287, dec: -16.716, distance: 8.6 },
    sizeMeters: 12_000_000, caption: 'Naine blanche', measure: 'Diamètre approximatif',
    fact: 'Sirius B est le cœur restant d’une étoile qui a perdu ses couches externes. À peine plus petite que la Terre, cette naine blanche a une masse proche de celle du Soleil. Sa compagne Sirius A domine la photo.',
    source: { title: 'Mesures de Sirius B · ESA/Hubble', url: 'https://esahubble.org/news/heic0516/' },
    photo: {
      url: 'https://esahubble.org/images/heic0516a/',
      credit: 'NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)',
      alt: 'Sirius B, petit point en bas à gauche de Sirius A, très brillante',
    },
  },
  {
    id: 'pulsar-crabe', name: 'Pulsar du Crabe', family: 'stellar-remnant', model: 'pulsar',
    designations: ['PSR B0531+21', 'PSR J0534+2200'],
    location: { ...nebulae.find(n => n.id === 'crabe')!, ra: 83.6332, dec: 22.0145 },
    sizeMeters: 20_000, caption: 'Étoile à neutrons', measure: 'Diamètre indicatif',
    fact: 'Au cœur de la nébuleuse du Crabe, cette étoile à neutrons tourne environ 30 fois par seconde. Ses faisceaux produisent des impulsions régulières à chaque passage dans notre direction. Le diamètre affiché est un ordre de grandeur pour une étoile à neutrons.',
    source: { title: 'Le pulsar du Crabe · NASA', url: 'https://science.nasa.gov/missions/hubble/the-crab-nebula/' },
    photo: {
      url: 'https://esahubble.org/images/heic1614a/', credit: 'ESA/Hubble & NASA',
      note: 'Hubble observe le milieu autour du pulsar',
      alt: 'Le pulsar du Crabe apparaît comme un point au milieu d’ondes lumineuses',
    },
  },
  {
    id: 'jet-m87', name: 'Jet de M87', family: 'active-galaxy', model: 'jet',
    designations: ['Jet de M87', 'Jet de Messier 87'],
    location: featuredGalaxies.find(g => g.id === 'galaxie-m87')!,
    sizeMeters: 5_000 * LY, caption: 'Jet galactique', measure: 'Longueur visible',
    fact: 'Le noyau actif de la galaxie M87 produit un jet de particules qui se déplacent à une vitesse proche de celle de la lumière. En lumière visible, Hubble en observe environ 5 000 années-lumière.',
    source: { title: 'Observations du jet · ESA/Hubble', url: 'https://esahubble.org/images/opo1332a/' },
    photo: {
      url: 'https://esahubble.org/images/opo1332a/',
      credit: 'NASA, ESA, E. Meyer, W. Sparks, J. Biretta, J. Anderson, S.T. Sohn, and R. van der Marel (STScI), C. Norman (Johns Hopkins University), and M. Nakamura (Academia Sinica)',
      alt: 'Série de vues de Hubble montrant des nœuds brillants le long du jet de M87',
    },
  },
  {
    id: 'quasar-3c273', name: 'Quasar 3C 273', family: 'active-galaxy', model: 'quasar',
    designations: ['3C 273', 'PG 1226+023'],
    location: { ra: 187.278, dec: 2.0524, distance: 2.5e9 },
    sizeMeters: 200_000 * LY, caption: 'Noyau galactique actif', measure: 'Longueur indicative du jet',
    fact: 'Un quasar est le noyau très lumineux d’une galaxie. La matière qui tombe vers son trou noir supermassif chauffe et rayonne. Sur l’image de Hubble, le noyau de 3C 273 apparaît comme un point brillant, avec un jet visible sur le côté. La scène est cadrée à l’échelle du jet.',
    source: { title: 'Quasar 3C 273 · ESA/Hubble', url: 'https://esahubble.org/images/potw1346a/' },
    photo: {
      url: 'https://esahubble.org/images/potw1346a/', credit: 'ESA/Hubble & NASA',
      alt: 'Noyau lumineux du quasar 3C 273 accompagné d’une traînée brillante',
    },
  },
  {
    id: 'vierge', name: 'Amas de la Vierge', family: 'galaxy-cluster-lens', model: 'cluster',
    designations: ['Virgo Cluster', 'Amas de Virgo'],
    location: clusters.find(c => c.id === 'vierge')!,
    sizeMeters: 14e6 * LY, caption: 'Amas de galaxies', measure: 'Étendue illustrée',
    fact: 'L’amas de la Vierge rassemble plus d’un millier de galaxies. M87 est l’une des plus massives. Le modèle montre la répartition d’un amas à cette échelle.',
    source: { title: 'L’amas de la Vierge · ESO', url: 'https://www.eso.org/public/images/eso0919c/' },
    photo: {
      url: 'https://www.eso.org/public/images/eso0919c/', credit: 'ESO/Digitized Sky Survey 2',
      alt: 'Vue à grand champ de l’amas de la Vierge montrant de nombreuses galaxies',
    },
  },
  {
    id: 'pandore', name: 'Amas de Pandore', family: 'galaxy-cluster-lens', model: 'cluster',
    designations: ['Abell 2744', 'Pandora’s Cluster'],
    location: { ra: 3.589, dec: -30.399, distance: 3.5e9 },
    sizeMeters: 6e6 * LY, caption: 'Amas de galaxies et lentille gravitationnelle', measure: 'Étendue illustrée',
    fact: 'Plusieurs amas de galaxies se rejoignent dans Abell 2744. Leur masse dévie la lumière des galaxies situées derrière eux. Sur l’image infrarouge de Webb, certaines de ces galaxies lointaines apparaissent étirées en arcs.',
    source: { title: 'Observations de Webb · ESA/Webb', url: 'https://esawebb.org/news/weic2305/' },
    photo: {
      url: 'https://esawebb.org/images/weic2305a/',
      credit: 'NASA, ESA, CSA, I. Labbe (Swinburne University of Technology), R. Bezanson (University of Pittsburgh), A. Pagan (STScI)',
      alt: 'Galaxies de l’amas de Pandore et arcs d’images de galaxies lointaines',
    },
  },
  {
    id: 'fer-a-cheval', name: 'Fer à cheval cosmique', family: 'galaxy-cluster-lens', model: 'lens',
    designations: ['Cosmic Horseshoe', 'LRG 3-757'],
    location: { ra: 177.138, dec: 19.501, distance: 4.5e9 },
    sizeMeters: 180_000 * LY, caption: 'Lentille gravitationnelle', measure: 'Échelle du schéma',
    fact: 'La galaxie orange au premier plan dévie la lumière d’une galaxie bleue beaucoup plus lointaine. Depuis la Terre, l’alignement forme presque un anneau d’Einstein d’environ 10 secondes d’arc. Le schéma reproduit cette vue apparente.',
    source: { title: 'Découverte du Fer à cheval cosmique', url: 'https://arxiv.org/abs/0706.2326' },
    photo: {
      url: 'https://esahubble.org/images/potw1151a/', credit: 'ESA/Hubble & NASA',
      alt: 'Arc bleu presque fermé autour de la galaxie rouge qui sert de lentille',
    },
  },
]

export const relatedCosmicVisits: Readonly<Partial<Record<string, readonly string[]>>> = {
  sirius: ['sirius-b'],
  'sirius-b': ['sirius'],
  crabe: ['pulsar-crabe'],
  'pulsar-crabe': ['crabe'],
  'galaxie-m87': ['jet-m87', 'vierge'],
  'jet-m87': ['galaxie-m87'],
  vierge: ['galaxie-m87'],
}
