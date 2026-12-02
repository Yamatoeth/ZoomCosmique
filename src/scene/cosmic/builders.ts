import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, PlaneGeometry, Points, Quaternion,
  SphereGeometry, Vector3,
} from 'three'
import { outputColor, volumeNoise, worldVertex } from '../terrainShaders'

/** Seeded random numbers, so the sky is the same at every visit. */
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const gaussian = (rand: () => number) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())

export const GlowPoints = shaderMaterial({ uDpr: 1, uFade: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uDpr, uFade;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha * uFade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = aSize * uDpr;
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 p = gl_PointCoord * 2. - 1.;
    float r2 = dot(p, p);
    if (r2 > 1.) discard;
    float core = exp(-r2 * 9.);
    float halo = exp(-r2 * 2.6) * .35;
    gl_FragColor = vec4(vColor * (core * 1.5 + halo), (core + halo) * vAlpha);
    ${outputColor}
  }
`)

/** Accumulates glowing points (local units), then builds one Points object. */
export class PointCloud {
  private readonly p: number[] = []
  private readonly c: number[] = []
  private readonly s: number[] = []
  private readonly a: number[] = []
  private readonly color = new Color()

  add(x: number, y: number, z: number, color: string | Color, size: number, alpha: number) {
    this.p.push(x, y, z)
    if (typeof color === 'string') this.color.set(color)
    else this.color.copy(color)
    this.c.push(this.color.r, this.color.g, this.color.b)
    this.s.push(size)
    this.a.push(alpha)
  }

  get count() { return this.s.length }

  build(name: string) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3))
    geometry.setAttribute('aColor', new BufferAttribute(new Float32Array(this.c), 3))
    geometry.setAttribute('aSize', new BufferAttribute(new Float32Array(this.s), 1))
    geometry.setAttribute('aAlpha', new BufferAttribute(new Float32Array(this.a), 1))
    const material = new GlowPoints({ transparent: true, depthWrite: false, blending: AdditiveBlending })
    const points = new Points(geometry, material)
    points.name = name
    points.frustumCulled = false
    points.renderOrder = 18
    return points
  }
}

export interface DiscOptions {
  radius: number
  count: number
  arms: number
  /** Arm pitch angle in degrees. */
  pitch: number
  /** Angle of the first arm at radius `armRadius`. */
  armPhase: number
  armRadius: number
  bulge: number
  bar?: { angle: number; length: number }
  /** A faint spur through a given angle (the Orion spur near the Sun). */
  spur?: { phase: number; radius: number }
  core: string
  arm: string
  young: string
  seed: number
  sizeScale?: number
}

/**
 * Points of a barred spiral galaxy in a local frame where the disc lies in XZ.
 * Angles grow counter-clockwise seen from +Y and arms wind outwards that way:
 * trailing arms for a disc turning clockwise seen from its north pole.
 */
export function spiralDisc(cloud: PointCloud, o: DiscOptions, place: (v: Vector3) => Vector3) {
  const rand = random(o.seed)
  const v = new Vector3(), tight = 1 / Math.tan(o.pitch * Math.PI / 180), k = o.sizeScale ?? 1
  const put = (r: number, phi: number, y: number) => place(v.set(r * Math.cos(phi), y, -r * Math.sin(phi)))
  const bulgeCount = Math.round(o.count * o.bulge)
  for (let i = 0; i < bulgeCount; i++) {
    const r = Math.abs(gaussian(rand)) * .09 * o.radius, phi = rand() * Math.PI * 2
    const p = put(r, phi, gaussian(rand) * .045 * o.radius)
    cloud.add(p.x, p.y, p.z, o.core, (1.4 + 1.6 * rand()) * k, .35 + .4 * rand())
  }
  if (o.bar) {
    for (let i = 0; i < o.count * .08; i++) {
      const along = (rand() * 2 - 1) * o.bar.length, across = gaussian(rand) * .035 * o.radius
      const c = Math.cos(o.bar.angle), s = Math.sin(o.bar.angle)
      const p = place(v.set(along * c - across * s, gaussian(rand) * .02 * o.radius, -(along * s + across * c)))
      cloud.add(p.x, p.y, p.z, o.core, (1.3 + rand()) * k, .35 + .3 * rand())
    }
  }
  const armCount = Math.round(o.count * .55)
  for (let i = 0; i < armCount; i++) {
    const arm = i % o.arms
    const r = Math.min(o.radius, o.radius * (.12 + -.32 * Math.log(1 - rand() * .97)))
    const phi = o.armPhase + arm * 2 * Math.PI / o.arms + Math.log(r / o.armRadius) * tight + gaussian(rand) * (.16 + .1 * rand())
    const p = put(r * (1 + gaussian(rand) * .03), phi, gaussian(rand) * .012 * o.radius)
    const kind = rand()
    const color = kind < .07 ? '#ff8fb0' : kind < .45 ? o.young : o.arm
    cloud.add(p.x, p.y, p.z, color, (kind < .07 ? 2.6 : 1.2 + 1.5 * rand() ** 3) * k, .3 + .45 * rand())
  }
  if (o.spur) {
    for (let i = 0; i < o.count * .05; i++) {
      const r = o.spur.radius * (.78 + .44 * rand())
      const phi = o.spur.phase + Math.log(r / o.spur.radius) * tight + gaussian(rand) * .05
      const p = put(r, phi, gaussian(rand) * .01 * o.radius)
      cloud.add(p.x, p.y, p.z, o.young, (1.1 + rand()) * k, .3 + .3 * rand())
    }
  }
  const fieldCount = Math.round(o.count * .2)
  for (let i = 0; i < fieldCount; i++) {
    const r = Math.min(o.radius * 1.05, -.3 * o.radius * Math.log(1 - rand() * .98)), phi = rand() * Math.PI * 2
    const p = put(r, phi, gaussian(rand) * .02 * o.radius)
    cloud.add(p.x, p.y, p.z, o.arm, (1 + rand()) * k, .18 + .25 * rand())
  }
}

/** Clumpy irregular galaxy (the Magellanic Clouds). */
export function irregular(cloud: PointCloud, count: number, radius: number, color: string, seed: number, place: (v: Vector3) => Vector3) {
  const rand = random(seed), v = new Vector3()
  const clumps = Array.from({ length: 7 }, () => [gaussian(rand) * .35, gaussian(rand) * .18, gaussian(rand) * .35, .25 + .5 * rand()] as const)
  for (let i = 0; i < count; i++) {
    const [cx, cy, cz, w] = clumps[i % clumps.length]!
    const p = place(v.set((cx + gaussian(rand) * .22 * w) * radius, (cy + gaussian(rand) * .12 * w) * radius, (cz + gaussian(rand) * .22 * w) * radius))
    cloud.add(p.x, p.y, p.z, rand() < .12 ? '#ff9fc0' : color, 1.1 + 1.4 * rand() ** 2, .3 + .4 * rand())
  }
}

/** Smooth spheroid (dwarf and elliptical galaxies). */
export function spheroid(cloud: PointCloud, count: number, radius: number, color: string, seed: number, place: (v: Vector3) => Vector3) {
  const rand = random(seed), v = new Vector3()
  for (let i = 0; i < count; i++) {
    const p = place(v.set(gaussian(rand) * .3 * radius, gaussian(rand) * .22 * radius, gaussian(rand) * .3 * radius))
    cloud.add(p.x, p.y, p.z, color, 1 + rand(), .25 + .35 * rand())
  }
}

/**
 * A cosmic web: random nodes inside a sphere joined to their nearest neighbours
 * by filaments, with galaxies strewn along the filaments and gathered at the
 * nodes. `anchors` adds real clusters as nodes.
 */
export function cosmicWeb(cloud: PointCloud, o: {
  radius: number; nodes: number; points: number; jitter: number; seed: number; anchors?: Vector3[]; size?: number; alpha?: number; innerRadius?: number
}) {
  const rand = random(o.seed)
  const nodes: Vector3[] = [...(o.anchors ?? [])]
  while (nodes.length < o.nodes) {
    const u = rand(), dir = new Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).normalize()
    nodes.push(dir.multiplyScalar(o.radius * Math.cbrt(u)))
  }
  const edges: [number, number][] = []
  const seen = new Set<string>()
  for (let i = 0; i < nodes.length; i++) {
    const near = nodes.map((n, j) => [j, n.distanceToSquared(nodes[i]!)] as const).filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1]).slice(0, 3)
    for (const [j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`
      if (!seen.has(key)) { seen.add(key); edges.push([i, j]) }
    }
  }
  const tint = new Color(), warm = new Color('#ffe7c4'), cool = new Color('#c9d8ff')
  const size = o.size ?? 1, alpha = o.alpha ?? 1
  for (let i = 0; i < o.points; i++) {
    let x: number, y: number, z: number
    if (rand() < .3) {
      const n = nodes[Math.floor(rand() ** 1.6 * nodes.length)]!
      const spread = o.jitter * 2.2
      x = n.x + gaussian(rand) * spread; y = n.y + gaussian(rand) * spread; z = n.z + gaussian(rand) * spread
    } else {
      const [a, b] = edges[Math.floor(rand() * edges.length)]!
      const t = rand()
      x = nodes[a]!.x + (nodes[b]!.x - nodes[a]!.x) * t + gaussian(rand) * o.jitter
      y = nodes[a]!.y + (nodes[b]!.y - nodes[a]!.y) * t + gaussian(rand) * o.jitter
      z = nodes[a]!.z + (nodes[b]!.z - nodes[a]!.z) * t + gaussian(rand) * o.jitter
    }
    tint.copy(warm).lerp(cool, rand())
    const pointSize = (1 + 1.2 * rand() ** 3) * size, glow = (.22 + .4 * rand()) * alpha
    if (!o.innerRadius || Math.hypot(x, y, z) >= o.innerRadius) cloud.add(x, y, z, tint, pointSize, glow)
  }
}

