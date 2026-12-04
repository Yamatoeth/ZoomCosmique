import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry,
  Group, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Points, Shape, SphereGeometry, TubeGeometry,
  Vector2, Vector3, type Material,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { MicroKind } from '../../data/objects'
import { outputColor, worldVertex } from '../terrainShaders'
import { random } from '../cosmic/builders'
import { surfaceDetail } from '../surfaceDetail'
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
  const shell = surfaceDetail(std('#563326', .34, .05), '#a0613c', 35, .35, .008)
  const joints = std('#875035', .44)
  const eye = std('#18121a', .25)
  const sphere = new SphereGeometry(1, 28, 18)
  add(g, sphere, shell, [1.55, .62, 0], [.42, .36, .36])       // head
  add(g, sphere, shell, [.85, .58, 0], [.42, .22, .22])        // thorax
  add(g, sphere, shell, [.42, .55, 0], [.1, .12, .12])         // petiole
  add(g, sphere, shell, [-.35, .68, 0], [.72, .46, .48])       // gaster
  for (const side of [-1, 1]) {
    for (const [i, x] of [1.08, .86, .64].entries()) {
      const reach = (i - 1) * .55
      const shoulder: [number, number, number] = [x, .5, side * .12]
      const knee: [number, number, number] = [x + reach * .4, .72, side * .52]
      const ankle: [number, number, number] = [x + reach, .10, side * .86]
      add(g, tube([shoulder, [x + reach * .18, .64, side * .30], knee], .047, 18), shell)
      add(g, tube([knee, [x + reach * .75, .41, side * .66], ankle], .031, 18), shell)
      add(g, tube([ankle, [ankle[0] + .10, .025, side * .91], [ankle[0] + .17, .01, side * .95]], .016, 12), joints)
      add(g, sphere, joints, knee, [.046, .044, .044])
    }
    add(g, tube([[1.8, .8, side * .12], [2.03, 1.13, side * .26], [2.15, .95, side * .37], [2.45, 1.0, side * .45]], .022), joints)
    add(g, sphere, eye, [1.71, .72, side * .303], [.099, .079, .062])
    add(g, tube([[1.84, .54, side * .19], [2.03, .47, side * .18], [2.09, .46, side * .06]], .056, 20), shell)
  }
  return g
}

function coin() {
  const g = new Group()
  const brass = surfaceDetail(std('#cba451', .34, .48), '#96703c', 83, .31, .003)
  const silver = surfaceDetail(std('#b9c3c6', .32, .42), '#75828c', 63, .22, .002)
  const emboss = std('#e0e2d9', .28, .36)
  const ring = new LatheGeometry([[.71, 0], [.96, 0], [1, .034], [1, .169], [.971, .218],
    [.938, .232], [.919, .211], [.738, .211], [.722, .226], [.705, .204]].map(([r, y]) => new Vector2(r, y)), 120)
  add(g, ring, brass)
  add(g, new CylinderGeometry(.725, .725, .197, 96), silver, [0, .107, 0])
  const relief = (outline: [number, number][]) => new ExtrudeGeometry(
    new Shape(outline.map(([x, y]) => new Vector2(x, y))), { depth: .012, bevelEnabled: false },
  ).rotateX(-Math.PI / 2)
  add(g, relief([[-.30, .20], [-.10, .40], [.035, .40], [.035, -.35], [.18, -.35], [.18, -.46],
    [-.29, -.46], [-.29, -.35], [-.14, -.35], [-.14, .22], [-.27, .11]]), emboss, [-.10, .204, 0])
  const star = relief(Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 + Math.PI / 2, radius = i % 2 ? .026 : .065
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }))
  const goldRelief = std('#e2c073', .38, .39)
  const reed = new InstancedMesh(new BoxGeometry(.012, .111, .018), goldRelief, 72)
  const matrix = new Matrix4()
  let index = 0
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    add(g, star, goldRelief, [.825 * Math.sin(angle), .211, -.825 * Math.cos(angle)])
    for (let j = 0; j < 6; j++) {
      const a = angle + (j - 2.5) * .042
      matrix.makeRotationY(-a).setPosition(.991 * Math.cos(a), .10, .991 * Math.sin(a))
      reed.setMatrixAt(index++, matrix)
    }
  }
  g.add(reed)
  g.userData.measure = 2
  return g
}

