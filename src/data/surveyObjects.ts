import { cosmicDistances } from '../core/cosmology'
import { equatorialDirection } from '../core/galactic'
import { catalogueResponse } from '../scene/cosmic/catalogues'

export const DESI_SCALE = 26.7
export const DESI_SOURCE = { title: 'DESI DR1 · Survey data', url: 'https://data.desi.lbl.gov/doc/releases/dr1/' }
const pulsarSource = { title: 'ATNF · NASA HEASARC', url: 'https://heasarc.gsfc.nasa.gov/w3browse/all/atnfpulsar.html' }
const remnantSource = { title: 'SNRcat · Ferrand and Safi-Harb', url: 'https://snrcat.physics.umanitoba.ca/' }
const kpcToLy = 3261.563777

export type SurveyFamily = 'pulsar' | 'snr' | 'desi-galaxy' | 'desi-quasar'
export interface SurveyObject {
  id: string
  name: string
  designations: string[]
  family: SurveyFamily
  positionLy?: [number, number, number]
  distanceLy?: number
  distanceRangeLy?: [number, number]
  sizeLy?: number
  redshift?: number
  lightTravelYears?: number
  caption: string
  fact: string
  source: { title: string; url: string }
}

type Pulsar = [string, string, number, number, number | null, number | null]
type Remnant = [string, string[], number, number, number | null, number | null, number | null]
const known = new Map<string, SurveyObject>()
export const surveyObject = (id: string) => known.get(id)

function coordinates(ra: number, dec: number, distanceLy: number) {
  const [x, y, z] = equatorialDirection(ra, dec)
  return [x * distanceLy, y * distanceLy, z * distanceLy] as [number, number, number]
}

function skyDirection(ra: number, dec: number) {
  const degrees = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 3 })
  return `Right ascension ${degrees(ra)}°, declination ${degrees(dec)}° (J2000).`
}

function pulsar([name, alias, ra, dec, kpc, period]: Pulsar): SurveyObject {
  const distanceLy = kpc ? kpc * kpcToLy : undefined
  const periodLabel = period !== null
    ? ` Rotation period approximately ${(period * 1000).toLocaleString('en-US', { maximumSignificantDigits: 4 })} ms.` : ''
  return {
    id: name.replace('PSR ', 'psr-'), name, designations: alias ? [name, alias] : [name], family: 'pulsar',
    distanceLy, positionLy: distanceLy ? coordinates(ra, dec, distanceLy) : undefined,
    caption: 'Pulsar · ATNF Catalog', source: pulsarSource,
    fact: `A pulsar is a neutron star that we detect through its regular pulses.${periodLabel} ${distanceLy
      ? 'The marker uses the catalog’s estimated distance.'
      : `Distance unavailable. ${skyDirection(ra, dec)}`}`,
  }
}

function remnant([designation, aliases, ra, dec, min, max, angular]: Remnant): SurveyObject {
  const distanceRangeLy: [number, number] | undefined = min && max && min <= max ? [min * kpcToLy, max * kpcToLy] : undefined
  const distanceLy = distanceRangeLy ? (distanceRangeLy[0] + distanceRangeLy[1]) / 2 : undefined
  const sizeLy = distanceLy && angular ? 2 * distanceLy * Math.tan(angular * Math.PI / 21600) : undefined
  const name = aliases[0] ? `${aliases[0]} · ${designation}` : designation
  return {
    id: `snr-${designation}`, name, designations: [designation, `SNR ${designation}`, ...aliases], family: 'snr',
    distanceLy, distanceRangeLy, sizeLy, positionLy: distanceLy ? coordinates(ra, dec, distanceLy) : undefined,
    caption: 'Supernova remnant · SNRcat', source: remnantSource,
    fact: `These remnants are what a stellar explosion leaves behind. ${distanceLy
      ? 'The marker is at the midpoint of the published distance range.'
      : `The distance is too uncertain to place this object in 3D. ${skyDirection(ra, dec)}`}`,
  }
}

let galacticRequest: Promise<SurveyObject[]> | undefined
export function loadGalacticObjects() {
  return galacticRequest ??= catalogueResponse('objets-galactiques.json').then(async response => {
    const { pulsars, remnants } = await response.json() as { pulsars: Pulsar[]; remnants: Remnant[] }
    const entries = [...pulsars.map(pulsar), ...remnants.map(remnant)]
    for (const entry of entries) known.set(entry.id, entry)
    return entries
  }).catch(error => {
    galacticRequest = undefined
    throw error
  })
}

export const DESI_ROW_BYTES = 24
let desiRequest: Promise<DataView> | undefined
export function loadDesi() {
  return desiRequest ??= catalogueResponse('desi-dr1.bin').then(async response => {
    const bytes = await response.arrayBuffer()
    if (!bytes.byteLength || bytes.byteLength > 3_000_000 || bytes.byteLength % DESI_ROW_BYTES) {
      throw new Error('Invalid DESI catalog')
    }
    return new DataView(bytes)
  }).catch(error => {
    desiRequest = undefined
    throw error
  })
}

export function desiObject(rows: DataView, offset: number) {
  const target = rows.getBigUint64(offset + 16, true).toString()
  const id = `desi-${target}`
  const existing = known.get(id)
  if (existing) return existing
  const signed = rows.getFloat32(offset + 12, true)
  const quasar = signed < 0
  const redshift = Math.abs(signed)
  const { distanceLy, lightTravelYears } = cosmicDistances(redshift)
  const entry: SurveyObject = {
    id, name: `${quasar ? 'Quasar' : 'Galaxy'} DESI ${target}`, designations: [target, `DESI ${target}`],
    family: quasar ? 'desi-quasar' : 'desi-galaxy', redshift, distanceLy, lightTravelYears,
    positionLy: [0, 4, 8].map(i => rows.getFloat32(offset + i, true) * 1e6) as [number, number, number],
    caption: quasar ? 'Observed quasar · DESI DR1' : 'Observed galaxy · DESI DR1',
    fact: 'DESI measured this object’s redshift. Its comoving distance places it on the map. The light travel time is calculated separately using the same cosmological model.',
    source: DESI_SOURCE,
  }
  known.set(id, entry)
  return entry
}

export async function findDesiObject(target: string) {
  if (!/^[0-9]{12,19}$/.test(target)) return null
  const rows = await loadDesi()
  const id = BigInt(target)
  for (let offset = 0; offset < rows.byteLength; offset += DESI_ROW_BYTES) {
    if (rows.getBigUint64(offset + 16, true) === id) return desiObject(rows, offset)
  }
  return null
}

export async function desiExamples() {
  const rows = await loadDesi()
  const offsets = { galaxies: [] as number[], quasars: [] as number[] }
  for (let offset = 0; offset < rows.byteLength; offset += DESI_ROW_BYTES * 193) {
    offsets[rows.getFloat32(offset + 12, true) < 0 ? 'quasars' : 'galaxies'].push(offset)
  }
  return [offsets.galaxies, offsets.quasars].flatMap(group =>
    Array.from({ length: Math.min(6, group.length) }, (_, i) =>
      desiObject(rows, group[Math.floor((i + .5) * group.length / 6)]!)))
}
