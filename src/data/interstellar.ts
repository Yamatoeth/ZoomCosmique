import { LY } from './cosmos'
import { AU } from './orbits'

export const HELIOPAUSE = 120 * AU
export const VOYAGER_REFERENCE_DISTANCE = 172.48 * AU
export const SEDNA_APHELION = 936.7 * AU
export const PROXIMA_DISTANCE = 4.24 * LY
export const LOCAL_CLOUD_RADIUS = 15 * LY

export type Ephemerides = {
  voyager: { epoch: string; positionKm: [number, number, number]; velocityKmS: [number, number, number] }
  sedna: { eccentricity: number; inclination: number; node: number; perihelion: number; semimajorAU: number; aphelionAU: number }
}

export const horizonsSource = { title: "NASA/JPL Horizons ephemerides", url: 'https://ssd.jpl.nasa.gov/horizons/' }
