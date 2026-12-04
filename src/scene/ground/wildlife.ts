import {
  BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { surfaceDetail } from '../surfaceDetail'
import { Sculpt } from './sculpt'

type Point = [number, number, number]
const tau = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

// A closed radial surface sampled along its spine. End rows collapse to tips.
function radial(rows: number, sides: number, point: (t: number, angle: number) => Point) {
  const positions: number[] = [], indices: number[] = []
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col < sides; col++) {
      positions.push(...point(row / rows, tau * col / sides))
      if (row === rows) continue
      const a = row * sides + col, b = row * sides + (col + 1) % sides
      indices.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

function tint(g: BufferGeometry, paint: (x: number, y: number, z: number, c: Color) => void) {
  const pos = g.getAttribute('position'), rgb = new Float32Array(pos.count * 3)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    paint(pos.getX(i), pos.getY(i), pos.getZ(i), c)
    c.toArray(rgb, i * 3)
  }
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  return g
}

function painted(group: Group, geometries: BufferGeometry[], material = new MeshStandardMaterial({ roughness: .87 })) {
  const geometry = mergeGeometries(geometries)
  material.vertexColors = true
  group.add(new Mesh(geometry, material))
  for (const part of geometries) part.dispose()
}

export function giraffe(): Group {
  const s = new Sculpt()
  const gold = '#c98c41', buff = '#edd6a2', hoof = '#44382b', mane = '#653e26'
  const fur = new Color('#eac381'), patch = new Color('#98562d')
  // Cells in model space keep the reticulated markings continuous around the flank.
  function markings(x: number, y: number, z: number, color: Color) {
    x = x * 20 + .18 * Math.sin(y * 30)
    y *= 20; z *= 20
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
    let first = 9, second = 9
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const a = ix + dx, b = iy + dy, c = iz + dz, key = a * 13 + b * 53 + c * 193
      const distance = (a + .2 + .6*noise(key) - x)**2
        + (b + .2 + .6*noise(key+7) - y)**2 + (c + .2 + .6*noise(key+31) - z)**2
      if (distance < first) { second = first; first = distance }
      else if (distance < second) second = distance
    }
    color.copy(fur).lerp(patch, clamp((second - first - .045) * 12))
  }
  const body = new SphereGeometry(1,80,48)
  body.scale(.179,.102,.078).rotateZ(.13).translate(-.062,.473,0)
  body.deleteAttribute('uv')
  const neck = radial(66,40,(t,a) => {
    const taper = mix(.057,.031,t)
    return [mix(.048,.205,t)+Math.cos(a)*taper, mix(.506,.912,t), Math.sin(a)*taper*.87]
  })
  painted(s.group,[tint(body,markings),tint(neck,markings)],
    surfaceDetail(new MeshStandardMaterial({ roughness: .78 }), '#b97b45', 190, .19, .0011, [1, .53, 1]))
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = mix(.003, .176, t), y = mix(.54, .91, t)
    s.ellipsoid(mane, [x, y, 0], [.014 - .007 * t, .026, .009 - .004 * t], [0, 0, -.43])
  }
  for (const front of [-1,1]) for (const side of [-1,1]) {
    const hip = front > 0 ? .052 : -.174
    const z = side*.044
    const knee: Point = [hip+(front > 0 ? .006 : -.016)+side*.011,.242,z]
    const ankle: Point = [hip+(front > 0 ? -.012 : -.045)+side*.023,.036,z]
    s.ellipsoid(gold,[hip,.412,z],[.043,.09,.035])
    s.beam(gold,knee,[hip,.434,z],.015,.031,16)
    s.ellipsoid(gold,knee,[.02,.023,.018])
    s.beam(buff,ankle,knee,.011,.014,16)
    s.ellipsoid(hoof,[ankle[0]+.006,.018,z],[.021,.018,.016])
  }
  s.ellipsoid(gold,[.226,.913,0],[.059,.034,.035],[0,0,-.15])
  s.ellipsoid(buff,[.276,.901,0],[.035,.026,.029],[0,0,-.16])
  for (const side of [-1,1]) {
    s.ellipsoid(mane,[.288,.909,.025*side],[.008,.004,.004])
    s.ellipsoid('#ac7044',[.246,.926,.030*side],[.010,.009,.006])
    s.ellipsoid('#302822',[.247,.926,.035*side],[.007,.006,.003])
    s.ellipsoid('#eadabc',[.249,.928,.037*side],[.0016,.0016,.0011])
    s.ellipsoid(gold,[.178,.929,.036*side],[.033,.011,.018],[0,side*.35,-.32])
    s.beam(gold,[.203,.938,.015*side],[.197,.981,.022*side],.009,.006,12)
    s.ellipsoid(mane,[.197,.988,.022*side],[.010,.012,.010])
  }
  s.beam(gold,[-.213,.473,0],[-.265,.33,.014],.007,.004,10)
  s.ellipsoid(mane,[-.268,.304,.014],[.008,.031,.009],[0,0,-.15])
  return s.group
}

