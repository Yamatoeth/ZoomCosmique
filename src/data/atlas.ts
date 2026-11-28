import { isVisitable } from '../core/visitTargets'
import { featuredGalaxies, localGroup, LY, nearbyStars } from './cosmos'
import { cosmicFeatures, type FeatureFamily } from './cosmicFeatures'
import { deepSky } from './deepSky'
import { nearbyStarDetails } from './nearbyStarDetails'
import { objects } from './objects'
import type { CatalogPhoto } from './observationPhotos'
import { familyNames, smallBodies } from './smallBodies'

/**
 * The atlas: every object of the site in one searchable list, grouped by family.
 * Objects of `objects.ts` keep their own card; the others (small bodies, nebulae,
 * clusters, Local Group galaxies) get theirs from here.
 */

export type AtlasFamily = FeatureFamily | 'micro' | 'ground' | 'solar' | 'asteroid' | 'comet' | 'dwarf' | 'star' | 'nebula' | 'cluster' | 'galaxy' | 'cosmic'

export const atlasFamilies: readonly { id: AtlasFamily; name: string; filter?: boolean }[] = [
  { id: 'micro', name: 'Monde microscopique' },
  { id: 'ground', name: 'Repères terrestres' },
  { id: 'solar', name: 'Planètes et étoiles comparées' },
  { id: 'asteroid', name: 'Astéroïdes', filter: true },
  { id: 'comet', name: 'Comètes', filter: true },
  { id: 'dwarf', name: 'Planètes naines', filter: true },
  { id: 'star', name: 'Étoiles voisines' },
  { id: 'nebula', name: 'Nébuleuses', filter: true },
  { id: 'cluster', name: 'Amas d’étoiles', filter: true },
  { id: 'stellar-remnant', name: 'Restes d’étoiles' },
  { id: 'galaxy', name: 'Galaxies' },
  { id: 'active-galaxy', name: 'Quasars et jets galactiques' },
  { id: 'galaxy-cluster-lens', name: 'Amas de galaxies et lentilles gravitationnelles' },
  { id: 'cosmic', name: 'Grandes structures' },
]

export interface AtlasEntry {
  id: string
  name: string
  designations?: readonly string[]
  family: AtlasFamily
  sizeMeters?: number
  /** Distance from the Sun in light-years, when it is fixed. */
  distanceLy?: number
  /** Flies to the real position (« Y aller ») rather than jumping to a scale. */
  visit: boolean
  card?: { caption: string; measure?: string; fact: string; source?: { title: string; url: string }; photo?: CatalogPhoto }
}

const nebulaKinds = { emission: 'Nébuleuse en émission', planetary: 'Nébuleuse planétaire', remnant: 'Reste de supernova', dark: 'Nébuleuse obscure' }
const clusterKinds = { open: 'Amas ouvert', globular: 'Amas globulaire' }
const galaxyKinds = { spiral: 'Galaxie spirale', irregular: 'Galaxie irrégulière', dwarf: 'Galaxie naine', elliptical: 'Galaxie elliptique' }
const number = (value: number) => Math.round(value).toLocaleString('fr-FR')

const fromObjects: AtlasEntry[] = objects.map(o => ({
  id: o.id, name: o.name, sizeMeters: o.sizeMeters, visit: isVisitable(o.id),
  family: o.layer === 'micro' ? 'micro' : o.layer === 'ground' ? 'ground' : o.layer === 'space' ? 'solar' : 'cosmic',
}))

const fromSmallBodies: AtlasEntry[] = smallBodies.map(b => ({
  id: b.id, name: b.name, family: b.family, sizeMeters: b.diameterKm * 1000, visit: true,
  card: { caption: familyNames[b.family], measure: 'Diamètre moyen', fact: b.fact, source: b.source },
}))

