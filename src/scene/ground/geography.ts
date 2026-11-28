import { shaderMaterial } from '@react-three/drei'
import {
  BufferGeometry, CircleGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
} from 'three'
import { noise, outputColor } from '../terrainShaders'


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
      const ridge = Math.pow(.5+.5*Math.cos(5*angle + 1.65*t + .45*Math.sin(8*angle)),2)
      const rock = mountainNoise(x*9+4,z*9+2)
      const middle = 4*t*(1-t)
      const height = (1-t)**1.5 + middle*(.16*ridge+.15*(rock-.46))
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
    const strata = mountainNoise(x*17+h*5,z*17+h*9)
    const snowline = .63 - .46*normals.getY(i) + .14*normals.getX(i) + .36*(strata-.5)
    const cover = Math.max(0,Math.min(1,(h-snowline)*15))
    tint.copy(rock).lerp(scree,strata).lerp(snow,cover)
    colors.push(tint.r,tint.g,tint.b)
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  group.add(new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.95})))
  return group
}

// Cross-island sections; the Battery lies at the negative end of the long axis.
const banks: [number,number,number][] = [
  [-.5,-.004,.004],[-.467,-.028,.033],[-.403,-.053,.050],[-.34,-.063,.065],
  [-.28,-.068,.082],[-.211,-.072,.087],[-.15,-.072,.078],[-.04,-.072,.072],
  [.08,-.073,.067],[.19,-.073,.060],[.246,-.072,.062],[.30,-.065,.041],
  [.345,-.053,.024],[.39,-.049,.007],[.44,-.046,.002],[.475,-.043,.016],[.5,-.029,-.016],
]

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
    float grain=fbm(swirl*14.+3.);
    float bands=.5+.5*cos(4.*angle+21.*r+5.*fbm(swirl*3.));
    float inner=1.-smoothstep(.15,.65,r);
    float density=clamp(inner*.79+bands*.68+grain*.58-.30,0.,1.);
    float eye=smoothstep(.042,.115,r+.022*(grain-.5));
    float edge=1.-smoothstep(.61,1.,r+.14*(.48-grain));
    float alpha=density*edge*eye*uOpacity;
    if(alpha<.003)discard;
    vec3 cloud=mix(vec3(.26,.40,.49),vec3(.94,.97,.94),smoothstep(.3,.97,density*.78+grain*.48));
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
  const disk = new Mesh(new CircleGeometry(.5,128),surface)
  disk.rotation.x=-Math.PI/2
  group.add(disk)
  return group
}
