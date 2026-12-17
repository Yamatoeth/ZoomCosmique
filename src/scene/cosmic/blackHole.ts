import { shaderMaterial } from '@react-three/drei'
import { DoubleSide, Mesh, PlaneGeometry, RingGeometry, SphereGeometry } from 'three'
import { noise, outputColor, worldVertex } from '../terrainShaders'

/**
 * Sagittarius A* as an illustration in the spirit of the EHT image: a black horizon, a hot
 * accretion disk brighter on the side moving towards us, and a thin photon ring.
 * Built in units of the horizon diameter. Every material fades with `uFade`; the disk turns with `uTime`.
 */
const Horizon = shaderMaterial({ uFade: 1 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uFade;
  void main() {
    #include <logdepthbuf_fragment>
    gl_FragColor = vec4(0., 0., 0., uFade);
  }
`)

const Disk = shaderMaterial({ uFade: 1, uTime: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vDisk;
  varying vec3 vTangent, vSight;
  void main() {
    vDisk = position.xy;
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vSight = -view.xyz;
    vTangent = mat3(modelViewMatrix) * vec3(-position.y, position.x, 0.);
    gl_Position = projectionMatrix * view;
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec2 vDisk;
  varying vec3 vTangent, vSight;
  uniform float uFade, uTime;
  ${noise}
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vDisk);
    float a = atan(vDisk.y, vDisk.x) - uTime * .19 / pow(r, 1.5);
    float turbulence = fbm(vec2(cos(a), sin(a)) * 7. + vec2(r * 21.));
    float filaments = .5 + .5 * cos(93. * r + 5. * sin(a * 3.) + 11. * turbulence);
    float heat = exp(-3.0 * (r - .60));
    float toward = dot(normalize(vTangent), normalize(vSight));
    float doppler = pow(1. - .44 * toward, -2.6);
    float edge = smoothstep(.60, .72, r) * (1. - smoothstep(1.03, 1.45, r));
    vec3 color = mix(vec3(.40,.042,.025), vec3(1.,.70,.38), clamp(heat*.94 + .30*toward,0.,1.));
    gl_FragColor = vec4(color * (.53+heat) * doppler * (1.+.7*filaments),
      edge * uFade * (.20 + .48*filaments + .4*turbulence));
    ${outputColor}
  }
`)

const PhotonRing = shaderMaterial({ uFade: 1 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vRing;
  void main() {
    vRing = position.xy;
    vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
    float scale = length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * (center + vec4(position.xy * scale, 0., 0.));
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uFade;
  varying vec2 vRing;
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vRing);
    float a = atan(vRing.y, vRing.x);
    float bright = .52 + .48 * cos(a + .45);
    float photon = exp(-pow((r - .535) / .010, 2.));
    float glow = exp(-pow((r - .555) / .052, 2.));
    float arc = exp(-pow((r - .618) / .011, 2.)) * pow(max(0., sin(a + .35)), 2.);
    float coverage = photon + .34 * glow + .42 * arc;
    if (coverage < .007) discard;
    gl_FragColor = vec4(mix(vec3(1.40,.24,.060), vec3(2.5,1.66,.86), bright) * (.67 + .64*photon),
      min(1., coverage) * uFade);
    ${outputColor}
  }
`)

/** Outer edge of the disk, in units of the horizon diameter: used to frame a visit. */
export const BLACK_HOLE_EXTENT = 2.9

export function createBlackHole() {
  const horizon = new Mesh(new SphereGeometry(.5, 64, 40), new Horizon({ transparent: true }))
  horizon.renderOrder = 3
  const disk = new Mesh(new RingGeometry(.60, 1.45, 160), new Disk({ side: DoubleSide, transparent: true, depthWrite: false }))
  disk.rotation.set(-1.10, -.28, -.30)
  disk.renderOrder = 4
  const ring = new Mesh(new PlaneGeometry(1.55, 1.55), new PhotonRing({ transparent: true, depthWrite: false }))
  ring.renderOrder = 5
  return [horizon, disk, ring]
}