// Cross-sections are specified tail to nose by normalized station, with linear
// interpolation; closely spaced endpoint stations give the rostrum its broad tip.
function profile(t: number, stations: readonly Point[]): [number,number] {
  for (let i = 1; i < stations.length; i++) {
    const a=stations[i-1]!, b=stations[i]!
    if (t <= b[0]) {
      const u=(t-a[0])/(b[0]-a[0])
      return [mix(a[1],b[1],u),mix(a[2],b[2],u)]
    }
  }
  return [0,0]
}

type AnatomySection = [x: number, y: number, z: number, height: number, width: number]

function animalVolume(sections: AnatomySection[]) {
  const spine = new CatmullRomCurve3(sections.map(([x,y,z]) => new Vector3(x,y,z)))
  const radii: Point[] = sections.map(([, , , height, width], i) => [i / (sections.length - 1), height, width])
  const zAxis = new Vector3(0,0,1), normal = new Vector3(), side = new Vector3()
  return radial(sections.length * 6, 20, (t, a) => {
    const center = spine.getPoint(t), tangent = spine.getTangent(t)
    normal.crossVectors(zAxis, tangent).normalize()
    side.crossVectors(normal, tangent)
    const [height,width] = profile(t, radii)
    const texture = 1 + .012 * Math.sin(t*109+a*11) * Math.cos(a*7-t*84)
    return center.addScaledVector(normal, height*Math.cos(a)*texture).addScaledVector(side, width*Math.sin(a)*texture).toArray()
  })
}

function dinosaurSkin(group: Group, parts: AnatomySection[][], back: string, belly: string, bellyHeight: number) {
  const dark = new Color(back), pale = new Color(belly)
  painted(group, parts.map(part => tint(animalVolume(part), (x,y,z,c) => {
    const bands = Math.sin(x * 70 + 2.4 * Math.cos(y * 24) + 1.6 * Math.abs(z) * 7)
    const shade = 1 - .30 * Math.max(0, bands) ** 2 * clamp((y - bellyHeight) * 9)
    c.copy(dark).lerp(pale, .68 * clamp((bellyHeight - y) * 10)).multiplyScalar(shade)
  })), surfaceDetail(new MeshStandardMaterial({ roughness: .65 }), belly, 170, .24, .0013))
}

export function trex() {
  const s = new Sculpt()
  const parts: AnatomySection[][] = [[
    [-.535,.163,-.038,0,0],[-.43,.193,-.023,.014,.014],[-.32,.228,.006,.029,.025],
    [-.20,.278,.011,.055,.048],[-.083,.298,0,.098,.075],[.026,.283,0,.105,.074],
    [.117,.277,0,.076,.054],[.176,.304,0,.057,.042],[.234,.355,0,.057,.043],
    [.282,.369,0,.068,.065],[.329,.360,0,.063,.061],[.400,.339,0,.045,.052],
    [.459,.323,0,.032,.039],[.465,.318,0,0,0],
  ], [
    [.222,.311,0,0,0],[.263,.308,0,.028,.045],[.318,.299,0,.019,.052],
    [.408,.289,0,.015,.039],[.455,.292,0,.010,.025],[.46,.295,0,0,0],
  ]]
  for (const k of [-1,1]) {
    const stride = k*.040
    parts.push([
      [-.057,.312,k*.040,0,0],[-.027,.260,k*.066,.063,.045],
      [.014+stride*.42,.182,k*.084,.045,.035],[-.059+stride,.101,k*.093,.022,.023],
      [-.052+stride,.034,k*.096,.015,.017],[-.017+stride,.014,k*.096,.012,.024],
      [.019+stride,.009,k*.096,0,0],
    ], [
      [.111,.262,k*.040,0,0],[.136,.233,k*.057,.016,.015],[.150,.207,k*.062,.011,.010],
      [.181,.209,k*.068,.009,.011],[.191,.218,k*.068,0,0],
    ])
    for (const toe of [-1,0,1]) {
      s.ellipsoid('#70553e',[.007+stride,.012,k*.096+toe*.016],[.030,.012,.009],[0,toe*.20,0])
      s.ellipsoid('#34302b',[.032+stride,.009,k*.096+toe*.020],[.010,.007,.006])
    }
    for (let j=0;j<7;j++) {
      const x=.331+j*.017, z=k*(.053-j*.0024)
      s.beam('#ecdfb7',[x,.316-j*.003,z],[x-.003,.299-j*.002,z],.0028,.0005,6)
    }
    s.ellipsoid('#92602d',[.319,.381,k*.055],[.014,.008,.012],[0,0,-.22])
    s.ellipsoid('#e7b958',[.325,.374,k*.061],[.0065,.005,.0055])
    s.ellipsoid('#231f17',[.327,.374,k*.065],[.0032,.0034,.002])
    s.ellipsoid('#473723',[.442,.337,k*.031],[.006,.003,.0035])
  }
  dinosaurSkin(s.group,parts,'#80543b','#c4a36e',.28)
  return s.group
}

