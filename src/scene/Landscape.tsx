import { useRef, type RefObject } from 'react'
import { extend, useFrame, type MaterialNode } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import { BackSide, Mesh } from 'three'
import { EARTH_RADIUS, groundToEarth, skyToSpace, toMicro } from '../core/focus'
import { clamp, MIN_L } from '../core/scaleMath'
import { useReducedMotion } from '../core/useReducedMotion'
import { DEEP_MICRO_FROM } from '../core/worlds'
import { useScaleStore } from '../state/useScaleStore'
import { groundFragment, noise, outputColor, worldVertex } from './terrainShaders'
import { quantumFoam } from './micro/deep'
import { Earth } from './space/earth'

const GroundSurface = shaderMaterial({ uUnit: 1, uOpacity: 1, uSpace: 0, uRadius: 1 }, worldVertex, groundFragment)
const SkySurface = shaderMaterial({ uSpace: 0, uMicro: 0, uTime: 0, uDepth: 0, uFoamTime: 0 }, worldVertex, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vLocal;
  uniform float uSpace, uMicro, uTime, uDepth, uFoamTime;
  ${noise}
  ${quantumFoam}
  void main(){
    #include <logdepthbuf_fragment>
    vec3 ray=normalize(vLocal);
    float h=max(ray.y,0.);
    float scatter=exp(-6.2*h);
    vec3 sky=mix(vec3(.036,.17,.39),vec3(.61,.74,.76),scatter);
    float sun=max(0.,dot(ray,normalize(vec3(-.39,.24,-.89))));
    sky+=vec3(.65,.37,.12)*pow(sun,11.)+vec3(2.8,2.3,1.45)*smoothstep(.9994,.9999,sun);
    vec2 plane=ray.xz/max(.07,h+.065);
    float cloud=smoothstep(.48,.74,fbm(plane*1.2+vec2(8.,14.)));
    sky=mix(sky,vec3(.91,.93,.87),cloud*.51*smoothstep(.0,.13,h));
    vec3 color=mix(sky,vec3(.0006,.0011,.0022),uSpace);
    // The microscopic void: a deep blue-green haze with slow, soft blooms of light,
    // like the field of a microscope.
    float glow=.5+.5*fbm(ray.xz*2.2/(abs(ray.y)+.35)+vec2(uTime*.01,0.));
    vec3 micro=mix(vec3(.004,.016,.022),vec3(.018,.06,.07),exp(-2.4*abs(ray.y)))*(.75+.5*glow);
    if (uDepth > 0.) {
      vec3 viewRay = mat3(viewMatrix) * ray;
      vec3 look = -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
      vec2 parallax = vec2(look.x + .42 * look.z, look.y - .31 * look.z);
      vec2 field = viewRay.xy + parallax * .62;
      micro = deepField(micro, field, uDepth, uFoamTime);
    }
    gl_FragColor=vec4(mix(color,micro,uMicro),1.);
    ${outputColor}
  }
`)
extend({ GroundSurface, SkySurface })
declare global {
  namespace JSX {
    interface IntrinsicElements {
      groundSurface: MaterialNode<InstanceType<typeof GroundSurface>, typeof GroundSurface>
      skySurface: MaterialNode<InstanceType<typeof SkySurface>, typeof SkySurface>
    }
  }
}

export function Landscape({ comparisonOpacity }: { comparisonOpacity: RefObject<number> }) {
  const reducedMotion = useReducedMotion()
  const ground = useRef<Mesh>(null)
  const sky = useRef<Mesh>(null)
  const groundMat = useRef<InstanceType<typeof GroundSurface>>(null)
  const skyMat = useRef<InstanceType<typeof SkySurface>>(null)
  useFrame(({ camera, clock }) => {
    if (!ground.current || !sky.current || !groundMat.current || !skyMat.current) return
    const { L, focusWorld, visitWeight } = useScaleStore.getState()
    const unit = 10 ** L
    const blend = groundToEarth(L)
    // During a visit far from Earth, the sky is space whatever the scale.
    const space = Math.max(skyToSpace(L), visitWeight)
    sky.current.position.copy(camera.position)
    const micro = toMicro(L)
    skyMat.current.uniforms.uSpace!.value = space
    skyMat.current.uniforms.uMicro!.value = micro
    skyMat.current.uniforms.uTime!.value = clock.elapsedTime
    skyMat.current.uniforms.uDepth!.value = clamp((DEEP_MICRO_FROM - L) / (DEEP_MICRO_FROM - MIN_L), 0, 1)
    skyMat.current.uniforms.uFoamTime!.value = reducedMotion ? 0 : clock.elapsedTime
    ground.current.visible = blend < 1 && micro < 1 && visitWeight < .5
    if (ground.current.visible) {
      const radius = Math.min(450, EARTH_RADIUS / unit)
      ground.current.position.y = -focusWorld[1] / unit
      ground.current.scale.setScalar(radius)
      const uniforms = groundMat.current.uniforms
      uniforms.uRadius!.value = radius
      uniforms.uUnit!.value = unit
      uniforms.uOpacity!.value = (1 - blend) * (1 - micro)
      uniforms.uSpace!.value = space
    }
  })
  return <>
    <mesh name="Sky" ref={sky} scale={1000} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1, 40, 24]} />
      <skySurface ref={skyMat} side={BackSide} depthWrite={false} />
    </mesh>
    <Earth comparisonOpacity={comparisonOpacity} />
    <mesh name="Ground" ref={ground} rotation-x={-Math.PI / 2} renderOrder={2}>
      <circleGeometry args={[1, 128]} />
      <groundSurface ref={groundMat} transparent depthWrite={false} />
    </mesh>
  </>
}
