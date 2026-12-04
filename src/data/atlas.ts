import { isVisitable } from '../core/visitTargets'
import { cosmicDistances } from '../core/cosmology'
import { featuredGalaxies, localGroup, LY, nearbyStars } from './cosmos'
import { cosmicFeatures, type FeatureFamily } from './cosmicFeatures'
import { deepSky } from './deepSky'
import { nearbyStarDetails } from './nearbyStarDetails'
import { objects } from './objects'
import type { CatalogPhoto } from './observationPhotos'
import { familyNames, smallBodies } from './smallBodies'
import { surveyObject, type Exoplanet, type SurveyFamily, type SurveyObject } from './surveyObjects'
import { MOON_SOURCE, moons, moonsOf, parentNames } from './moons'
import { PROBE_SOURCE, probes } from './probes'
import { JWST } from './jwst'

/**
 * The atlas: every object of the site in one searchable list, grouped by family.
 * Objects of `objects.ts` keep their own card; the others (small bodies, nebulae,
 * clusters, Local Group galaxies) get theirs from here.
 */

export type AtlasFamily = FeatureFamily | SurveyFamily | 'micro' | 'ground' | 'solar' | 'asteroid' | 'comet' | 'dwarf' | 'star' | 'nebula' | 'cluster' | 'galaxy' | 'cosmic' | 'illustrated-web' | 'moon' | 'spacecraft'

export const atlasFamilies: readonly { id: AtlasFamily; name: string; filter?: boolean }[] = [
  { id: 'micro', name: "Microscopic world" },
  { id: 'ground', name: "Terrestrial landmarks" },
  { id: 'solar', name: "Planet and star size comparisons" },
  { id: 'moon', name: "Moons" },
  { id: 'spacecraft', name: "Spacecraft leaving the Solar System" },
  { id: 'asteroid', name: "Asteroids", filter: true },
  { id: 'comet', name: "Comets", filter: true },
  { id: 'dwarf', name: "Dwarf planets", filter: true },
  { id: 'star', name: "Nearby stars" },
  { id: 'exoplanet', name: "Exoplanet systems · gold", filter: true },
  { id: 'nebula', name: "Nebulae", filter: true },
  { id: 'cluster', name: "Star clusters", filter: true },
  { id: 'stellar-remnant', name: "Stellar remnants" },
  { id: 'pulsar', name: "ATNF pulsars · turquoise", filter: true },
  { id: 'snr', name: "Supernova remnants · orange", filter: true },
  { id: 'galaxy', name: "Galaxies" },
  { id: 'active-galaxy', name: "Quasars and galactic jets" },
  { id: 'galaxy-cluster-lens', name: "Galaxy clusters and gravitational lenses" },
  { id: 'desi-galaxy', name: "DESI galaxies · blue", filter: true },
  { id: 'desi-quasar', name: "DESI quasars · violet", filter: true },
  { id: 'illustrated-web', name: "Illustrated cosmic web and background", filter: true },
  { id: 'cosmic', name: "Large-scale structures" },
]

export interface AtlasEntry {
  id: string
  name: string
  designations?: readonly string[]
  family: AtlasFamily
  sizeMeters?: number
  /** Distance from the Sun in light-years, when it is fixed. */
  distanceLy?: number
  distanceRangeLy?: readonly [number, number]
  redshift?: number
  lightTravelYears?: number
  /** Flies to the real position (“Visit”) rather than jumping to a scale. */
  visit: boolean
  /** Other objects to visit from this card, such as a planet's moons. */
  related?: readonly string[]
  card?: { caption: string; measure?: string; fact: string; source?: { title: string; url: string }; photo?: CatalogPhoto; planets?: readonly Exoplanet[] }
}