export function diplodocus() {
  const s = new Sculpt()
  const parts: AnatomySection[][] = [[
    [-.55,.061,-.048,0,0],[-.478,.082,-.032,.004,.005],[-.391,.110,.020,.009,.009],
    [-.295,.149,.044,.015,.014],[-.211,.184,.022,.031,.022],[-.127,.205,0,.060,.044],
    [-.040,.204,0,.071,.058],[.045,.202,0,.062,.049],[.113,.203,0,.042,.035],
    [.169,.228,0,.030,.027],[.232,.267,-.002,.021,.020],[.301,.302,-.008,.014,.015],
    [.359,.324,-.010,.011,.011],[.397,.335,-.010,.015,.015],[.419,.333,-.009,.012,.013],
    [.444,.325,-.008,.007,.009],[.450,.325,-.008,0,0],
  ]]
  for (const k of [-1,1]) {
    for (const hind of [false,true]) {
      const x = hind ? -.105 : .078, stride = k*(hind ? .023 : -.018)
      const z = k*(hind ? .045 : .038), r = hind ? .028 : .020
      parts.push([
        [x,.231,z*.6,0,0],[x,.181,z,r,r],[x+.012+stride,.122,z*1.12,r*.68,r*.66],
        [x-.007+stride,.042,z*1.14,r*.45,r*.47],[x+stride,.014,z*1.14,r*.47,r*.61],
        [x+.017+stride,.010,z*1.14,0,0],
      ])
      s.ellipsoid('#6c6750',[x+.005+stride,.013,z*1.14],[.018,.013,r*.60])
      for (const toe of [-1,0,1]) s.ellipsoid('#454337',[x+.020+stride,.009,z*1.14+toe*.006],[.005,.005,.004])
    }
    s.ellipsoid('#303229',[.407,.338,-.009+k*.013],[.0037,.0034,.0025])
    s.ellipsoid('#b09153',[.406,.338,-.009+k*.0148],[.0017,.0018,.001])
  }
  dinosaurSkin(s.group,parts,'#737e52','#c1aa75',.22)
  return s.group
}

