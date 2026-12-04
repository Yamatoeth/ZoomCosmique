import { BufferGeometry, CylinderGeometry, DoubleSide, TorusGeometry, Float32BufferAttribute } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { HIKER_YAW } from '../../data/hikerPose'
import { Sculpt } from './sculpt'

export function phone() {
  const s = new Sculpt()
  s.mesh('#283538', new RoundedBoxGeometry(.51, 1, .070, 4, .034)).material.roughness = .36
  s.mesh('#708383', new RoundedBoxGeometry(.487, .978, .017, 4, .008), [0, 0, .037]).material.roughness = .30
  const display = s.mesh('#163d46', new RoundedBoxGeometry(.454, .924, .010, 4, .005), [0, 0, .049])
  display.material.roughness = .24
  display.material.emissive.set('#2b9d9a')
  display.material.emissiveIntensity = .46
  const wallpaper = s.box('#354d77', [0, .255, .055], [.423, .335, .002])
  wallpaper.material.emissive.set('#586eb1')
  wallpaper.material.emissiveIntensity = .24
  s.box('#a2ddd4', [-.074, .16, .058], [.21, .024, .002])
  s.box('#65b4b0', [-.103, .104, .058], [.152, .014, .002])
  s.box('#18242f', [0, .439, .059], [.125, .025, .004])
  s.box('#b5d3cb', [0, -.433, .059], [.152, .014, .003])
  const icons = ['#8bd5c0', '#e7ad72', '#7d9bd6', '#dd968d']
  for (const [i, tint] of icons.entries()) {
    const x = (i % 2 - .5) * .174, y = -.105 - Math.floor(i / 2) * .145
    const icon = s.mesh(tint, new RoundedBoxGeometry(.088, .081, .008, 3, .004), [x, y, .057])
    icon.material.emissive.set(tint)
    icon.material.emissiveIntensity = .15
  }
  s.box('#53696e', [.258, .178, -.003], [.012, .137, .029])
  s.mesh('#142027', new RoundedBoxGeometry(.158, .171, .035, 4, .015), [-.135, .365, -.042])
  for (const y of [.329, .397]) {
    s.mesh('#657476', new CylinderGeometry(.030, .031, .012, 28), [-.141, y, -.064], [Math.PI / 2, 0, 0])
    s.mesh('#182735', new CylinderGeometry(.024, .024, .009, 28), [-.141, y, -.070], [Math.PI / 2, 0, 0]).material.roughness = .22
    s.ellipsoid('#516e83', [-.145, y + .004, -.075], [.009, .008, .004]).material.roughness = .19
  }
  s.ellipsoid('#ddcbb0', [-.088, .363, -.061], [.010, .010, .003])
  s.group.rotation.y = HIKER_YAW
  s.group.userData.measure = 1
  return s.group
}

