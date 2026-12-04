import { worldIndex, worlds } from '../core/worlds'
import { frameScale } from '../state/useScaleStore'
import { m87 } from './blackHoles'

type Stop = string | readonly [id: string, scale: number, narration: string, speed?: number]

// The tour starts beside the hiker and climbs to the observable universe.
// It then flies home quickly and descends to the Planck length.
const outward = [
  'humain', 'trex', 'diplodocus', 'baleine', 'boeing', 'iss', 'stade', 'eiffel', 'everest', 'ouragan', 'terre', 'mars', 'jupiter', 'soleil',
  // Betelgeuse is shown at its real place, with the 550 light-years between it and the Sun.
  'sagittarius-a', 'heliosphere', 'proxima-distance', 'voisinage', ['betelgeuse', 18.8, 'betelgeuse'], 'voielactee', ['sagittarius-a', 21, 'sagittarius-centre'],
  'groupelocal', [m87.id, m87.scale, 'm87-vierge'], 'laniakea', 'univers',
] as const satisfies readonly Stop[]

const inward = [
  // Orders of magnitude per second: the flight home crosses 27 of them in a few seconds.
  ['humain', frameScale('humain')!, 'humain-retour', 4.5],
  'telephone', 'fourmi', 'tardigrade', 'globule', 'virus', 'adn', 'atome', 'rayon-x', 'uranium', 'proton',
  'quark', 'electron', 'neutrino', 'unification', 'corde', 'planck',
] as const satisfies readonly Stop[]

// Nearby models share a frame. These offsets favor the landmark at each stop.
const offsets: Record<string, number> = { telephone: -.07, diplodocus: -.12, everest: -.15, mars: .52 }

export const tourStops = [...outward, ...inward].map(stop => {
  const [id, scale, narration, speed] = typeof stop === 'string'
    ? [stop, frameScale(stop)! + (offsets[stop] ?? 0), stop, undefined] as const
    : stop
  return { id, scale, narration, speed: speed as number | undefined }
})

/** Consecutive stops in the same world form a chapter. The second pass through Earth is the way home. */
export const tourChapters = tourStops.reduce<{ name: string; short: string; color: string; start: number; count: number }[]>(
  (chapters, stop, index) => {
    const world = worlds[worldIndex(stop.scale)]!
    const last = chapters.at(-1)
    if (last && last.color === world.color) last.count++
    else {
      const home = chapters.some(chapter => chapter.color === world.color)
      chapters.push({ name: home ? 'Back home' : world.name, short: home ? 'Home' : world.short, color: world.color, start: index, count: 1 })
    }
    return chapters
  }, [])

export const tourChapterAt = (index: number) =>
  tourChapters.find(chapter => index >= chapter.start && index < chapter.start + chapter.count)!