const nebulaKinds = { emission: 'Emission nebula', planetary: 'Planetary nebula', remnant: 'Supernova remnant', dark: 'Dark nebula' }
const clusterKinds = { open: 'Open cluster', globular: 'Globular cluster' }
const galaxyKinds = { spiral: 'Spiral galaxy', irregular: 'Irregular galaxy', dwarf: 'Dwarf galaxy', elliptical: 'Elliptical galaxy' }
const number = (value: number) => Math.round(value).toLocaleString('en-US')

const fromObjects: AtlasEntry[] = objects.map(o => ({
  id: o.id, name: o.name, sizeMeters: o.sizeMeters, visit: isVisitable(o.id),
  related: moonsOf(o.id).map(moon => moon.id),
  family: o.id === 'voyager-1' ? 'spacecraft' : o.layer === 'micro' ? 'micro' : o.layer === 'ground' ? 'ground' : o.layer === 'space' ? 'solar' : 'cosmic',
}))

const fromMoons: AtlasEntry[] = moons.map(m => ({
  id: m.id, name: m.name, designations: [`${m.name} (${parentNames[m.parent]})`], family: 'moon', sizeMeters: m.diameterKm * 1000, visit: true,
  related: [m.parent, ...moonsOf(m.parent).filter(other => other.id !== m.id).map(other => other.id)],
  card: { caption: `Moon of ${parentNames[m.parent]}`, measure: 'Mean diameter', fact: m.fact, source: MOON_SOURCE },
}))

const fromProbes: AtlasEntry[] = probes.map(p => ({
  id: p.id, name: p.name, family: 'spacecraft', visit: true,
  card: { caption: `Spacecraft · launched ${p.launch}`, fact: `${p.fact} The marker extrapolates its JPL Horizons state vector from November 28, 2026 at constant velocity.`, source: PROBE_SOURCE },
}))

const fromJwst: AtlasEntry = {
  id: JWST.id, name: JWST.name, designations: ['JWST', 'Webb'], family: 'spacecraft', sizeMeters: JWST.sizeMeters, visit: true,
  related: ['terre', 'lune'],
  card: { caption: `Space telescope at the Sun–Earth L2 point · launched ${JWST.launch}`, measure: 'Sunshield length', fact: JWST.fact, source: JWST.source },
}

const fromSmallBodies: AtlasEntry[] = smallBodies.map(b => ({
  id: b.id, name: b.name, family: b.family, sizeMeters: b.diameterKm * 1000, visit: true, related: moonsOf(b.id).map(moon => moon.id),
  card: { caption: familyNames[b.family], measure: 'Mean diameter', fact: b.fact, source: b.source },
}))

const fromDeepSky: AtlasEntry[] = deepSky.map(o => ({
  id: o.id, name: o.name, designations: o.designations, family: o.family, sizeMeters: o.diameter * LY, distanceLy: o.distance, visit: true,
  card: {
    caption: o.family === 'nebula' ? nebulaKinds[o.kind] : clusterKinds[o.kind],
    measure: o.designations ? 'Approximate diameter' : 'Diameter', source: o.source,
    photo: o.family === 'nebula' ? o.photo : undefined,
    fact: `${o.fact} The 3D rendering is illustrative.`,
  },
}))

const fromGalaxies: AtlasEntry[] = localGroup.map(g => ({
  id: g.id, name: g.name, family: 'galaxy', sizeMeters: g.diameter * LY, distanceLy: g.distance, visit: true,
  card: {
    caption: galaxyKinds[g.kind], measure: 'Diameter',
    source: { title: 'SIMBAD (CDS)', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(g.name)}` },
    fact: `A member of the Local Group, about ${number(g.distance)} light-years away. It is about ${number(g.diameter)} light-years across.`,
  },
}))

const fromFeaturedGalaxies: AtlasEntry[] = featuredGalaxies.map(g => ({
  id: g.id, name: g.name, designations: g.designations, family: 'galaxy',
  sizeMeters: g.diameter * LY, distanceLy: g.distance, visit: true,
  card: {
    caption: galaxyKinds[g.kind], measure: 'Approximate diameter', photo: g.photo,
    source: { title: 'SIMBAD (CDS)', url: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(g.designations[0]!)}` },
    fact: `${g.fact} The 3D rendering is illustrative.`,
  },
}))

