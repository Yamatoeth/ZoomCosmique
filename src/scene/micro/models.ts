import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, IcosahedronGeometry,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Points, SphereGeometry, TubeGeometry, Vector2, Vector3, type Material,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { MicroKind } from '../../data/objects'
import { outputColor, worldVertex } from '../terrainShaders'
import { random } from '../cosmic/builders'
import { electron, neutrino, stringLoop, unification } from './deep'

/*
 * Procedural models of the microscopic world. Each factory builds its model in
 * arbitrary units; `userData.measure` gives the characteristic dimension when it
 * is not simply the height (or the length for horizontal subjects), so that the
 * catalogue scales the model to its real size.
 */

const std = (color: string, roughness = .55, metalness = 0, emissive = '#000000', emissiveIntensity = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity })

/** Soft glowing cloud: bright where the surface faces the viewer, fading at the rim. */
const Cloud = shaderMaterial({ uOpacity: 1, uTime: 0, uColor: new Color('#6f8dff'), uCore: new Color('#ffffff'), uPower: 1.6, uSwirl: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity, uTime, uPower, uSwirl;
  uniform vec3 uColor, uCore;
  varying vec3 vLocal, vScene;
  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    float facing = clamp(dot(n, normalize(cameraPosition - vScene)), 0., 1.);
    float density = pow(facing, uPower);
    // Optional slow swirl for fields (the gluon sea inside a proton).
    float swirl = .5 + .5 * sin(5. * n.x + uTime * .7 + 3. * sin(4. * n.y + uTime * .3)) * cos(5. * n.z - uTime * .5 + 3. * sin(4. * n.x - uTime * .2));
    density *= mix(1., .55 + .9 * swirl, uSwirl);
    vec3 color = mix(uColor, uCore, pow(facing, 6.));
    gl_FragColor = vec4(color * (.35 + density), density * .85 * uOpacity);
    ${outputColor}
  }
`)

function cloud(color: string, core: string, power = 1.6, swirl = 0) {
  const m = new Cloud()
  m.uniforms.uColor!.value = new Color(color)
  m.uniforms.uCore!.value = new Color(core)
  m.uniforms.uPower!.value = power
  m.uniforms.uSwirl!.value = swirl
  m.transparent = true
  m.depthWrite = false
  m.blending = AdditiveBlending
  return m
}

function add(group: Group, geometry: ConstructorParameters<typeof Mesh>[0], material: Material,
  position: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(...position)
  mesh.scale.set(...scale)
  group.add(mesh)
  return mesh
}

const tube = (points: [number, number, number][], radius: number, segments = 48) =>
  new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), segments, radius, 8, false)

function ant() {
  const g = new Group()
  const shell = std('#2a1a12', .35, .1)
  const sphere = new SphereGeometry(1, 28, 18)
  add(g, sphere, shell, [1.55, .62, 0], [.42, .36, .36])       // head
  add(g, sphere, shell, [.85, .58, 0], [.42, .22, .22])        // thorax
  add(g, sphere, shell, [.42, .55, 0], [.1, .12, .12])         // petiole
  add(g, sphere, shell, [-.35, .68, 0], [.72, .46, .48])       // gaster
  for (const side of [-1, 1]) {
    for (const [i, x] of [1.08, .86, .64].entries()) {
      const reach = (i - 1) * .55
      add(g, tube([[x, .5, side * .12], [x + reach * .4, .78, side * .55], [x + reach, 0, side * .95]], .035), shell)
    }
    add(g, tube([[1.8, .8, side * .12], [2.05, 1.15, side * .3], [2.45, 1.0, side * .45]], .025), shell)
    add(g, sphere, shell, [1.78, .67, side * .26], [.06, .06, .06])
  }
  return g
}

function coin() {
  const g = new Group()
  // Outer brass ring and inner silvery disc, as on the bimetallic 1 € coin.
  const ring = new LatheGeometry([new Vector2(.72, 0), new Vector2(1, 0), new Vector2(1, .233), new Vector2(.72, .233)], 96)
  add(g, ring, std('#c9a24a', .32, .85))
  add(g, new CylinderGeometry(.72, .72, .225, 96), std('#c2c5c8', .3, .9), [0, .1125, 0])
  add(g, new CylinderGeometry(.6, .6, .24, 96), std('#b6babd', .38, .85), [0, .12, 0])
  return g
}

function tardigrade() {
  // A plump, segmented barrel with four pairs of stubby clawed legs and a snout.
  const g = new Group()
  const cuticle = std('#d9c3a3', .62, 0, '#3b2a18', .18)
  const shade = std('#c3a784', .6)
  const claw = std('#5a4632', .45)
  const sphere = new SphereGeometry(1, 36, 24)
  const segments: [number, number, number][] = [[-1.55, .62, .5], [-.75, .74, .62], [.05, .78, .66], [.85, .74, .62], [1.6, .6, .5]]
  for (const [x, ry, rz] of segments) add(g, sphere, cuticle, [x, .95, 0], [.62, ry, rz])
  // Faint folds between segments.
  for (const [x, ry, rz] of segments.slice(0, -1)) add(g, new SphereGeometry(1, 28, 6), shade, [x + .4, .95, 0], [.06, ry * .98, rz * .98])
  add(g, sphere, cuticle, [2.2, .85, 0], [.45, .42, .4])               // head
  add(g, new CapsuleGeometry(.09, .2, 6, 12).rotateZ(Math.PI / 2), shade, [2.68, .78, 0]) // snout
  for (const side of [-1, 1]) {
    add(g, sphere, claw, [2.42, 1.02, side * .2], [.045, .045, .045])  // eye spots
    for (const x of [-1.35, -.45, .45, 1.3]) {
      const leg = add(g, new CapsuleGeometry(.17, .38, 6, 14), cuticle, [x, .38, side * .55])
      leg.rotation.x = side * .35
      for (const k of [-1, 1]) {
        const c = add(g, new CylinderGeometry(.008, .035, .2, 6), claw, [x + k * .06, .05, side * .68])
        c.rotation.set(side * .9, 0, k * .5)
      }
    }
  }
  return g
}

function sand() {
  const geometry = mergeVertices(new IcosahedronGeometry(1, 4))
  const p = geometry.getAttribute('position'), v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    const r = 1 + .18 * Math.sin(3.1 * n.x + 1.3) * Math.cos(2.7 * n.y) + .08 * Math.sin(7 * n.z + 4 * n.x) + .04 * Math.sin(17 * n.y)
    v.copy(n).multiplyScalar(r).multiply(new Vector3(1.15, .8, .95))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.computeVertexNormals()
  const g = new Group()
  add(g, geometry, std('#d8c4a0', .62, .05))
  return g
}

function hair() {
  const g = new Group()
  // An upright shaft whose overlapping cuticle scales show as a sawtooth radius.
  const profile: Vector2[] = []
  for (let i = 0; i <= 160; i++) {
    const x = i / 160 * 7
    const scale = (x * 2.2) % 1
    profile.push(new Vector2(.5 * (1 + .035 * scale), x))
  }
  const shaft = new LatheGeometry(profile, 48)
  add(g, shaft, std('#4a3021', .45, .05))
  g.userData.measure = 1
  return g
}

function redcell() {
  // Evans–Fung biconcave profile, thickness relative to a unit radius.
  const pts: Vector2[] = []
  const height = (r: number) => .5 * Math.sqrt(Math.max(0, 1 - r * r)) * (.207 + 2.003 * r * r - 1.123 * r ** 4)
  for (let i = 0; i <= 40; i++) { const r = i / 40; pts.push(new Vector2(r, -height(r))) }
  for (let i = 40; i >= 0; i--) { const r = i / 40; pts.push(new Vector2(r, height(r))) }
  const g = new Group()
  const cell = add(g, new LatheGeometry(pts, 96), std('#b0242a', .48, 0, '#3a0508', .4))
  cell.rotation.set(1.05, 0, .2)
  cell.position.y = 1
  g.userData.measure = 2
  return g
}

function bacterium() {
  const g = new Group()
  add(g, new CapsuleGeometry(.5, 2, 12, 32).rotateZ(Math.PI / 2), std('#7fae6a', .5, 0, '#1d3518', .3), [0, .5, 0])
  const flagellum = std('#a9c49a', .6)
  for (const [k, phase] of [0, 2.1, 4.2].entries()) {
    const pts: [number, number, number][] = []
    for (let i = 0; i <= 30; i++) {
      const t = i / 30
      pts.push([-1.4 - t * 3.2, .5 + Math.sin(t * 12 + phase) * .28 + (k - 1) * .3, Math.cos(t * 12 + phase) * .28])
    }
    add(g, tube(pts, .03, 80), flagellum)
  }
  g.userData.measure = 3 // body length, without the flagella
  return g
}

function virus() {
  const g = new Group()
  add(g, new IcosahedronGeometry(1, 5), std('#7d8fa6', .55, 0, '#1b2433', .3))
  const stalk = new CylinderGeometry(.03, .05, .28, 8).translate(0, .14, 0)
  const head = new SphereGeometry(.09, 12, 8)
  const spike = std('#d1553a', .5, 0, '#4a1408', .35)
  const count = 70, golden = Math.PI * (3 - Math.sqrt(5)), up = new Vector3(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), a = i * golden
    const n = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
    const s = add(g, stalk, spike, [n.x * .98, n.y * .98, n.z * .98])
    s.quaternion.setFromUnitVectors(up, n)
    add(g, head, spike, [n.x * 1.3, n.y * 1.3, n.z * 1.3])
  }
  g.position.y = 1.4
  const wrap = new Group()
  wrap.add(g)
  return wrap
}

function dna() {
  const g = new Group()
  const turns = 3, pitch = 3.4, radius = 1
  const strand = (phase: number) => {
    const pts: [number, number, number][] = []
    for (let i = 0; i <= turns * 40; i++) {
      const x = i / 40 * pitch, a = i / 40 * Math.PI * 2 + phase
      pts.push([Math.cos(a) * radius, x, Math.sin(a) * radius])
    }
    return pts
  }
  // Upright, so the double helix shows its profile from any side. The second
  // strand is offset by less than half a turn: major and minor grooves.
  add(g, tube(strand(0), .11, 400), std('#9fc3e8', .4))
  add(g, tube(strand(Math.PI * .75), .11, 400), std('#e8d7a8', .4))
  const colors = ['#e2574c', '#4caf6e', '#f2c14e', '#5b8de0']
  const rung = new CylinderGeometry(.06, .06, 1, 8)
  for (let i = 0; i < turns * 10; i++) {
    const x = i * pitch / 10 + .17, a = x / pitch * Math.PI * 2
    const p1 = new Vector3(Math.cos(a) * radius, x, Math.sin(a) * radius)
    const p2 = new Vector3(Math.cos(a + Math.PI * .75) * radius, x, Math.sin(a + Math.PI * .75) * radius)
    const mid = p1.clone().add(p2).multiplyScalar(.5)
    for (const [j, end] of [p1, p2].entries()) {
      const half = end.clone().add(mid).multiplyScalar(.5)
      const m = add(g, rung, std(colors[(i + j * 2) % 4]!, .5), [half.x, half.y, half.z], [1, end.distanceTo(mid), 1])
      m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), end.clone().sub(mid).normalize())
    }
  }
  g.userData.measure = 2 * radius
  return g
}

const ElectronPoints = shaderMaterial({ uOpacity: 1, uDpr: 1, uCore: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uDpr,uCore;
  varying float vLight;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    vLight=mix(.2+.8*exp(-.48*length(position)),1.,uCore);
    gl_PointSize=mix(clamp(uDpr*(1.15+.55/max(.2,-p.z)),1.,5.),9.*uDpr,uCore);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity,uCore;
  varying float vLight;
  void main(){
    #include <logdepthbuf_fragment>
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    float glow=exp(-r*3.8)*(1.-smoothstep(.75,1.,r));
    vec3 color=mix(vec3(.24,.50,1.1),vec3(1.45,.78,.32),uCore);
    gl_FragColor=vec4(color,glow*vLight*uOpacity*mix(.19,.84,uCore));
    ${outputColor}
  }
`)

