import { shaderMaterial } from '@react-three/drei'
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
} from 'three'
import { noise, outputColor } from '../terrainShaders'
import { surfaceDetail } from '../surfaceDetail'


function hash(x: number, z: number) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function valueNoise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z)
  let u = x - ix, v = z - iz
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const a = hash(ix, iz) * (1-u) + hash(ix+1, iz) * u
  const b = hash(ix, iz+1) * (1-u) + hash(ix+1, iz+1) * u
  return a * (1-v) + b * v
}

function mountainNoise(x: number, z: number) {
  let value = 0, weight = .5
  for (let octave=0; octave<5; octave++) {
    value += weight * valueNoise(x,z)
    const nextX = 1.67*x + 1.18*z + 12.3
    z = -1.18*x + 1.67*z - 5.1
    x = nextX
    weight *= .5
  }
  return value
}

export function everest() {
  const group = new Group()
  const rings = 74, sectors = 144
  const positions = [0.045,1,-.04], indices: number[] = []
  for (let row=1; row<=rings; row++) {
    const t = row/rings
    for (let col=0; col<sectors; col++) {
      const angle = 2*Math.PI*col/sectors
      const footprint = 1 + .105*Math.sin(3*angle+.6) + .055*Math.cos(7*angle)
      const x = .045*(1-t) + Math.cos(angle)*t*.86*footprint
      const z = -.04*(1-t) + Math.sin(angle)*t*.68*footprint
      const ridge = Math.pow(.5+.5*Math.cos(5*angle + 1.65*t + .45*Math.sin(8*angle)),3)
      const rock = mountainNoise(x*11+4,z*11+2)
      const spur = .22 * Math.exp(-((x+.38)**2/.095+(z-.065)**2/.037))
        + .19 * Math.exp(-((x-.26)**2/.035+(z+.31)**2/.055))
      const corrie = .18 * Math.exp(-((x-.29)**2/.11+(z-.22)**2/.022))
      const middle = 4*t*(1-t)
      const height = (1-t)**1.56 + middle*(.23*ridge+.25*(rock-.46)+spur-corrie)
      positions.push(x,Math.max(0,height),z)
      const a = 1+(row-1)*sectors+col, b = 1+(row-1)*sectors+(col+1)%sectors
      if (row===1) indices.push(0,b,a)
      else indices.push(a-sectors,b,a,b-sectors,b,a-sectors)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normals = geometry.getAttribute('normal')
  const rock = new Color('#545660'), scree = new Color('#a09484'), snow = new Color('#ecf5ff')
  const tint = new Color(), colors: number[] = []
  for (let i=0; i<normals.count; i++) {
    const x = positions[i*3]!, h = positions[i*3+1]!, z = positions[i*3+2]!
    const strata = mountainNoise(x*20+h*9,z*19+h*20)
    const bedding = .5 + .5*Math.sin(108*h + 21*x - 16*z + 8*strata)
    const snowline = .68 - .53*normals.getY(i) + .12*normals.getX(i) + .40*(strata-.5)
    const cover = Math.max(0,Math.min(1,(h-snowline)*15))
    tint.copy(rock).lerp(scree,.20+.48*strata+.17*bedding).lerp(snow,cover)
    colors.push(tint.r,tint.g,tint.b)
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  group.add(new Mesh(geometry, surfaceDetail(new MeshStandardMaterial({vertexColors:true,roughness:.91}), '#65768a', 130, .34, .0028, [1, 2.6, 1])))
  return group
}

const mapVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vPos;
  void main(){
    vPos=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
  }
`
const Cyclone = shaderMaterial({uTime:0,uOpacity:1},mapVertex,/* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uTime,uOpacity;
  varying vec3 vPos;
  ${noise}
  void main(){
    #include <logdepthbuf_fragment>
    vec2 p=vPos.xy*2.;
    float r=length(p), angle=atan(p.y,p.x)-uTime*.056;
    vec2 swirl=r*vec2(cos(angle+4.9*r),sin(angle+4.9*r));
    float grain=fbm(swirl*17.+3.);
    float sheet=fbm(swirl*42.+vec2(11.,-8.));
    float bands=pow(.5+.5*cos(3.*angle+18.*r+5.*fbm(swirl*5.)),1.6);
    float inner=1.-smoothstep(.15,.60,r);
    float eyewall=exp(-pow((r-.124+.03*(grain-.5))/.041,2.));
    float density=clamp(inner*.55+bands*.64+grain*.64+eyewall*.56-.37,0.,1.);
    float eye=smoothstep(.050,.10,r+.024*(grain-.5));
    float edge=1.-smoothstep(.56,1.,r+.18*(.52-grain));
    float alpha=density*edge*eye*uOpacity;
    if(alpha<.003)discard;
    float light=smoothstep(.25,1.10,density*.72+grain*.34+sheet*.36);
    vec3 cloud=mix(vec3(.24,.38,.50),vec3(.93,.97,1.),light);
    gl_FragColor=vec4(cloud,alpha);
    ${outputColor}
  }
`)

export function hurricane() {
  const group = new Group()
  const surface = new Cyclone()
  surface.transparent=true
  surface.depthWrite=false
  surface.side=DoubleSide
  const rings = 34, sectors = 120
  const positions = [0,0,0], triangles: number[] = []
  for (let ring = 1; ring <= rings; ring++) for (let sector = 0; sector < sectors; sector++) {
    const r = ring / rings, a = sector * Math.PI * 2 / sectors
    const rise = .033 * Math.exp(-(((r - .16) / .16) ** 2)) + .016 * Math.sin(Math.PI * r)
    positions.push(.5*r*Math.cos(a), .5*r*Math.sin(a), rise)
    const i = 1 + (ring - 1) * sectors + sector, j = 1 + (ring - 1) * sectors + (sector + 1) % sectors
    if (ring === 1) triangles.push(0, i, j)
    else triangles.push(i-sectors, i, j, j, j-sectors, i-sectors)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(triangles)
  const disk = new Mesh(geometry,surface)
  disk.rotation.x=-Math.PI/2
  group.add(disk)
  return group
}
