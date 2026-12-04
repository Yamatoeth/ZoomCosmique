import { BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Mesh, MeshStandardMaterial, Shape, SphereGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Sculpt } from './sculpt'

type Point = [number, number, number]
type Outline = [number, number][]

// All details are static. Bake their transforms once so a lattice or a row
// of windows costs a draw call per finish instead of one per member.
function assemble(s: Sculpt) {
  const batches = new Map<MeshStandardMaterial, BufferGeometry[]>()
  const originals = new Set<BufferGeometry>()
  for (const part of s.group.children) {
    if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) continue
    part.updateMatrix()
    const source: BufferGeometry = part.geometry
    const geometry = source.index ? source.toNonIndexed() : source.clone()
    geometry.deleteAttribute('uv')
    geometry.applyMatrix4(part.matrix)
    const batch = batches.get(part.material) ?? []
    batch.push(geometry)
    batches.set(part.material, batch)
    originals.add(source)
  }
  s.group.clear()
  for (const [material, batch] of batches) {
    const geometry = mergeGeometries(batch)
    if (!geometry) throw new Error('Cannot merge incompatible geometries')
    s.group.add(new Mesh(geometry, material))
    batch.forEach(part => part.dispose())
  }
  originals.forEach(part => part.dispose())
  return s.group
}

function plate(outline: Outline, thickness: number) {
  const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)))
  const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  return geometry.rotateX(-Math.PI / 2)
}

