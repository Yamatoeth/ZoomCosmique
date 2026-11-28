import { Box3, Vector3 } from 'three'
import { EARTH_RADIUS } from '../../core/focus'
import { smoothstep } from '../../core/scaleMath'
import { objects, type SpaceKind } from '../../data/objects'
import { betelgeuse, skyPosition } from '../../data/cosmos'
import { sagittarius } from '../../data/blackHoles'

// Comparison positions in metres; orbital distances belong to the orbital layer.
const bodies = objects.filter(o => o.layer === 'space')
const sunIndex = bodies.findIndex(o => o.visual === 'soleil')
const goldenAngle = 137.5 * Math.PI / 180
const positions = new Map<SpaceKind, Vector3>()
for (const [index, body] of bodies.entries()) {
  const angle = (index - sunIndex) * goldenAngle + 2.32
  const r = body.sizeMeters * 1.3
  positions.set(body.visual, body.visual === 'terre' ? new Vector3(0, -EARTH_RADIUS, 0)
    : new Vector3(r * Math.cos(angle), body.sizeMeters * .88, r * Math.sin(angle)))
}
// Betelgeuse at its real place in Orion, some 550 light-years away. Its size is
// compared with the solar system by a ghost outline around the Sun instead.
positions.set('betelgeuse', positions.get('soleil')!.clone().add(skyPosition(betelgeuse)))
positions.set('sagittarius-a', positions.get('soleil')!.clone().add(new Vector3(sagittarius.sizeMeters * 1.84, 0, 0)))
// Halley's nucleus (11 km) arrives right after Everest (8,8 km): the spiral put it
// in front of the mountain. Float it high in the sky, beyond the summit.
{
  const size = bodies.find(b => b.visual === 'halley')!.sizeMeters
  const angle = -70 * Math.PI / 180
  positions.set('halley', new Vector3(1.7 * size * Math.cos(angle), 1.5 * size, 1.7 * size * Math.sin(angle)))
}
// Fixed comparison arc at Earth's centre height (not orbital positions).
const terrestrialArc = {
  mercure: [-17, -1], lune: [-9, -16], mars: [8.5, -17], venus: [22, 0], terre: [0, 0],
} as const
export const terrestrialBodies = new Set<string>(Object.keys(terrestrialArc))
const terrestrialBounds = new Box3()
for (const body of bodies) {
  if (!Object.hasOwn(terrestrialArc, body.visual)) continue
  const [x, z] = terrestrialArc[body.visual as keyof typeof terrestrialArc]
  const position = new Vector3(x * 1e6, -EARTH_RADIUS, z * 1e6)
  positions.set(body.visual, position)
  const radius = body.sizeMeters / 2
  terrestrialBounds.union(new Box3(position.clone().addScalar(-radius), position.clone().addScalar(radius)))
}
export const terrestrialCenter = terrestrialBounds.getCenter(new Vector3())
export const terrestrialComparison = (L: number) => smoothstep((L - 6.05) / .25) * (1 - smoothstep((L - 7.5) / .42))

export const spacePosition = (kind: SpaceKind) => positions.get(kind)!
export const SUN_DIRECTION = spacePosition('soleil').clone().sub(spacePosition('terre')).normalize()