export function whale(): Group {
  const s = new Sculpt()
  const stations: Point[] = [
    [0,0,0],[.024,.014,.011],[.1,.024,.017],[.2,.045,.034],
    [.34,.068,.056],[.48,.085,.074],[.59,.091,.086],[.70,.085,.087],
    [.82,.067,.078],[.91,.044,.061],[.97,.025,.04],[1,0,0],
  ]
  const body = radial(96,64,(t,a) => {
    const [height,width]=profile(t,stations)
    const y=.097 + .037 * (1-t)**3 + .01*t
    return [t-.5,y+height*Math.cos(a),-width*Math.sin(a)]
  })
  const back=new Color('#496b7d'), silver=new Color('#9eafb0')
  const pieces = [tint(body,(x,y,z,c) => {
    c.copy(back).lerp(silver,clamp((.116-y)*19))
    c.multiplyScalar(.94+.055*Math.sin(x*91+Math.cos(z*190))*Math.sin(y*111)+.075*Math.cos(x*187+z*89))
    if (x>.02 && y<.08) c.multiplyScalar(.94+.06*Math.cos(Math.atan2(z,.101-y)*46))
  })]
  for (const side of [-1,1]) {
    // Left and right lobes meet at the caudal peduncle and sweep aft towards the tips.
    pieces.push(tint(radial(32,16,(t,a) => {
      const chord=.047*Math.sin(Math.PI*t)**.6
      return [-.414-.077*t+chord*Math.cos(a),.129+.023*t-.012*Math.sin(Math.PI*t)-side*chord*.21*Math.sin(a),side*(.002+t*.132)]
    }),(_x,y,_z,c)=>c.copy(back).multiplyScalar(.88+y)))
    pieces.push(tint(radial(32,16,(t,a) => {
      const chord=.033*Math.sin(Math.PI*t)**.67
      return [.15-.103*t+chord*Math.cos(a),.078-.055*t-side*chord*.26*Math.sin(a),side*(.055+.125*t)]
    }),(_x,y,_z,c)=>c.copy(back).lerp(silver,clamp((.075-y)*8))))
    s.ellipsoid('#1c292d',[.263,.122,side*.080],[.007,.005,.004])
  }
  pieces.push(tint(radial(22,16,(t,a) => {
    const width=.033*(1-t)
    return [-.189-.047*t+width*Math.cos(a),.151+.065*t,width*.24*Math.sin(a)]
  }),(_x,_y,_z,c)=>c.copy(back)))
  painted(s.group,pieces, surfaceDetail(new MeshStandardMaterial({ roughness: .46 }), '#648495', 112, .31, .0008, [1, 1.7, 1.7]))
  return s.group
}

export function sequoia(): Group {
  const s = new Sculpt()
  const bark = new Color('#924a30'), green = new Color('#204a39'), tip = new Color('#649065')
  const trunk = radial(40,64,(t,a) => {
    const flare=.035*(1-t)**.67+.022*Math.exp(-t*20)
    const flutes=1+.12*Math.sin(7*a+.3*Math.sin(t*9))+.055*Math.cos(15*a-t)
    return [Math.cos(a)*flare*flutes+.004*Math.sin(t*6),t,Math.sin(a)*flare*flutes]
  })
  const stem=tint(trunk,(x,y,z,c)=>{
    const az=Math.atan2(z,x)
    c.copy(bark).multiplyScalar(.83+.12*Math.sin(19*az+y*2)+.22*Math.cos(7*az+y*1.5))
  })
  // Separate the bark from the leafy geometry so both ring and sphere meshes
  // can be combined with matching normals, positions and colour attributes.
  painted(s.group,[stem], surfaceDetail(new MeshStandardMaterial({ roughness: .88 }), '#44271b', 280, .60, .0018, [1, .07, 1]))
  const sprays: BufferGeometry[]=[]
  for (let i=0;i<54;i++) {
    const t=i/53, angle=i*2.39996+.3*noise(i+42)
    const y=.30+.66*t
    const crown=(.080+.084*Math.sin(Math.PI*t)**.66)*(1-.84*t**3)
    const reach=crown*(.72+.28*noise(i+14)), dx=Math.cos(angle), dz=Math.sin(angle)
    const end: Point=[dx*reach,y+.027+.019*noise(i),dz*reach]
    s.beam('#754733',[0,y-.028,0],end,.010*(1-.7*t),.002,10)
    const tuft = new SphereGeometry(1,22,14)
    const p=tuft.getAttribute('position')
    for (let j=0;j<p.count;j++) {
      const x=p.getX(j), h=p.getY(j), z=p.getZ(j), az=Math.atan2(z,x)
      const ragged=1+.105*Math.sin(7*az+i*.7+h*4)+.065*Math.cos(11*az-h*5)
      const outward=(.64+x*.55*ragged)*reach
      const across=z*ragged*(.021+.031*(1-t))
      p.setXYZ(j,dx*outward-dz*across,y+.030*h*(1-.30*t)+.032*x + .004*Math.cos(17*az+h*8),
        dz*outward+dx*across)
    }
    tuft.computeVertexNormals()
    tint(tuft,(x,h,z,c)=>c.copy(green).lerp(tip,clamp(.22+(h-y)*5+.20*Math.hypot(x,z)/reach+.14*noise(i))))
    sprays.push(tuft)
  }
  painted(s.group,sprays, surfaceDetail(new MeshStandardMaterial({ roughness: .87 }), '#152f23', 280, .59, .0011))
  return s.group
}