function tardigrade() {
  // A plump, segmented barrel with four pairs of stubby clawed legs and a snout.
  const g = new Group()
  const cuticle = surfaceDetail(std('#cab78c', .51, 0, '#3b2a18', .18), '#90674c', 32, .34, .010)
  const shade = std('#a38262', .59)
  const claw = std('#5a4632', .45)
  const sphere = new SphereGeometry(1, 32, 22)
  const body = new SphereGeometry(1, 88, 52)
  const position = body.getAttribute('position')
  const foldColor = new Float32Array(position.count * 3)
  const pigment = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const fold = Math.pow(.5 + .5 * Math.cos(x * 16.3 + .8 * z + .6 * y), 10)
    const barrel = (1 + .21 * x ** 2) * (1 - .075 * fold)
    position.setXYZ(i, x * 2.22, .96 - .10 * x + .76 * y * barrel, .65 * z * barrel)
    pigment.setRGB(1 - .14 * fold, .93 - .19 * fold, .85 - .18 * fold).toArray(foldColor, i * 3)
  }
  body.setAttribute('color', new BufferAttribute(foldColor, 3))
  body.computeVertexNormals()
  const foldedCuticle = surfaceDetail(std('#dec9a3', .49, 0, '#38271a', .21), '#947254', 15, .38, .014)
  foldedCuticle.vertexColors = true
  add(g, body, foldedCuticle)
  add(g, sphere, cuticle, [2.12, .85, 0], [.55, .41, .42])
  add(g, new CapsuleGeometry(.11, .13, 8, 24).rotateZ(Math.PI / 2), shade, [2.59, .77, 0])
  add(g, sphere, claw, [2.762, .77, 0], [.021, .049, .062])
  for (const side of [-1, 1]) {
    add(g, sphere, claw, [2.42, 1.02, side * .2], [.045, .045, .045])  // eye spots
    for (const x of [-1.62, -.66, .35, 1.27]) {
      const footX = x + (x < -1.5 ? -.12 : .12)
      add(g, sphere, cuticle, [x, .56, side * .48], [.26, .32, .24])
      add(g, sphere, cuticle, [footX, .26, side * .64], [.185, .23, .169]).rotation.x = -side * .46
      for (const k of [-1, 0, 1]) {
        const toe = footX + k * .081
        add(g, tube([[toe, .16, side * .72], [toe + .018, .075, side * .80], [toe + .064, .052, side * .84]], .026, 14), claw)
      }
    }
  }
  return g
}

function sand() {
  const geometry = mergeVertices(new IcosahedronGeometry(1, 14))
  const p = geometry.getAttribute('position'), n = new Vector3()
  const faces = [
    new Vector3(1,.74,.36), new Vector3(-.72,.88,.37), new Vector3(-.34,.53,-1),
    new Vector3(.31,-1,-.60), new Vector3(.61,-.37,.91), new Vector3(-.9,-.3,.65),
  ].map(face => face.normalize())
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize()
    let r = 1.05 + .13 * Math.sin(3.1 * n.x + 1.3) * Math.cos(2.7 * n.y) + .06 * Math.sin(7 * n.z + 4 * n.x)
    for (const [j, face] of faces.entries()) {
      const incidence = face.dot(n)
      r = Math.min(r, (.73 + j * .035) / Math.max(incidence, .1))
    }
    r += .016 * Math.sin(21 * n.y + n.z * 7) * Math.cos(25 * n.x)
    p.setXYZ(i, n.x * r * 1.15, n.y * r * .8, n.z * r * .95)
  }
  geometry.computeVertexNormals()
  const g = new Group()
  add(g, geometry, surfaceDetail(std('#dfc7a5', .48, .07), '#7d5039', 26, .62, .014, [1, .52, 1]))
  return g
}

function hair() {
  const g = new Group()
  const profile = [new Vector2(0, 0), new Vector2(.48, 0)]
  // Overlapping cuticle scales with a raised free edge on each band.
  for (let i = 0; i < 17; i++) {
    const y = i * .41
    profile.push(new Vector2(.481, y + .003), new Vector2(.488, y + .27),
      new Vector2(.51, y + .379), new Vector2(.501, y + .403))
  }
  profile.push(new Vector2(.48, 7), new Vector2(0, 7))
  const shaft = new LatheGeometry(profile, 64)
  const p = shaft.getAttribute('position')
  const colors = new Float32Array(p.count * 3)
  const tone = new Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const radius = Math.hypot(x, z), angle = Math.atan2(z, x)
    const undulation = .070 * Math.sin(3 * angle + y * .44) + .032 * Math.cos(6 * angle - y * .83)
    const bend = .24 * Math.sin(y * .39)
    p.setXYZ(i, x + bend, y + undulation * (radius / .51) * Math.min(y, 7 - y, 1), z * .86)
    tone.setScalar(.52 + .42 * Math.min(radius / .51, 1) + .06 * Math.cos(5 * angle + y)).toArray(colors, i * 3)
  }
  shaft.setAttribute('color', new BufferAttribute(colors, 3))
  shaft.computeVertexNormals()
  const keratin = surfaceDetail(std('#805136', .43), '#bd844c', 34, .42, .010, [1, .17, 1])
  keratin.vertexColors = true
  add(g, shaft, keratin)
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
  const geometry = new LatheGeometry(pts, 112)
  const pos = geometry.getAttribute('position')
  const pigment = new Float32Array(pos.count * 3)
  const deep = new Color('#861830'), rim = new Color('#df5446'), tint = new Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const r = Math.hypot(x, z), angle = Math.atan2(z, x)
    const edge = 1 + .016 * Math.sin(angle * 3) + .012 * Math.cos(angle * 7)
    pos.setXYZ(i, x * edge, y * (1 + .16 * r * Math.cos(angle * 3)), z * edge)
    tint.copy(deep).lerp(rim, Math.min(1, r ** 1.4 * 1.1)).toArray(pigment, i * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(pigment, 3))
  geometry.computeVertexNormals()
  const membrane = surfaceDetail(std('#ffffff', .36, 0, '#3a0508', .28), '#de685b', 42, .12, .005)
  membrane.vertexColors = true
  const cell = add(g, geometry, membrane)
  cell.rotation.set(1.05, 0, .2)
  cell.position.y = 1
  g.userData.measure = 2
  return g
}