function electronPoints(positions: Float32Array, core = false) {
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3))
  const material = new ElectronPoints({ transparent: true, blending: AdditiveBlending, depthWrite: false })
  material.uniforms.uCore!.value = Number(core)
  const points = new Points(geometry, material)
  points.frustumCulled = false
  points.raycast = () => {} // The DOM label selects the atom without raycasting the sampled cloud.
  return points
}

function atom() {
  const g = new Group()
  const rand = random(7163)
  const positions = new Float32Array(60_000 * 3)
  for (let i = 0; i < positions.length; i += 3) {
    // r/a0 follows Gamma(3, 1/2): 4r² exp(-2r), integrating over solid angle.
    const radius = -.5 * Math.log((1 - rand()) * (1 - rand()) * (1 - rand()))
    const y = 2 * rand() - 1, theta = 2 * Math.PI * rand()
    const equator = radius * Math.sqrt(1 - y * y)
    positions[i] = equator * Math.cos(theta)
    positions[i + 1] = radius * y
    positions[i + 2] = equator * Math.sin(theta)
  }
  const marker = electronPoints(new Float32Array(3), true)
  marker.name = 'Noyau d’hydrogène · repère'
  g.add(electronPoints(positions), marker)
  g.userData.measure = 2
  return g
}

function helium() {
  const group = new Group()
  add(group, new SphereGeometry(1, 48, 32), cloud('#9b87f5', '#eee6ff', 1.95))
  group.add(electronPoints(new Float32Array(3), true))
  return group
}

