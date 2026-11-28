import { frameScale } from '../state/useScaleStore'
import { m87 } from './blackHoles'

const ids = [
  'planck', 'corde', 'unification', 'neutrino', 'electron',
  'quark', 'proton', 'uranium', 'rayon-x', 'atome', 'adn', 'virus', 'globule', 'tardigrade', 'fourmi', 'telephone', 'humain',
  'trex', 'diplodocus', 'baleine', 'boeing', 'iss', 'stade', 'eiffel', 'everest', 'ouragan', 'terre', 'mars', 'jupiter', 'soleil',
  // Betelgeuse is shown at its real place, with the 550 light-years between it and the Sun.
  'sagittarius-a', 'heliosphere', 'proxima-distance', 'voisinage', ['betelgeuse', 18.8, 'betelgeuse'], 'voielactee', ['sagittarius-a', 21, 'sagittarius-centre'],
  'groupelocal', [m87.id, m87.scale, 'm87-vierge'], 'laniakea', 'univers',
] as const

// Nearby models share a frame. These offsets favor the landmark at each stop.
const offsets: Record<string, number> = { telephone: -.07, diplodocus: -.12, everest: -.15, mars: .52 }

export const tourStops = ids.map(stop => {
  const [id, scale, narration] = typeof stop === 'string'
    ? [stop, frameScale(stop)! + (offsets[stop] ?? 0), stop] as const
    : stop
  return { id, scale, narration }
})
