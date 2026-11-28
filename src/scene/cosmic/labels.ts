import { Vector3 } from 'three'
import { clusters, featuredGalaxies, localGroup, nearbyStars, skyPosition } from '../../data/cosmos'
import { cosmicFeatures } from '../../data/cosmicFeatures'
import { m87, sagittarius } from '../../data/blackHoles'
import { deepSky } from '../../data/deepSky'
import { BETELGEUSE, GALACTIC_CENTER, M87_POSITION, SEDNA_APHELION_POSITION, SUN, VOYAGER } from './anchors'

export interface CosmicLabel {
  id: string
  name: string
  /** Position in metres. */
  position: Vector3
  /** Range of scales (L) over which the label shows. Earlier entries win overlaps. */
  from: number
  to: number
  card?: string
  ephemeris?: boolean
  /** Catalogue family, for the scene filters. */
  family?: string
}

const at = (o: Parameters<typeof skyPosition>[0]) => SUN.clone().add(skyPosition(o))

export const cosmicLabels: readonly CosmicLabel[] = [
  { id: 'voyager-1', name: 'Voyager 1', position: VOYAGER, from: 13, to: 14.45, card: 'voyager-1', ephemeris: true },
  { id: 'sedna', name: 'Aphélie de Sedna · 937 UA', position: SEDNA_APHELION_POSITION, from: 13.85, to: 15.05, card: 'sedna', ephemeris: true },
  { id: 'soleil', name: 'Soleil', position: SUN, from: 15.3, to: 20.2 },
  { id: 'betelgeuse', name: 'Bételgeuse', position: BETELGEUSE, from: 17.6, to: 20.1, card: 'betelgeuse' },
  { id: 'ici', name: 'Soleil · vous êtes ici', position: SUN, from: 19.9, to: 22.6 },
  // Nebulae and star clusters on the map of the Milky Way.
  ...deepSky.map(o => ({ id: o.id, name: o.name, position: at(o), from: 18.3, to: 22.3, card: o.id, family: o.family })),
  { id: 'centre', name: 'Sagittarius A* · Centre galactique', position: GALACTIC_CENTER, ...sagittarius.marker, card: sagittarius.id },
  ...nearbyStars.map(s => ({ id: s.id, name: s.name, position: at(s), from: 15.8, to: 18.7, card: s.id })),
  { id: 'voie', name: 'Voie lactée', position: GALACTIC_CENTER, from: 22.6, to: 24.6 },
  ...localGroup.map(g => ({
    id: g.id, name: g.name, position: at(g), card: g.id,
    // The Magellanic Clouds are ten times closer than Andromeda.
    from: g.distance < 5e5 ? 21.2 : 22.1, to: g.distance < 5e5 ? 23.3 : 24.6,
  })),
  { id: m87.id, name: 'M87* · Amas de la Vierge', position: M87_POSITION, ...m87.marker, card: m87.id },
  ...featuredGalaxies.map(g => ({
    id: g.id, name: g.name, position: at(g), card: g.id,
    from: g.distance < 4e7 ? 23.2 : 23.9, to: 25.4,
  })),
  ...cosmicFeatures.map(feature => {
    const scale = Math.log10(feature.sizeMeters)
    const distant = feature.location.distance > 1e9
    const range = distant ? { from: 25, to: 26.65 } : feature.id === 'vierge' ? { from: 23.9, to: 26 }
      : { from: scale - .3, to: scale + .6 }
    return { id: feature.id, name: feature.name, position: at(feature.location), card: feature.id, ...range }
  }),
  ...clusters.filter(c => !featuredGalaxies.some(g => g.id === c.id) && !cosmicFeatures.some(o => o.id === c.id)).map(c => ({
    id: c.id, name: c.name, position: at(c),
    from: c.distance < 4e7 ? 23.2 : 23.9, to: c.distance < 4e7 ? 25 : 26,
  })),
]
