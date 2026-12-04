import { shaderMaterial } from '@react-three/drei'
import { AdditiveBlending, BackSide, BufferGeometry, Color, Line, LineBasicMaterial, LineLoop, Mesh, SphereGeometry, Vector3 } from 'three'
import { equatorialToScene } from '../../core/galactic'
import type { Ephemerides } from '../../data/interstellar'
import { outputColor, volumeNoise, worldVertex } from '../terrainShaders'
import { PointCloud } from './builders'
import { catalogueResponse, lazyCatalogue } from './catalogues'

export const loadEphemerides = lazyCatalogue(async () => {
  const response = await catalogueResponse('ephemerides.json')
  const data = await response.json() as Ephemerides | null
  const voyager = data?.voyager, sedna = data?.sedna
  if (!voyager || !Number.isFinite(Date.parse(voyager.epoch))
    || !Array.isArray(voyager.positionKm) || voyager.positionKm.length !== 3
    || !Array.isArray(voyager.velocityKmS) || voyager.velocityKmS.length !== 3
    || !sedna || sedna.eccentricity < 0 || sedna.eccentricity >= 1 || sedna.semimajorAU <= 0
    || ![...voyager.positionKm, ...voyager.velocityKmS, sedna.eccentricity, sedna.inclination,
      sedna.node, sedna.perihelion, sedna.semimajorAU, sedna.aphelionAU].every(Number.isFinite)) {
    throw new Error('Invalid ephemerides')
  }
  return { voyager, sedna }
})

/** Saturn flyby, 1980-11-12. Afterwards Voyager 1 coasts on a nearly straight escape path. */
export const VOYAGER_ESCAPE_JD = 2_444_555.5

/** Offset from the Sun in metres at a Julian date, extrapolated linearly from the JPL Horizons state vector. */
export function voyagerOffset(voyager: Ephemerides['voyager'], jd: number, out = new Vector3()) {
  const seconds = ((jd - 2_440_587.5) * 86_400_000 - Date.parse(voyager.epoch)) / 1000
  const [x, y, z] = voyager.positionKm.map((value, i) => value + voyager.velocityKmS[i]! * seconds)
  return out.set(...equatorialToScene(x!, y!, z!)).multiplyScalar(1000)
}

export function voyagerMarker(voyager: Ephemerides['voyager'], jd: number) {
  const offset = voyagerOffset(voyager, jd)
  const cloud = new PointCloud()
  cloud.add(0, 0, 0, '#ffcc84', 11, .96)
  return { offset, points: cloud.build('Voyager 1') }
}

export function sednaOrbit(sedna: Ephemerides['sedna']) {
  const { eccentricity: e, semimajorAU: a, inclination, node, perihelion } = sedna
  const radians = Math.PI / 180
  const equinox = 23.4392911 * radians
  const i = inclination * radians, o = node * radians, w = perihelion * radians
  const point = (anomaly: number) => {
    const x = a * (Math.cos(anomaly) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(anomaly)
    const periX = x * Math.cos(w) - y * Math.sin(w)
    const periY = x * Math.sin(w) + y * Math.cos(w)
    const xEcl = periX * Math.cos(o) - periY * Math.cos(i) * Math.sin(o)
    const yEcl = periX * Math.sin(o) + periY * Math.cos(i) * Math.cos(o)
    const zEcl = periY * Math.sin(i)
    return new Vector3(...equatorialToScene(xEcl, yEcl * Math.cos(equinox) - zEcl * Math.sin(equinox),
      yEcl * Math.sin(equinox) + zEcl * Math.cos(equinox)))
  }
  const geometry = new BufferGeometry().setFromPoints(Array.from({ length: 384 }, (_, index) => point(index / 384 * 2 * Math.PI)))
  const material = new LineBasicMaterial({ color: '#bdc4ff', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
  const orbit = new LineLoop(geometry, material)
  orbit.name = 'Sedna’s barycentric orbit'
  orbit.renderOrder = 17
  return { orbit, aphelion: point(Math.PI), center: point(0).lerp(point(Math.PI), .5) }
}

const Heliosphere = shaderMaterial({ uFade: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal,vScene;
  uniform float uFade;
  ${volumeNoise}
  void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(vLocal);
    float edge=1.-abs(dot(n,normalize(cameraPosition-vScene)));
    float field=volumeFbm(n*6.5+3.);
    vec3 color=mix(vec3(.13,.38,.60),vec3(.14,.64,.65),field);
    gl_FragColor=vec4(color,uFade*(.025+.34*pow(edge,3.2))*(.66+.56*field));
    ${outputColor}
  }
`)

export function heliosphere() {
  const bubble = new Mesh(new SphereGeometry(1, 80, 48), new Heliosphere({
    side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
  }))
  bubble.renderOrder = 15
  return bubble
}

const LocalCloud = shaderMaterial({ uFade: 0, uTint: new Color('#81adc5') }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vLocal,vEye;
  void main(){
    vLocal=position;
    vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal,vEye;
  uniform vec3 uTint;
  uniform float uFade;
  ${volumeNoise}
  void main(){
    #include <logdepthbuf_fragment>
    vec3 dir=normalize(vLocal-vEye);
    float end=length(vLocal-vEye);
    float start=max(0.,-2.*dot(vEye,dir)-end);
    float step=(end-start)/9.;
    float density=0.;
    for(int j=0;j<9;j++){
      vec3 p=vEye+dir*(start+(float(j)+.5)*step);
      float profile=1.-smoothstep(.20,.97,length(p*vec3(1.06,1.28,1.0)));
      float textureDensity=smoothstep(.22,.83,volumeFbm(p*4.4+7.));
      density+=profile*textureDensity*step;
    }
    gl_FragColor=vec4(uTint,uFade*.27*density);
    ${outputColor}
  }
`)

export function localCloud() {
  const cloud = new Mesh(new SphereGeometry(1, 52, 32), new LocalCloud({
    side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
  }))
  cloud.renderOrder = 16
  return cloud
}