const fromDeepSky: AtlasEntry[] = deepSky.map(o => ({
  id: o.id, name: o.name, designations: o.designations, family: o.family, sizeMeters: o.diameter * LY, distanceLy: o.distance, visit: true,
  card: {
    caption: o.family === 'nebula' ? nebulaKinds[o.kind] : clusterKinds[o.kind],
    measure: o.designations ? 'Diamètre indicatif' : 'Diamètre', source: o.source,
    photo: o.family === 'nebula' ? o.photo : undefined,
    fact: `${o.fact} Le rendu en volume est une illustration.`,
  },
}))

const fromGalaxies: AtlasEntry[] = localGroup.map(g => ({
  id: g.id, name: g.name, family: 'galaxy', sizeMeters: g.diameter * LY, distanceLy: g.distance, visit: true,
  card: {
    caption: galaxyKinds[g.kind], measure: 'Diamètre',
    source: { title: 'SIMBAD (CDS)', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(g.name)}` },
    fact: `Membre du Groupe local, à environ ${number(g.distance)} années-lumière de nous. Elle mesure environ ${number(g.diameter)} années-lumière de diamètre.`,
  },
}))

const fromFeaturedGalaxies: AtlasEntry[] = featuredGalaxies.map(g => ({
  id: g.id, name: g.name, designations: g.designations, family: 'galaxy',
  sizeMeters: g.diameter * LY, distanceLy: g.distance, visit: true,
  card: {
    caption: galaxyKinds[g.kind], measure: 'Diamètre indicatif', photo: g.photo,
    source: { title: 'SIMBAD (CDS)', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(g.designations[0]!)}` },
    fact: `${g.fact} Le rendu en volume est une illustration.`,
  },
}))

const fromCosmicFeatures: AtlasEntry[] = cosmicFeatures.map(o => ({
  id: o.id, name: o.name, designations: o.designations, family: o.family,
  sizeMeters: o.sizeMeters, distanceLy: o.location.distance, visit: true,
  card: {
    caption: o.caption, measure: o.measure, source: o.source, photo: o.photo,
    fact: `${o.fact} Le rendu 3D est une illustration.`,
  },
}))

const fromNearbyStars: AtlasEntry[] = nearbyStars.map(star => {
  const details = nearbyStarDetails[star.id]!
  return {
    id: star.id, name: star.name, designations: [details.designation], family: 'star', distanceLy: star.distance, visit: true,
    card: {
      caption: details.caption, fact: details.fact,
      source: { title: 'SIMBAD (CDS)', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(details.designation)}` },
    },
  }
})

const seen = new Set<string>()
export const atlas: readonly AtlasEntry[] = [...fromObjects, ...fromSmallBodies, ...fromDeepSky, ...fromGalaxies, ...fromFeaturedGalaxies, ...fromCosmicFeatures, ...fromNearbyStars]
  .filter(e => !seen.has(e.id) && seen.add(e.id))

export const atlasEntry = (id: string | null) => id ? atlas.find(e => e.id === id) ?? null : null

/** Lower case without accents, for forgiving search. */
export const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function editDistance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]!
}

/** Ranked search: prefix, then substring, then words within one or two typos. */
export function searchAtlas(query: string) {
  const q = normalize(query.trim())
  if (!q) return []
  const designation = q.replace(/\s+/g, '')
  return atlas.map(entry => {
    const name = normalize(entry.name)
    const words = name.split(/[^a-z0-9*]+/).filter(Boolean)
    let score = 0
    if (entry.designations?.some(value => normalize(value).replace(/\s+/g, '') === designation)) score = 120
    else if (name.startsWith(q)) score = 100
    else if (words.some(w => w.startsWith(q))) score = 80
    else if (name.includes(q)) score = 60
    else {
      const tolerance = q.length > 6 ? 2 : q.length > 3 ? 1 : 0
      const best = Math.min(...words.map(w => editDistance(q, w.slice(0, q.length + 1))))
      if (tolerance && best <= tolerance) score = 40 - best * 10
    }
    return { entry, score }
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name, 'fr')).map(r => r.entry)
}
