import { shaderMaterial } from '@react-three/drei'
import { Color, DoubleSide, Group, Mesh, RingGeometry, SphereGeometry, Vector3, type ShaderMaterial } from 'three'
import { gasFragment, planetVertex, ringFragment, rockFragment } from './planetShaders'
import { textureUniforms } from './planetTextures'

const uniforms = {
  uTime: 0, uOpacity: 1, uSeed: 0, uSunDirection: new Vector3(-.58, .68, .45).normalize(),
  uDark: new Color(), uLight: new Color(),
}
const Rock = shaderMaterial({ ...uniforms, ...textureUniforms, uRelief: null, uReliefMix: 0, uRock: 0 }, planetVertex, rockFragment)
const Atmosphere = shaderMaterial({ ...uniforms, ...textureUniforms, uKind: 0, uBandCount: 20, uBandStrength: 1 }, planetVertex, gasFragment)
const Ring = shaderMaterial(uniforms, planetVertex, ringFragment)

type RockProfile = readonly [dark: string, light: string, kind: number, seed: number]
const rocks: Record<string, RockProfile> = {
  lune: ['#45484e', '#c4c4bf', 0, 2.8],
  // Earth at its real place in orbit (the comparison globe has its own shaders), and mapped moons.
  terre: ['#1d3550', '#6d8fb0', 0, 3.3],
  europa: ['#8f877b', '#e6ddcc', 0, 5.1],
  titan: ['#7a5326', '#d9a24e', 0, 9.3],
  mercure: ['#5f554a', '#bfafa0', 1, 18.6],
  mars: ['#593229', '#dc8250', 2, 37.1],
  halley: ['#262222', '#79655b', 4, 14.7],
}
type GasProfile = readonly [dark: string, light: string, kind: number, seed: number, bands: number, strength: number, tilt: number]
const gases: Record<string, GasProfile> = {
  venus: ['#ab7548', '#ffe6ae', 0, 2.3, 13, 1, .03],
  jupiter: ['#965f47', '#ebd5ac', 1, 4.8, 29, 1, -.05],
  saturne: ['#b79b74', '#f1e0b7', 2, 8.4, 33, .82, -.43],
  uranus: ['#6db3c1', '#b7e7e0', 3, 15.3, 20, .32, 1.48],
  neptune: ['#2d609e', '#7ea7d2', 4, 23.6, 22, .90, -.49],
}

function nucleus() {
  const geometry = new SphereGeometry(.5, 72, 48)
  const position = geometry.getAttribute('position')
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const { x, y, z } = point
    const ridges = .88 + .10 * Math.sin(13 * x + 5 * z) * Math.cos(10 * y + 8 * z)
      + .045 * Math.cos(19 * x - 11 * y + 9 * z)
    const waist = .74 + .26 * Math.tanh(8 * Math.abs(x + .045))
    position.setXYZ(i, x * ridges, y * .52 * ridges * waist + .05 * Math.sin(6 * x), z * .59 * ridges * waist)
  }
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  const diameter = box.max.x - box.min.x
  geometry.translate(...box.getCenter(point).negate().toArray())
  geometry.scale(1 / diameter, 1 / diameter, 1 / diameter)
  geometry.computeVertexNormals()
  return geometry
}

function palette(material: ShaderMaterial, dark: string, light: string, seed: number) {
  material.uniforms.uDark!.value = new Color(dark)
  material.uniforms.uLight!.value = new Color(light)
  material.uniforms.uSeed!.value = seed
  material.transparent = true
}

/** Centred unit-diameter bodies. The ring extends beyond Saturn's unit globe. */
export function createPlanet(id: string): Group {
  const group = new Group()
  const rock = rocks[id]
  if (rock) {
    const [dark, light, kind, seed] = rock
    const material = new Rock()
    palette(material, dark, light, seed)
    material.uniforms.uRock!.value = kind
    group.add(new Mesh(id === 'halley' ? nucleus() : new SphereGeometry(.5, 96, 64), material))
    return group
  }
  const gas = gases[id]
  if (!gas) throw new Error(`Unknown planetary body: ${id}`)
  const [dark, light, kind, seed, bands, strength, tilt] = gas
  const material = new Atmosphere()
  palette(material, dark, light, seed)
  material.uniforms.uKind!.value = kind
  material.uniforms.uBandCount!.value = bands
  material.uniforms.uBandStrength!.value = strength
  const axis = new Group()
  axis.rotation.set(id === 'saturne' ? .32 : .07, 0, tilt)
  axis.add(new Mesh(new SphereGeometry(.5, 96, 64), material))
  if (id === 'saturne') {
    const ring = new Ring()
    ring.side = DoubleSide
    ring.transparent = true
    ring.depthWrite = false
    const outerRadius = .5 * 280_000_000 / 116_460_000
    const geometry = new RingGeometry(.585, outerRadius, 192, 1).rotateX(-Math.PI / 2)
    const rings = new Mesh(geometry, ring)
    rings.renderOrder = 4
    axis.add(rings)
  }
  group.add(axis)
  return group
}
