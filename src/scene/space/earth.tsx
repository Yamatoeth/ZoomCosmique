import { useRef, type RefObject } from 'react'
import { extend, useFrame, type MaterialNode } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import { AdditiveBlending, BackSide, Mesh } from 'three'
import { EARTH_RADIUS, groundToEarth } from '../../core/focus'
import { smoothstep } from '../../core/scaleMath'
import { useScaleStore } from '../../state/useScaleStore'
import { worldVertex } from '../terrainShaders'
import { atmosphereFragment, cloudFragment, earthFragment } from './earthShaders'
import { SUN_DIRECTION } from './layout'
import { blendTexture, textureUniforms } from './planetTextures'

const Surface = shaderMaterial({ ...textureUniforms, uNight: null, uNightMix: 0, uSun: SUN_DIRECTION, uOpacity: 0, uOrbital: 0, uGeography: 0 }, worldVertex, earthFragment)
const Clouds = shaderMaterial({ ...textureUniforms, uSun: SUN_DIRECTION, uOpacity: 0, uTime: 0 }, worldVertex, cloudFragment)
const Air = shaderMaterial({ uSun: SUN_DIRECTION, uOpacity: 0 }, worldVertex, atmosphereFragment)
extend({ EarthSurface: Surface, EarthClouds: Clouds, EarthAir: Air })
declare global {
  namespace JSX {
    interface IntrinsicElements {
      earthSurface: MaterialNode<InstanceType<typeof Surface>, typeof Surface>
      earthClouds: MaterialNode<InstanceType<typeof Clouds>, typeof Clouds>
      earthAir: MaterialNode<InstanceType<typeof Air>, typeof Air>
    }
  }
}

export function Earth({ comparisonOpacity }: { comparisonOpacity: RefObject<number> }) {
  const body = useRef<Mesh>(null)
  const clouds = useRef<Mesh>(null)
  const air = useRef<Mesh>(null)
  const surfaceMaterial = useRef<InstanceType<typeof Surface>>(null)
  const cloudMaterial = useRef<InstanceType<typeof Clouds>>(null)
  const airMaterial = useRef<InstanceType<typeof Air>>(null)

  useFrame(({ clock }) => {
    if (!body.current || !surfaceMaterial.current || !clouds.current || !air.current || !cloudMaterial.current || !airMaterial.current) return
    const { L, focusWorld } = useScaleStore.getState()
    if (L >= 4.4 && L < 9.4) {
      blendTexture(surfaceMaterial.current, 'uMap', 'terre-jour')
      blendTexture(surfaceMaterial.current, 'uNight', 'terre-nuit')
      blendTexture(cloudMaterial.current, 'uMap', 'terre-nuages', false)
    }
    const blend = groundToEarth(L)
    const opacity = blend * smoothstep((Math.log10(2 * EARTH_RADIUS) + 3 - L) / .5) * (comparisonOpacity?.current ?? 1)
    body.current.visible = opacity > 0
    if (!body.current.visible) return
    const unit = 10 ** L
    body.current.position.set(-focusWorld[0] / unit, (-EARTH_RADIUS - focusWorld[1]) / unit, -focusWorld[2] / unit)
    body.current.scale.setScalar(EARTH_RADIUS / unit)
    const orbital = smoothstep((L - 5.95) / .82)
    surfaceMaterial.current.uniforms.uOpacity!.value = opacity
    surfaceMaterial.current.uniforms.uOrbital!.value = orbital
    surfaceMaterial.current.uniforms.uGeography!.value = smoothstep((L - 4.75) / 1.1)
    surfaceMaterial.current.depthWrite = blend === 1 && opacity === 1
    clouds.current.visible = orbital > 0
    air.current.visible = orbital > 0
    cloudMaterial.current.uniforms.uOpacity!.value = orbital * opacity
    cloudMaterial.current.uniforms.uTime!.value = clock.elapsedTime
    airMaterial.current.uniforms.uOpacity!.value = orbital * opacity
  })

  return <mesh name="Terre" ref={body} visible={false} renderOrder={1}>
    <sphereGeometry args={[1, 192, 160]} />
    <earthSurface ref={surfaceMaterial} transparent depthWrite={false} />
    <mesh name="Nuages terrestres" ref={clouds} scale={1.0022} renderOrder={1.1}>
      <sphereGeometry args={[1, 128, 96]} />
      <earthClouds ref={cloudMaterial} transparent depthWrite={false} />
    </mesh>
    <mesh name="Atmosphère terrestre" ref={air} scale={1.019} renderOrder={1.2}>
      <sphereGeometry args={[1, 128, 96]} />
      <earthAir ref={airMaterial} transparent depthWrite={false} side={BackSide} blending={AdditiveBlending} />
    </mesh>
  </mesh>
}