/** Soft diffuse glow of a galaxy disc, a quad lying in the disc plane. */
const DiscGlow = shaderMaterial({ uFade: 0, uCore: new Color('#ffd9a0'), uDisc: new Color('#9fb8ff') }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv * 2. - 1.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec2 vUv;
  uniform float uFade;
  uniform vec3 uCore, uDisc;
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vUv);
    if (r > 1.) discard;
    float bulge = exp(-r * r * 90.);
    float disc = exp(-r * 4.2) * (1. - smoothstep(.8, 1., r));
    gl_FragColor = vec4(uCore * bulge * 1.6 + uDisc * disc * .22, (bulge + disc * .35) * uFade);
    ${outputColor}
  }
`)

export function discGlow(diameter: number, normal: Vector3, core: string, disc: string) {
  const material = new DiscGlow({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide })
  material.uniforms.uCore!.value = new Color(core)
  material.uniforms.uDisc!.value = new Color(disc)
  const mesh = new Mesh(new PlaneGeometry(diameter, diameter), material)
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal)
  mesh.renderOrder = 17
  mesh.frustumCulled = false
  return mesh
}

/** Rotation taking the local +Y (disc normal) onto `normal`. */
export const tiltTo = (normal: Vector3) => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), normal)

/** The cosmic microwave background on the sphere of the observable universe. */
const Background = shaderMaterial({ uFade: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uFade;
  varying vec3 vLocal, vScene;
  ${volumeNoise}
  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    float t = .62 * volumeFbm(n * 5.) + .38 * volumeFbm(n * 17. + 3.);
    vec3 cold = vec3(.08, .2, .75), hot = vec3(1., .42, .16);
    vec3 color = mix(cold, hot, smoothstep(.36, .64, t));
    float rim = 1. - abs(dot(n, normalize(cameraPosition - vScene)));
    gl_FragColor = vec4(color * (.45 + .4 * rim), (.32 + .38 * rim) * uFade);
    ${outputColor}
  }
`)

export function microwaveSphere() {
  const material = new Background({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide })
  const mesh = new Mesh(new SphereGeometry(1, 96, 64), material)
  mesh.name = 'Cosmic microwave background'
  mesh.renderOrder = 16
  mesh.frustumCulled = false
  return mesh
}