// Elliptical cross sections give the fuselage its swept tail and offset upper deck.
function fuselage() {
  const sections = [
    [-.50, .129, .001, .001, .001], [-.47, .119, .010, .014, .010], [-.40, .105, .028, .028, .024],
    [-.28, .102, .042, .040, .040], [-.16, .102, .046, .045, .045], [.09, .102, .046, .045, .045],
    [.13, .102, .046, .048, .045], [.18, .102, .046, .059, .045], [.25, .102, .046, .070, .045],
    [.34, .102, .045, .072, .045], [.388, .102, .044, .068, .044], [.422, .102, .040, .056, .041],
    [.454, .101, .033, .039, .034], [.480, .101, .022, .024, .023], [.496, .102, .010, .011, .011],
    [.50, .102, 0, 0, 0],
  ] as const
  const positions: number[] = [], indices: number[] = [], colors: number[] = []
  const ivory = new Color('#f5f1e7'), teal = new Color('#1e6670'), belly = new Color('#b5c3c4'), tint = new Color()
  const sides = 96
  for (let i = 0; i < sections.length; i++) {
    const [x, y, width, upper, lower] = sections[i]!
    for (let j = 0; j < sides; j++) {
      const angle = j * Math.PI * 2 / sides
      const vertical = Math.cos(angle)
      const height = vertical < 0 ? lower : upper
      positions.push(x, y + height * vertical, width * Math.sin(angle))
      const stripe = -.25 + .22 * Math.sin((x + .12) * 5.8)
      const ink = Math.max(0, 1 - Math.abs(vertical - stripe) * 13)
      tint.copy(vertical < -.47 ? belly : ivory).lerp(teal, ink)
      colors.push(tint.r, tint.g, tint.b)
      if (i > 0) {
        const a = (i-1)*sides+j, b = (i-1)*sides+(j+1)%sides
        indices.push(a, b, a+sides, b, b+sides, a+sides)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function plane() {
  const s = new Sculpt()
  const hull = '#f2f3ef', wing = '#c2cacf', glass = '#263944', tyre = '#252e33'
  const body = s.mesh('#ffffff', fuselage())
  body.material.vertexColors = true
  body.material.roughness = .36
  // A swept vertical stabilizer and two horizontal tailplanes.
  s.mesh('#2b6770', plate([[-.473,0],[-.244,0],[-.404,.145],[-.447,.155],[-.468,.143]], .008), [0,.123,.004], [-Math.PI/2,0,0])
  const windowLens = new SphereGeometry(1, 10, 6)
  for (const side of [-1, 1]) {
    const wingShape = plate([[.138,.027*side],[.079,.091*side],[-.145,.446*side],[-.190,.450*side],
      [-.191,.420*side],[-.134,.177*side],[-.151,.093*side],[-.185,.035*side]], .012)
    const vertices = wingShape.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      const span = Math.abs(vertices.getZ(i)) / .45
      vertices.setY(i, vertices.getY(i) * (1 - .78 * span) + .053 * span ** 1.55)
    }
    wingShape.computeVertexNormals()
    s.mesh(wing, wingShape, [0,.075,0])
    for (const [x, z, y, length] of [[-.168,.373,.122,.115],[-.146,.274,.111,.085],[-.116,.188,.099,.063]] as const) {
      s.box('#7e9298', [x, y, side*z], [.0035, .0015, length], [side*.12, -.16*side, 0])
    }
    s.mesh(hull, plate([[-.19,0],[-.145,0],[-.173,.031],[-.193,.035]], .003),
      [0,.128,side*.446], [-Math.PI/2,0,0])
    s.mesh(wing, plate([[-.31,.012*side],[-.448,.175*side],[-.482,.180*side],[-.446,.018*side]], .008), [0,.118,0])
    for (const [x,z] of [[.048,.135],[-.046,.259]] as const) {
      s.beam(wing, [x,.108,side*z],[x+.017,.057,side*z],.007,.012)
      const nacelle = new LatheGeometry([[.008,-.045],[.014,-.036],[.019,-.029],[.021,.020],[.020,.033],
        [.017,.038],[.014,.034],[.014,.024]].map(([r,h])=>new Vector2(r,h)), 28)
      s.mesh(hull, nacelle, [x+.022,.047,z*side], [0,0,-Math.PI/2]).material.roughness = .38
      s.beam(tyre, [x+.046,.047,z*side],[x+.049,.047,z*side],.014,.014,28)
      s.beam(wing, [x+.049,.047,z*side],[x+.055,.047,z*side],.004,.002,12)
    }
    for (const [x, y, z, angle] of [[.404,.151,.026,.13],[.425,.146,.026,-.25],[.443,.137,.024,-.54]]) {
      s.ellipsoid(glass, [x!,y!,side*z!],[.011,.005,.003], [side*.25,0,angle!])
    }
    for (let i=0;i<32;i++) {
      const x = -.264+i*.0204
      const z = x < -.16 ? .041 + (x+.264)*.04 : .045
      if ([2,11,20,29].includes(i)) {
        s.box('#a6babb', [x, .107, side * z], [.008, .016, .003])
        s.mesh(glass, windowLens, [x, .113, side * (z + .002)]).scale.set(.002, .003, .001)
        continue
      }
      s.mesh(glass, windowLens, [x,.113,side*z]).scale.set(.004,.004,.0025)
    }
    for (let i=0;i<10;i++) {
      const x = .176+i*.021
      const y = .147 + .006 * Math.sin(Math.PI * i / 12)
      const z = i === 0 ? .031 : .033
      s.mesh(glass,windowLens,[x,y,side*z]).scale.set(.004,.0038,.0025)
    }
    s.beam(wing, [-.052,.085,side*.041],[-.052,.018,side*.054],.006)
    for (const x of [-.067,-.041]) s.ellipsoid(tyre,[x,.014,side*.055],[.014,.014,.010])
    s.ellipsoid(tyre,[.328,.011,side*.007],[.011,.011,.005])
    const nav = s.ellipsoid(side < 0 ? '#d6393d' : '#379f77', [-.167,.126,side*.443], [.006,.003,.004])
    nav.material.emissive.copy(nav.material.color)
    nav.material.emissiveIntensity = .48
  }
  s.beam(wing,[.328,.08,0],[.328,.012,0],.005)
  return assemble(s)
}

export function station() {
  const s = new Sculpt()
  const alloy = '#9babb4', truss = '#b89b6d', module = '#e7e4dc', cell = '#37445d'
  const spineY = .077
  s.beam(truss,[-.50,spineY,0],[.50,spineY,0],.010,.010,8)
  for (const z of [-.012,.012]) {
    s.beam(alloy,[-.48,spineY+.014,z],[.48,spineY+.014,z],.0025)
    for (let i=0;i<20;i++) {
      const x = -.48 + i*.048
      s.beam(truss,[x,spineY+.014,z],[x+.024,spineY-.005,z],.0023)
      s.beam(truss,[x+.024,spineY-.005,z],[x+.048,spineY+.014,z],.0023)
    }
  }
  // Four paired solar wings flank the pressurized laboratory complex.
  for (const x of [-.417,-.253,.253,.417]) {
    for (const sign of [-1,1]) {
      s.beam(truss,[x,spineY,sign*.015],[x,spineY,sign*.26],.0035)
      for (const d of [-1,1]) {
        const px = x + d*.031
        s.box(truss,[px,spineY,sign*.157],[.059,.004,.209])
        for (let i=0;i<9;i++) {
          const row = sign*(.068+i*.0225)
          const panel = s.box(i%3===0 ? '#5d6380' : cell,[px,spineY+.0028,row],[.055,.002,.0206])
          panel.material.roughness = .32
          for (const lane of [-1, 0, 1]) s.box('#a28a69', [px+lane*.014,spineY+.004,row], [.0008,.0006,.0206])
        }
      }
    }
  }
  const laboratory = (from: Point, to: Point, radius: number) => {
    s.beam(module, from, to, radius, radius, 24)
    for (const fraction of [.055,.945]) {
      const ring = (t: number): Point => from.map((v,i)=>v+(to[i]!-v)*t) as Point
      s.beam(alloy,ring(fraction-.02),ring(fraction+.02),radius*1.06,radius*1.06,24)
    }
  }
  laboratory([0,spineY,-.175],[0,spineY,.183],.023)
  laboratory([-.106,spineY,.056],[.092,spineY,.056],.021)
  laboratory([.045,spineY,-.126],[.045,spineY,-.016],.014)
  s.ellipsoid(alloy,[0,spineY,-.179],[.022,.021,.014])
  const cupola = s.ellipsoid('#354c60',[.019,spineY+.021,.092],[.014,.011,.014])
  cupola.material.roughness = .27
  for (const side of [-1, 1]) {
    s.beam(alloy,[0,spineY+.015,side*.144],[.030,spineY+.042,side*.162],.0018)
    s.ellipsoid('#e3d6bc',[.030,spineY+.042,side*.162],[.011,.003,.009],[0,side*.3,.4])
  }
  for (const side of [-1,1]) {
    for (let i=0;i<5;i++) {
      s.box('#d7d9d5',[side*(.069+i*.013),.066,-.076],[.011,.006,.106], [-.11,0,0])
    }
  }
  // The articulated arm gives the central assembly an asymmetric silhouette.
  s.beam(alloy,[.056,spineY,.050],[.071,.142,.055],.0038)
  s.beam(alloy,[.071,.142,.055],[.131,.154,.098],.0038)
  return assemble(s)
}

export function eiffel() {
  const s = new Sculpt()
  const bronze = '#765039', brace = '#97694a', trim = '#a67853', deck = '#755841'
  const first = 57 / 330, second = 116 / 330, top = 276 / 330
  // Metres expressed as a fraction of the full height, including the antenna.
  const hips = [
    [0,.151,.033], [.029,.139,.030], [.062,.126,.027], [.098,.112,.025],
    [.134,.099,.022], [first,.086,.021], [.227,.069,.017], [.285,.054,.014], [second,.041,.012],
  ] as const
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const rails = hips.map(([y, center, half]) => ([
      [sx*(center-half),y,sz*(center-half)], [sx*(center+half),y,sz*(center-half)],
      [sx*(center+half),y,sz*(center+half)], [sx*(center-half),y,sz*(center+half)],
    ] satisfies Point[]))
    for (let i=0;i<rails.length-1;i++) {
      const lower = rails[i]!, upper = rails[i+1]!, gauge = .0036 - i*.00025
      for (let j=0;j<4;j++) {
        const next = (j+1)%4
        s.beam(bronze, lower[j]!, upper[j]!, gauge, gauge*.92, 6)
        s.beam(bronze, lower[j]!, lower[next]!, gauge*.56, gauge*.56, 6)
        s.beam(brace, lower[j]!, upper[next]!, gauge*.43, gauge*.43, 6)
        s.beam(brace, lower[next]!, upper[j]!, gauge*.43, gauge*.43, 6)
      }
    }
  }
  // The exterior curved braces connect the feet to the first platform.
  for (const sign of [-1,1]) for (const rotated of [false,true]) {
    const arch = (i: number, inner: boolean): Point => {
      const theta = Math.PI*i/20
      const y = .038 + (.128 - (inner ? .012 : 0))*Math.sin(theta)
      const x = Math.cos(theta)*.143, z = sign*(.171-.39*y)
      return rotated ? [z,y,x] : [x,y,z]
    }
    for (let i=0;i<20;i++) {
      s.beam(bronze, arch(i,false), arch(i+1,false), .0024, .0024, 6)
      s.beam(brace, arch(i,true), arch(i+1,true), .0017, .0017, 6)
      s.beam(trim, arch(i,i%2===0), arch(i+1,i%2!==0), .00105, .00105, 6)
    }
  }
  const mast = [
    [second,.053],[.395,.046],[.443,.038],[.492,.032],[.543,.027],[.596,.023],
    [.65,.019],[.705,.016],[.76,.013],[.81,.012],[top,.012],
  ] as const
  for (let i=0;i<mast.length-1;i++) {
    const [y,r] = mast[i]!, [upper,t] = mast[i+1]!
    for (const sign of [-1,1]) {
      s.beam(bronze,[r*sign,y,r],[t*sign,upper,t],.0025,.0022,6)
      s.beam(bronze,[r*sign,y,-r],[t*sign,upper,-t],.0025,.0022,6)
      for (const rotated of [false,true]) {
        const p = (x: number, height: number, z: number): Point => rotated ? [z,height,x] : [x,height,z]
        s.beam(bronze,p(-r,y,r*sign),p(r,y,r*sign),.00135,.00135,6)
        s.beam(brace,p(-r,y,r*sign),p(t,upper,t*sign),.00135,.00112,6)
        s.beam(brace,p(r,y,r*sign),p(-t,upper,t*sign),.00135,.00112,6)
      }
    }
  }
  for (const [y,r,h] of [[first,.111,.009],[second,.057,.010],[top,.016,.008]] as const) {
    s.box(deck,[0,y-h*.5,0],[2*r,h,2*r])
    s.box(trim,[0,y+h*.15,0],[2*r+.003,h*.27,2*r+.003])
    for (const k of [-1,1]) {
      s.box(brace,[k*r,y+.005,0],[.0017,.007,2*r])
      s.box(brace,[0,y+.005,k*r],[2*r,.007,.0017])
      const bays = y === first ? 12 : y === second ? 8 : 4
      for (let i = 0; i < bays; i++) {
        const x = r * (2 * (i + .5) / bays - 1)
        s.box('#463a32', [x,y-h*.33,k*r], [r/bays,.004,.002])
        s.box('#463a32', [k*r,y-h*.33,x], [.002,.004,r/bays])
      }
    }
  }
  s.beam(bronze,[0,top,0],[0,.907,0],.011,.0075,12)
  s.beam(trim,[0,.907,0],[0,.953,0],.0052,.0042,10)
  s.beam(bronze,[0,.953,0],[0,1,0],.0032,.0008,10)
  return assemble(s)
}

// Each setback removes length from a different wing of the Y-shaped floor plate.
function towerSection(core: number, wings: number[]): Outline {
  const outline: Outline = []
  for (let i=0;i<72;i++) {
    const a = i*Math.PI/36
    let radius = core
    for (let j=0;j<3;j++) {
      const facing = Math.max(0, Math.cos(a-j*2*Math.PI/3))
      radius += wings[j]! * Math.pow(facing,12)
    }
    outline.push([Math.cos(a)*radius,Math.sin(a)*radius])
  }
  return outline
}

export function burj() {
  const s = new Sculpt()
  const wings = [.054,.051,.048]
  for (let level=0;level<16;level++) {
    const y = level*.048, core = .034 - level*.0017
    const outline = towerSection(core,wings)
    s.mesh(level%3===0 ? '#7696a1' : '#86a7ae',plate(outline,.0478),[0,y,0])
    for (let band=1;band<=3;band++) {
      const lip: Outline = outline.map(([x,z])=>[x*1.014,z*1.014])
      s.mesh('#b7c7c6',plate(lip,.0016),[0,y+.0156*band,0])
    }
    wings[level%3] = Math.max(.001,wings[level%3]!-.010)
  }
  s.beam('#acbcbe',[0,.764,0],[0,.85,0],.010,.006,24)
  s.beam('#ccd2cf',[0,.85,0],[0,.934,0],.005,.0026,20)
  s.beam('#d6dbd9',[0,.934,0],[0,1,0],.0023,.00045,16)
  return assemble(s)
}