function pitch() {
  const s = new Sculpt()
  const width = 68 / 105, edge = width / 2
  const white = '#f4f2db', turf = ['#49844a', '#579358']
  s.box('#76955d', [0, .004, 0], [1.076, .008, width + .080])
  for (let i = 0; i < 12; i++) {
    s.box(turf[i % turf.length]!, [-.5 + (i + .5) / 12, .010, 0], [1 / 12, .004, width])
  }
  const mark = (x: number, z: number, dx: number, dz: number) => s.box(white, [x, .013, z], [dx, .002, dz])
  for (const side of [-1, 1]) {
    mark(0, side * edge, 1, .003)
    mark(side * .5, 0, .003, width)
    for (const [length, breadth] of [[16.5 / 105, 40.32 / 105], [5.5 / 105, 18.32 / 105]] as const) {
      mark(side * (.5 - length), 0, .003, breadth)
      for (const z of [-breadth / 2, breadth / 2]) mark(side * (.5 - length / 2), z, length, .003)
    }
    mark(side * (.5 - 11 / 105), 0, .006, .006)
    const arc = s.mesh(white, new TorusGeometry(9.15 / 105, .00145, 5, 40, 1.85),
      [side * (.5 - 11 / 105), .014, 0], [-Math.PI / 2, 0, side > 0 ? 2.215 : -.925])
    arc.renderOrder = 3
    const goalZ = 7.32 / 210, goalH = .013 + 2.44 / 105
    for (const z of [-goalZ, goalZ]) {
      s.beam(white, [side * .5, .013, z], [side * .5, goalH, z], .002)
      s.beam('#b6c6ab', [side * .5, goalH, z], [side * .527, .013, z], .0018)
    }
    s.beam(white, [side * .5, goalH, -goalZ], [side * .5, goalH, goalZ], .002)
    for (let i = 1; i < 10; i++) {
      const z = (i / 10 * 2 - 1) * goalZ
      s.beam('#cbd5bc', [side * .5, goalH, z], [side * .527, .013, z], .00048, .00048, 5)
    }
    for (const t of [.25, .5, .75, 1]) {
      const x = side * (.5 + .027 * t), y = goalH + (.013 - goalH) * t
      s.beam('#cbd5bc', [x, y, -goalZ], [x, y, goalZ], .00048, .00048, 5)
    }
  }
  mark(0, 0, .003, width)
  mark(0, 0, .006, .006)
  s.mesh(white, new TorusGeometry(9.15 / 105, .00145, 5, 64), [0, .014, 0], [-Math.PI / 2, 0, 0])
  s.group.userData.measure = 1
  return s.group
}

function ovalBand(inner: number, outer: number, low: number, high: number, corrugation = 0) {
  const positions: number[] = [], triangles: number[] = []
  const segments = 104, depth = .76
  for (let i = 0; i <= segments; i++) {
    const theta = i * 2 * Math.PI / segments, x = Math.cos(theta), z = Math.sin(theta) * depth
    const rib = corrugation * Math.cos(theta * 26)
    positions.push(inner * x, low, inner * z, (outer + rib) * x, high, (outer + rib) * z)
    if (i < segments) triangles.push(2 * i, 2 * i + 3, 2 * i + 1, 2 * i, 2 * i + 2, 2 * i + 3)
  }
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

export function stadium() {
  const s = new Sculpt()
  s.mesh('#9b9d85', new CylinderGeometry(.496, .5, .018, 96), [0, .009, 0]).scale.z = .76
  const field = pitch()
  field.scale.setScalar(105 / 270)
  field.position.y = .023
  s.group.add(field)
  for (let i = 0; i < 9; i++) {
    const a = .245 + i * .0215, b = a + .0215, y = .026 + i * .0085
    s.mesh(i % 2 ? '#568891' : '#6e9ea3', ovalBand(a, b, y, y))
    s.mesh('#d2cfbf', ovalBand(b, b, y, y + .0085))
  }
  const facade = s.mesh('#526969', ovalBand(.469, .495, .022, .107, .003))
  facade.material.roughness = .8
  facade.material.side = DoubleSide
  s.mesh('#dfdfce', ovalBand(.335, .498, .121, .147, .002))
  s.mesh('#839b98', ovalBand(.414, .424, .135, .137))
  s.mesh('#a7bdba', ovalBand(.335, .345, .121, .126))
  s.mesh('#64868a', ovalBand(.488, .497, .145, .147))
  for (let i = 0; i < 24; i++) {
    const theta = i * 2 * Math.PI / 24, x = Math.cos(theta), z = Math.sin(theta) * .76
    s.beam('#d3cfbc', [x * .473, .016, z * .473], [x * .484, .148, z * .484], .0048)
    s.beam('#f4eedb', [x * .342, .123, z * .342], [x * .49, .148, z * .49], .0027)
  }
  s.group.userData.measure = 1
  return s.group
}

const riverAt = (x: number) => .087 * Math.sin(x * 8.6 + .35) + .024 * Math.sin(x * 20)