function bacterium() {
  const g = new Group()
  const membrane = surfaceDetail(std('#668f60', .44, 0, '#233522', .22), '#bdbe76', 24, .67, .017)
  add(g, new CapsuleGeometry(.5, 2, 15, 48).rotateZ(Math.PI / 2), membrane, [0, .5, 0])
  const flagellum = std('#bfc797', .53)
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
  const envelope = new IcosahedronGeometry(1, 16)
  const position = envelope.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const swell = 1 + .023 * Math.sin(x * 13 + z * 9) * Math.cos(y * 12 - z * 6)
    position.setXYZ(i, x * swell, y * swell, z * swell)
  }
  add(g, envelope, surfaceDetail(std('#627b95', .46, 0, '#192338', .3), '#abc2bd', 34, .61, .016))
  const stalk = new CylinderGeometry(.03, .05, .28, 8).translate(0, .14, 0)
  const head = new LatheGeometry([[0,.16],[.041,.17],[.055,.25],[.102,.31],[.091,.355],[.053,.376],[0,.365]]
    .map(([r, y]) => new Vector2(r, y)), 14)
  const count = 70, golden = Math.PI * (3 - Math.sqrt(5)), up = new Vector3(0, 1, 0)
  const stems = new InstancedMesh(stalk, std('#97516a', .43), count)
  const crowns = new InstancedMesh(head, std('#ee9570', .39, 0, '#512435', .24), count)
  const transform = new Group(), color = new Color()
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), a = i * golden
    const n = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
    transform.position.copy(n).multiplyScalar(.98)
    transform.quaternion.setFromUnitVectors(up, n)
    transform.scale.set(.91 + .14 * Math.sin(i * 3.43), .91 + .13 * Math.cos(i * 4.12), .96)
    transform.updateMatrix()
    stems.setMatrixAt(i, transform.matrix)
    crowns.setMatrixAt(i, transform.matrix)
    crowns.setColorAt(i, color.setScalar(.81 + .19 * Math.cos(i * 15.21) ** 2))
  }
  g.add(stems, crowns)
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
  const groove = Math.PI * .75
  for (const [phase, color] of [[0, '#a3d8e6'], [groove, '#dfcba2']] as const) {
    const material = std(color, .32, .03, color, .10)
    add(g, tube(strand(phase), .106, 192), material)
    const joints = new InstancedMesh(new SphereGeometry(.142, 12, 8), material, turns * 10)
    const matrix = new Matrix4()
    for (let i = 0; i < joints.count; i++) {
      const y = i * pitch / 10 + .17, a = y / pitch * Math.PI * 2 + phase
      joints.setMatrixAt(i, matrix.makeTranslation(Math.cos(a) * radius, y, Math.sin(a) * radius))
    }
    g.add(joints)
  }
  const colors = ['#e57c72', '#70c1a8', '#e3b764', '#809de0'].map(hex => new Color(hex))
  const rungs = new InstancedMesh(new CapsuleGeometry(.087, .82, 4, 10), std('#ffffff', .47), turns * 20)
  const separator = new InstancedMesh(new SphereGeometry(.104, 12, 8), std('#f0e2c6', .43), turns * 10)
  const transform = new Group(), up = new Vector3(0, 1, 0)
  for (let i = 0; i < turns * 10; i++) {
    const x = i * pitch / 10 + .17, a = x / pitch * Math.PI * 2
    const p1 = new Vector3(Math.cos(a) * radius, x, Math.sin(a) * radius)
    const p2 = new Vector3(Math.cos(a + groove) * radius, x, Math.sin(a + groove) * radius)
    const mid = p1.clone().add(p2).multiplyScalar(.5)
    separator.setMatrixAt(i, transform.matrix.makeTranslation(mid.x, mid.y, mid.z))
    for (const [j, end] of [p1, p2].entries()) {
      transform.position.copy(end).lerp(mid, .5)
      transform.scale.y = end.distanceTo(mid)
      transform.quaternion.setFromUnitVectors(up, end.clone().sub(mid).normalize())
      transform.updateMatrix()
      rungs.setMatrixAt(i * 2 + j, transform.matrix)
      rungs.setColorAt(i * 2 + j, colors[(i + j * 2) % 4]!)
    }
  }
  g.add(rungs, separator)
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
  marker.name = 'Hydrogen nucleus marker'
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