const fromCosmicFeatures: AtlasEntry[] = cosmicFeatures.map(o => ({
  id: o.id, name: o.name, designations: o.designations, family: o.family,
  sizeMeters: o.sizeMeters, distanceLy: o.location.distance, redshift: o.redshift,
  lightTravelYears: o.redshift ? cosmicDistances(o.redshift).lightTravelYears : undefined, visit: true,
  card: {
    caption: o.caption, measure: o.measure, source: o.source, photo: o.photo,
    fact: `${o.fact} The 3D rendering is illustrative.`,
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
export const atlas: readonly AtlasEntry[] = [...fromObjects, ...fromMoons, ...fromProbes, fromJwst, ...fromSmallBodies, ...fromDeepSky, ...fromGalaxies, ...fromFeaturedGalaxies, ...fromCosmicFeatures, ...fromNearbyStars]
  .filter(e => !seen.has(e.id) && seen.add(e.id))

const atlasById = new Map(atlas.map(entry => [entry.id, entry]))



export function fromSurveyObject(object: SurveyObject): AtlasEntry {
  return {
    id: object.id, name: object.name, designations: object.designations, family: object.family,
    distanceLy: object.distanceLy, distanceRangeLy: object.distanceRangeLy, redshift: object.redshift,
    lightTravelYears: object.lightTravelYears, sizeMeters: object.sizeLy ? object.sizeLy * LY : undefined,
    visit: Boolean(object.positionLy),
    card: { caption: object.caption, measure: 'Estimated diameter', fact: object.fact, source: object.source, planets: object.planets },
  }
}

export function atlasEntry(id: string | null) {
  if (!id) return null
  const entry = atlasById.get(id)
  if (entry) return entry
  const object = surveyObject(id)
  return object ? fromSurveyObject(object) : null
}

/** Fold accents and apostrophe variants for forgiving search. */
export const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'").toLowerCase()

const slugify = (text: string) => normalize(text).replace(/'/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const pageSlugs = new Map<string, string>()
for (const entry of atlas) {
  const base = slugify(entry.name) || entry.id
  const slug = [...pageSlugs.values()].includes(base) ? `${base}-${slugify(entry.id)}` : base
  pageSlugs.set(entry.id, slug)
}

/** Curated entries get a static page at /objects/<English slug>/ (see site/objects.ts). */
export const objectPageSlug = (id: string) => pageSlugs.get(id) ?? null
export const objectPageSlugs: ReadonlySet<string> = new Set(pageSlugs.values())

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
export function searchAtlas(query: string, extra: readonly AtlasEntry[] = []) {
  const q = normalize(query.trim())
  if (!q) return []
  const designation = q.replace(/\s+/g, '')
  return [...atlas, ...extra].map(entry => {
    const name = normalize(entry.name)
    const words = name.split(/[^a-z0-9*]+/).filter(Boolean)
    let score = 0
    if (entry.designations?.some(value => normalize(value).replace(/\s+/g, '') === designation)) score = 120
    else if (name.startsWith(q)) score = 100
    else if (words.some(w => w.startsWith(q))) score = 80
    else if (name.includes(q)) score = 60
    else if (entry.designations?.some(value => normalize(value).includes(q))) score = 55
    else if (extra.length === 0 || atlasById.has(entry.id)) {
      const tolerance = q.length > 6 ? 2 : q.length > 3 ? 1 : 0
      const best = Math.min(...words.map(w => editDistance(q, w.slice(0, q.length + 1))))
      if (tolerance && best <= tolerance) score = 40 - best * 10
    }
    return { entry, score }
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name, 'en')).map(r => r.entry)
}
