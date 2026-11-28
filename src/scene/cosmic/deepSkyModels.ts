import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending,
  PlaneGeometry, Vector3,
} from 'three'
import type { DeepSkyObject, Nebula, StarCluster } from '../../data/deepSky'
import { outputColor } from '../terrainShaders'
import { gaussian, PointCloud, random } from './builders'

/**
 * Illustrative volumes for nebulae and star clusters, in a local frame where one
 * unit is one light-year. Nebulae are made of soft camera-facing puffs whose
 * size is in light-years (so they stay smooth when visited at their own scale);
 * stars are pixel-sized glows.
 */

const Puffs = shaderMaterial({ uFade: 0, uDark: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aOffset;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vUv = position.xy * 2.;
    vColor = aColor;
    vAlpha = aAlpha;
    float scale = length(modelMatrix[0].xyz);
    vec4 center = modelViewMatrix * vec4(aOffset, 1.);
    center.xy += position.xy * aSize * scale;
    gl_Position = projectionMatrix * center;
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uFade, uDark;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    #include <logdepthbuf_fragment>
    float r2 = dot(vUv, vUv);
    if (r2 > 1.) discard;
    float soft = exp(-r2 * 3.2) * (1. - r2);
    // Glowing gas adds light; dark dust (uDark = 1) is blended over what lies behind.
    gl_FragColor = vec4(vColor * mix(soft, 1., uDark), soft * vAlpha * uFade);
    ${outputColor}
  }
`)

class PuffCloud {
  readonly offsets: number[] = []
  readonly colors: number[] = []
  readonly sizes: number[] = []
  readonly alphas: number[] = []
  private readonly c = new Color()
  add(x: number, y: number, z: number, size: number, color: string, alpha: number) {
    this.offsets.push(x, y, z)
    this.c.set(color)
    this.colors.push(this.c.r, this.c.g, this.c.b)
    this.sizes.push(size)
    this.alphas.push(alpha)
  }
  build(dark = false) {
    const geometry = new InstancedBufferGeometry()
    geometry.index = new PlaneGeometry(1, 1).index
    geometry.setAttribute('position', new PlaneGeometry(1, 1).getAttribute('position'))
    geometry.setAttribute('aOffset', new InstancedBufferAttribute(new Float32Array(this.offsets), 3))
    geometry.setAttribute('aColor', new InstancedBufferAttribute(new Float32Array(this.colors), 3))
    geometry.setAttribute('aSize', new InstancedBufferAttribute(new Float32Array(this.sizes), 1))
    geometry.setAttribute('aAlpha', new InstancedBufferAttribute(new Float32Array(this.alphas), 1))
    geometry.instanceCount = this.sizes.length
    const material = new Puffs({ transparent: true, depthWrite: false, blending: dark ? NormalBlending : AdditiveBlending })
    material.uniforms.uDark!.value = dark ? 1 : 0
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = dark ? 17 : 16
    return mesh
  }
}

/** Smooth 3D value noise in [0, 1]. */
function noise3(seed: number) {
  const hash = (x: number, y: number, z: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.13) * 43758.5453
    return h - Math.floor(h)
  }
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const value = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
    const xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi)
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const corner = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
    return lerp(lerp(lerp(corner(0, 0, 0), corner(1, 0, 0), xf), lerp(corner(0, 1, 0), corner(1, 1, 0), xf), yf),
      lerp(lerp(corner(0, 0, 1), corner(1, 0, 1), xf), lerp(corner(0, 1, 1), corner(1, 1, 1), xf), yf), zf)
  }
  return (x: number, y: number, z: number) => .55 * value(x, y, z) + .3 * value(x * 2.1, y * 2.1, z * 2.1) + .15 * value(x * 4.3, y * 4.3, z * 4.3)
}

function emission(n: Nebula, puffs: PuffCloud, stars: PointCloud, rand: () => number) {
  const R = n.diameter / 2, density = noise3(n.seed)
  const count = 2200
  let placed = 0, guard = 0
  while (placed < count && guard++ < count * 12) {
    const p = new Vector3(gaussian(rand) * .45, gaussian(rand) * .32, gaussian(rand) * .4)
    if (p.length() > 1.25) continue
    const d = density(p.x * 2.6 + 9, p.y * 2.6 + 3, p.z * 2.6 + 5)
    if (d < .5 + .25 * rand()) continue
    const core = Math.exp(-p.lengthSq() * 5)
    const color = rand() < .2 + .45 * core ? (rand() < .5 ? '#6fe6d4' : '#8fd8ff') : rand() < .7 ? '#ff5d78' : '#ff8fa0'
    puffs.add(p.x * R, p.y * R, p.z * R, R * (.08 + .2 * rand()), color, .05 + .09 * d + .1 * core)
    placed++
  }
  // Young hot stars that light the gas.
  for (let i = 0; i < 70; i++) {
    stars.add(gaussian(rand) * R * .25, gaussian(rand) * R * .2, gaussian(rand) * R * .25, rand() < .3 ? '#ffffff' : '#bcd6ff', 2.2 + 3 * rand() ** 3, .9)
  }
  if (n.id === 'aigle') {
    // The Pillars of Creation: three dusty columns some 4 light-years tall.
    const dust = new PuffCloud()
    for (const [x, h, w] of [[-1.6, 4, .55], [0, 2.6, .45], [1.5, 1.6, .38]] as const) {
      for (let k = 0; k < 90; k++) {
        const t = rand()
        dust.add(x + gaussian(rand) * w * .3, -2 + t * h, gaussian(rand) * w * .3, w * (.55 + .5 * rand()) * (1.1 - t * .4), '#2a1810', .5)
      }
      for (let k = 0; k < 25; k++) puffs.add(x + gaussian(rand) * w * .25, -2 + h * (.85 + .2 * rand()), 0, w * .7, '#ffd4a8', .25)
    }
    return dust
  }
  return null
}

function planetary(n: Nebula, puffs: PuffCloud, stars: PointCloud, rand: () => number) {
  const R = n.diameter / 2
  // A thick ring seen nearly face-on, with a faint bluish interior: the hole stays clear.
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2, ring = .68 + gaussian(rand) * .07
    const outer = ring > .72
    puffs.add(Math.cos(a) * ring * R, gaussian(rand) * R * .07, Math.sin(a) * ring * R * .82,
      R * (.04 + .06 * rand()), outer ? (rand() < .6 ? '#ff6b5a' : '#ffb06a') : '#4fd6e8', outer ? .5 : .38)
  }
  for (let i = 0; i < 160; i++) puffs.add(gaussian(rand) * R * .22, gaussian(rand) * R * .05, gaussian(rand) * R * .2, R * .14, '#5aa8ff', .03)
  stars.add(0, 0, 0, '#ffffff', 5, 1) // white dwarf
  return null
}

function remnant(n: Nebula, puffs: PuffCloud, stars: PointCloud, rand: () => number) {
  const R = n.diameter / 2
  // Filaments wrapped on an elongated shell, around a blue synchrotron glow.
  for (let f = 0; f < 46; f++) {
    let theta = rand() * Math.PI, phi = rand() * Math.PI * 2
    const dt = gaussian(rand) * .06, dp = gaussian(rand) * .08
    for (let k = 0; k < 32; k++) {
      theta += dt; phi += dp
      const r = .85 + .15 * rand()
      puffs.add(Math.sin(theta) * Math.cos(phi) * R * r, Math.cos(theta) * R * .66 * r, Math.sin(theta) * Math.sin(phi) * R * .7 * r,
        R * (.03 + .05 * rand()), rand() < .5 ? '#ff7a4a' : rand() < .6 ? '#ffc35a' : '#ff4d6a', .2)
    }
  }
  for (let i = 0; i < 500; i++) puffs.add(gaussian(rand) * R * .35, gaussian(rand) * R * .25, gaussian(rand) * R * .3, R * (.12 + .15 * rand()), '#8fb6ff', .045)
  stars.add(0, 0, 0, '#e8f0ff', 5.5, 1) // the Crab pulsar
  return null
}

function dark(n: Nebula, puffs: PuffCloud, stars: PointCloud, rand: () => number) {
  const H = n.diameter
  // The glowing curtain of IC 434 behind, then the dark horse-head silhouette in front.
  for (let i = 0; i < 1600; i++) {
    puffs.add((rand() - .5) * H * 3, (rand() - .2) * H * 2.6, -H * .4 + gaussian(rand) * H * .1, H * (.12 + .2 * rand()), rand() < .8 ? '#ff4f6a' : '#ff8a9a', .06)
  }
  const dust = new PuffCloud()
  const profile = (t: number) => t < .55 ? [0, t * H * .9, H * .2] : [H * .32 * Math.sin((t - .55) * 4.2), H * .5 + (t - .55) * H * .55, H * .17]
  for (let k = 0; k < 900; k++) {
    const t = rand(), [cx, cy, w] = profile(t)
    dust.add(cx! + gaussian(rand) * w! * .5, cy! - H * .4 + gaussian(rand) * w! * .3, gaussian(rand) * w! * .3, w! * (.5 + .6 * rand()), '#1a0d0c', .55)
  }
  for (let k = 0; k < 500; k++) dust.add((rand() - .5) * H * 3, -H * .45 - rand() * H * .5, 0, H * .35, '#130a0a', .5)
  stars.add(H * .9, H * .7, 0, '#ffffff', 5, .9) // σ Orionis side light
  return dust
}

function cluster(c: StarCluster, stars: PointCloud, rand: () => number, real: number[][] | undefined, puffs?: PuffCloud) {
  const R = c.diameter / 2
  if (c.kind === 'open') {
    // Real member stars when the catalogue has them, plus fainter generated members.
    for (const [x, y, z, r, g, b, s] of real ?? []) stars.add(x!, y!, z!, new Color(r!, g!, b!), s! * 1.35, 1)
    if (c.id === 'pleiades') {
      // The blue reflection nebula: starlight scattered by a dust cloud the cluster is crossing.
      for (let i = 0; i < 700; i++) {
        puffs!.add(gaussian(rand) * R * .3, gaussian(rand) * R * .12, gaussian(rand) * R * .3, R * (.08 + .12 * rand()), rand() < .7 ? '#6f9dff' : '#9fc0ff', .035)
      }
    }
    const fill = real ? 260 : 600
    for (let i = 0; i < fill; i++) {
      const p = new Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).multiplyScalar(R * .45)
      stars.add(p.x, p.y, p.z, rand() < .4 ? '#fff1dc' : '#ffd2a8', 1.3 + rand(), .55)
    }
    return
  }
  // Globular cluster: a dense, centrally concentrated swarm of old stars.
  const core = R * .06
  for (let i = 0; i < 12000; i++) {
    const u = rand()
    const r = core * Math.tan(u * Math.atan(R / core)) // King-like profile out to the tidal radius
    const d = new Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).normalize().multiplyScalar(r)
    const color = rand() < .04 ? '#bcd4ff' : rand() < .5 ? '#ffe0b0' : '#ffc890'
    stars.add(d.x, d.y, d.z, color, 1.1 + 1.6 * rand() ** 4, .7)
  }
}

/** Builds the local model (one unit = one light-year) and a marker colour. */
export function deepSkyModel(object: DeepSkyObject, real?: number[][]) {
  const group = new Group()
  group.name = object.name
  const rand = random(object.seed * 7919)
  const puffs = new PuffCloud(), stars = new PointCloud()
  let dust: PuffCloud | null = null
  if (object.family === 'cluster') cluster(object, stars, rand, real, puffs)
  else if (object.kind === 'emission') dust = emission(object, puffs, stars, rand)
  else if (object.kind === 'planetary') dust = planetary(object, puffs, stars, rand)
  else if (object.kind === 'remnant') dust = remnant(object, puffs, stars, rand)
  else dust = dark(object, puffs, stars, rand)
  const meshes: Mesh[] = []
  if (puffs.sizes.length) meshes.push(puffs.build())
  if (dust) meshes.push(dust.build(true))
  const points = stars.count ? stars.build(object.name) : null
  if (meshes.length) group.add(...meshes)
  if (points) group.add(points)
  return { group, meshes, points }
}

export const familyMarker: Record<string, string> = { emission: '#ff7a92', planetary: '#62e0e0', remnant: '#ffae6a', dark: '#c98a7a', open: '#bcd6ff', globular: '#ffd9a0' }
