import { clusters, featuredGalaxies, LY, type SkyObject } from './cosmos'
import { nebulae } from './deepSky'
import type { CatalogPhoto } from './observationPhotos'
import { cosmicDistances } from '../core/cosmology'

export type FeatureFamily = 'stellar-remnant' | 'active-galaxy' | 'galaxy-cluster-lens'
type FeatureModel = 'white-dwarf' | 'pulsar' | 'jet' | 'quasar' | 'cluster' | 'lens'

export interface CosmicFeature {
  id: string
  name: string
  family: FeatureFamily
  model: FeatureModel
  designations: readonly string[]
  location: Pick<SkyObject, 'ra' | 'dec' | 'distance'>
  redshift?: number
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
    sizeMeters: 12_000_000, caption: "White dwarf", measure: "Approximate diameter",
    fact: "Sirius B is the core left behind by a star that shed its outer layers. Slightly smaller than Earth, this white dwarf has a mass close to that of the Sun. Its companion Sirius A dominates the photo.",
    source: { title: "Sirius B measurements · ESA/Hubble", url: 'https://esahubble.org/news/heic0516/' },
    photo: {
      url: 'https://esahubble.org/images/heic0516a/',
      credit: 'NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)',
      alt: "Sirius B, the small dot below and left of the much brighter Sirius A",
    },
  },
  {
    id: 'pulsar-crabe', name: "Crab Pulsar", family: 'stellar-remnant', model: 'pulsar',
    designations: ['PSR B0531+21', 'PSR J0534+2200'],
    location: { ...nebulae.find(n => n.id === 'crabe')!, ra: 83.6332, dec: 22.0145 },
    sizeMeters: 20_000, caption: "Neutron star", measure: "Approximate diameter",
    fact: "At the heart of the Crab Nebula, this neutron star spins about 30 times per second. Its beams produce regular pulses each time they sweep past Earth. The displayed diameter gives the approximate scale of a neutron star.",
    source: { title: "The Crab Pulsar · NASA", url: 'https://science.nasa.gov/missions/hubble/the-crab-nebula/' },
    photo: {
      url: 'https://esahubble.org/images/heic1614a/', credit: 'ESA/Hubble & NASA',
      note: "Hubble observation of the region around the pulsar",
      alt: "The Crab Pulsar appears as a point surrounded by ripples of light",
    },
  },
  {
    id: 'jet-m87', name: "M87 jet", family: 'active-galaxy', model: 'jet',
    designations: ['Jet de M87', 'Jet de Messier 87'],
    location: featuredGalaxies.find(g => g.id === 'galaxie-m87')!,
    sizeMeters: 5_000 * LY, caption: "Galactic jet", measure: "Visible length",
    fact: "The active nucleus of M87 produces a jet of particles moving at nearly the speed of light. Hubble sees about 5,000 light-years of the jet in visible light.",
    source: { title: "Jet observations · ESA/Hubble", url: 'https://esahubble.org/images/opo1332a/' },
    photo: {
      url: 'https://esahubble.org/images/opo1332a/',
      credit: 'NASA, ESA, E. Meyer, W. Sparks, J. Biretta, J. Anderson, S.T. Sohn, and R. van der Marel (STScI), C. Norman (Johns Hopkins University), and M. Nakamura (Academia Sinica)',
      alt: "Hubble images showing bright knots along the M87 jet",
    },
  },
  {
    id: 'quasar-3c273', name: 'Quasar 3C 273', family: 'active-galaxy', model: 'quasar',
    designations: ['3C 273', 'PG 1226+023'],
    redshift: .158,
    location: { ra: 187.278, dec: 2.0524, distance: cosmicDistances(.158).distanceLy },
    sizeMeters: 200_000 * LY, caption: "Active galactic nucleus", measure: "Approximate jet length",
    fact: "A quasar is the extremely bright nucleus of a galaxy. Matter falling toward its supermassive black hole heats up and emits radiation. Hubble shows the nucleus of 3C 273 as a bright point with a jet to one side. The scene is framed at the scale of the jet.",
    source: { title: 'Quasar 3C 273 · ESA/Hubble', url: 'https://esahubble.org/images/potw1346a/' },
    photo: {
      url: 'https://esahubble.org/images/potw1346a/', credit: 'ESA/Hubble & NASA',
      alt: "Bright nucleus of quasar 3C 273 with a luminous streak",
    },
  },
  {
    id: 'vierge', name: "Virgo Cluster", family: 'galaxy-cluster-lens', model: 'cluster',
    designations: ['Virgo Cluster', 'Amas de Virgo'],
    location: clusters.find(c => c.id === 'vierge')!,
    sizeMeters: 14e6 * LY, caption: "Galaxy cluster", measure: "Illustrated extent",
    fact: "The Virgo Cluster contains more than a thousand galaxies. M87 is one of its most massive members. The model shows how galaxies are distributed in a cluster at this scale.",
    source: { title: "The Virgo Cluster · ESO", url: 'https://www.eso.org/public/images/eso0919c/' },
    photo: {
      url: 'https://www.eso.org/public/images/eso0919c/', credit: 'ESO/Digitized Sky Survey 2',
      alt: "Wide-field view of the Virgo Cluster showing many galaxies",
    },
  },
  {
    id: 'pandore', name: "Pandora’s Cluster", family: 'galaxy-cluster-lens', model: 'cluster',
    designations: ['Abell 2744', 'Pandora’s Cluster'],
    redshift: .308,
    location: { ra: 3.589, dec: -30.399, distance: cosmicDistances(.308).distanceLy },
    sizeMeters: 6e6 * LY, caption: "Galaxy cluster and gravitational lens", measure: "Illustrated extent",
    fact: "Several galaxy clusters are merging in Abell 2744. Their mass bends light from galaxies behind them. In Webb’s infrared image, some of these distant galaxies appear stretched into arcs.",
    source: { title: "Webb observations · ESA/Webb", url: 'https://esawebb.org/news/weic2305/' },
    photo: {
      url: 'https://esawebb.org/images/weic2305a/',
      credit: 'NASA, ESA, CSA, I. Labbe (Swinburne University of Technology), R. Bezanson (University of Pittsburgh), A. Pagan (STScI)',
      alt: "Galaxies in Pandora’s Cluster and arcs caused by more distant galaxies",
    },
  },
  {
    id: 'fer-a-cheval', name: "Cosmic Horseshoe", family: 'galaxy-cluster-lens', model: 'lens',
    designations: ['Cosmic Horseshoe', 'LRG 3-757'],
    redshift: .444,
    location: { ra: 177.138, dec: 19.501, distance: cosmicDistances(.444).distanceLy },
    sizeMeters: 180_000 * LY, caption: "Gravitational lens", measure: "Diagram scale",
    fact: "The orange foreground galaxy bends light from a much more distant blue galaxy. From Earth, the alignment forms an almost complete Einstein ring about 10 arcseconds across. The displayed values refer to the foreground galaxy.",
    source: { title: "Discovery of the Cosmic Horseshoe", url: 'https://arxiv.org/abs/0706.2326' },
    photo: {
      url: 'https://esahubble.org/images/potw1151a/', credit: 'ESA/Hubble & NASA',
      alt: "Nearly complete blue arc surrounding the red galaxy acting as a lens",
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