const Wave = shaderMaterial({ uOpacity: 1, uTime: 0, uTint: new Color() }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uTime;
  varying float vX;
  void main(){
    vec3 p=position;
    vX=p.x;
    p.y+=.22*sin(6.28318530718*p.x-2.4*uTime);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity;
  uniform vec3 uTint;
  varying float vX;
  void main(){
    #include <logdepthbuf_fragment>
    float fade=1.-smoothstep(1.1,1.5,abs(vX));
    gl_FragColor=vec4(uTint,uOpacity*fade);
    ${outputColor}
  }
`)

function wavelength(color: string) {
  const group = new Group()
  const material = new Wave({ transparent: true, depthWrite: false })
  material.uniforms.uTint!.value = new Color(color).multiplyScalar(1.5)
  add(group, new CylinderGeometry(.014, .014, 3, 8, 120, true).rotateZ(Math.PI / 2), material)
  group.userData.measure = 1
  return group
}

function uranium() {
  const group = new Group(), rand = random(238)
  const sites: Vector3[] = []
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) {
    if ((x + y + z) % 2 === 0) sites.push(new Vector3(x, y, z))
  }
  sites.sort((a, b) => a.lengthSq() - b.lengthSq())
  const protons = new Set<number>()
  while (protons.size < 92) protons.add(Math.floor(rand() * 238))
  const mesh = new InstancedMesh(new SphereGeometry(.74, 14, 10), std('#ffffff', .52, 0, '#351b23', .32), 238)
  const matrix = new Matrix4(), red = new Color('#e76259'), blue = new Color('#91abd8')
  for (let i = 0; i < mesh.count; i++) {
    const p = sites[i]!
    matrix.makeTranslation(p.x + .18 * (rand() - .5), p.y + .18 * (rand() - .5), p.z + .18 * (rand() - .5))
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, protons.has(i) ? red : blue)
  }
  group.add(mesh)
  return group
}

function nucleus() {
  const g = new Group()
  const proton = std('#e0574d', .45, 0, '#5a120d', .35), neutron = std('#8fa6c8', .45, 0, '#1c2638', .3)
  const sphere = new SphereGeometry(.5, 24, 16)
  // Twelve nucleons in a compact, slightly irregular cluster.
  const spots: [number, number, number][] = [
    [0, 0, 0], [.85, .2, .1], [-.8, .25, -.2], [.1, .85, .3], [.2, -.8, .25], [-.2, .1, .88],
    [.3, .15, -.86], [.62, .66, -.45], [-.6, -.6, .5], [-.55, .7, .45], [.6, -.55, -.55], [-.45, -.5, -.68],
  ]
  for (const [i, [x, y, z]] of spots.entries()) add(g, sphere, i % 2 ? neutron : proton, [x, y + 1.35, z])
  return g
}

function proton() {
  const g = new Group()
  add(g, new SphereGeometry(1, 48, 32), cloud('#ff9a5c', '#fff1d8', 1.1, 1), [0, 1, 0])
  const colors = ['#ff4d4d', '#45d47a', '#4d7dff']
  const quarks: Vector3[] = [new Vector3(.38, 1.2, .1), new Vector3(-.32, 1.15, .25), new Vector3(0, .62, -.2)]
  for (const [i, q] of quarks.entries()) {
    add(g, new SphereGeometry(.12, 20, 14), std(colors[i]!, .3, 0, colors[i]!, 1.4), [q.x, q.y, q.z])
    const next = quarks[(i + 1) % 3]!
    const pts: [number, number, number][] = []
    for (let k = 0; k <= 24; k++) {
      const t = k / 24, p = q.clone().lerp(next, t)
      pts.push([p.x + Math.sin(t * 25) * .04, p.y + Math.cos(t * 25) * .04, p.z + Math.sin(t * 25 + 1) * .04])
    }
    add(g, tube(pts, .018, 120), std('#ffe3a8', .4, 0, '#ffb347', 1.2))
  }
  return g
}

function quark() {
  const g = new Group()
  add(g, new SphereGeometry(1, 40, 28), cloud('#ff3b5c', '#ffe3ea', 2.2, .6))
  add(g, new SphereGeometry(.28, 24, 16), std('#ff5a72', .3, 0, '#ff2a4a', 2.2))
  return g
}

export const microFactories: Record<Exclude<MicroKind, 'planck'>, () => Group> = {
  ant, coin, sand, hair, redcell, bacterium, virus, dna, atom, nucleus, proton, quark, tardigrade,
  helium, xray: () => wavelength('#75d8ff'), gamma: () => wavelength('#e99fff'), uranium,
  electron, neutrino, unification, string: stringLoop,
}
/** Subjects measured by their length or diameter (X) rather than their height. */
export const microHorizontal = new Set<MicroKind>(['ant', 'coin', 'redcell', 'bacterium', 'tardigrade'])
