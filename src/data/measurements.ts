import { m87, sagittarius } from './blackHoles'
import { objects, type ScaleObject } from './objects'
import type { AtlasEntry } from './atlas'

const measures: Readonly<Record<string, string>> = {
  ant: 'Length', bacterium: 'Length', tardigrade: 'Length', hair: 'Thickness', sand: 'Size', coin: 'Diameter',
  human: 'Height', giraffe: 'Height', sequoia: 'Height', eiffel: 'Height', burj: 'Height', everest: 'Altitude',
  whale: 'Length', trex: 'Length', diplodocus: 'Length', plane: 'Length', station: 'Span', hurricane: 'Diameter',
  atom: 'Two Bohr radii', xray: 'Wavelength', gamma: 'Wavelength',
  voyager: 'Reference distance from the Sun', sedna: 'Aphelion distance', 'proxima-distance': 'Distance',
  hand: 'Length', phone: 'Height', stadium: 'Major axis', city: 'Extent',
}

export function profileMeasure(object: ScaleObject) {
  if (object.measure) return object.measure.label
  if (object.id === m87.id || object.id === sagittarius.id) return 'Horizon diameter (non-rotating)'
  return measures[object.visual] ?? 'Diameter'
}

const objectsById = new Map<string, ScaleObject>(objects.map(object => [object.id, object]))
const otherDimensions = new Set(['gamma', 'rayon-x', 'voyager-1', 'sedna', 'proxima-distance'])
const spheres = new Set(['lune', 'mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune', 'soleil'])

export interface ComparisonMeasurement {
  id: string
  name: string
  meters: number
  label: string
  prefix?: string
  round: boolean
}

export function comparisonMeasurement(entry: AtlasEntry): ComparisonMeasurement | null {
  const meters = entry.sizeMeters
  if (meters === undefined || !Number.isFinite(meters) || meters <= 0 || otherDimensions.has(entry.id)) return null
  const object = objectsById.get(entry.id)
  const measure = object?.measure
  const label = object ? profileMeasure(object) : entry.card?.measure
  if (!label || ['Limit', 'Hypothetical', 'Illustration'].includes(measure?.badge ?? '') ||
      label === 'Diagram scale' || label === 'Illustrated extent') return null
  return { id: entry.id, name: entry.name, meters, label, prefix: measure?.prefix, round: spheres.has(entry.id) }
}
