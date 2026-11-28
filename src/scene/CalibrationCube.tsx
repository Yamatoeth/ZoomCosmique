import { useRef } from 'react'
import { extend, useFrame, type MaterialNode } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import { Color, Mesh } from 'three'
import { smoothstep, visibility } from '../core/scaleMath'
import { useScaleStore } from '../state/useScaleStore'
import { cubes } from '../data/objects'

const CubeSurface = shaderMaterial(
  { uTint: new Color(), uOpacity: 1 },
  /* glsl */ `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      vUv = uv;
      vNormal = mat3(modelMatrix) * normal;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      #include <logdepthbuf_vertex>
    }
  `,
  /* glsl */ `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform vec3 uTint;
    uniform float uOpacity;
    varying vec2 vUv;
    varying vec3 vNormal;
    float grid(vec2 uv, float n) {
      vec2 p = uv * n;
      vec2 fw = max(fwidth(p), vec2(.0001));
      vec2 line = (0.5 - abs(fract(p) - 0.5)) / fw;
      return (1. - smoothstep(.15, 1.15, min(line.x, line.y))) *
        (1. - smoothstep(.18, .6, max(fw.x, fw.y)));
    }
    void main() {
      #include <logdepthbuf_fragment>
      vec2 edge = min(vUv, 1. - vUv);
      vec2 pixel = max(fwidth(vUv), vec2(.0001));
      float rim = 1. - smoothstep(.4, 1.6, min(edge.x / pixel.x, edge.y / pixel.y));
      float light = .22 + .78 * max(0., dot(normalize(vNormal), normalize(vec3(-.45, .9, .62))));
      float gradient = .7 + .3 * vUv.y;
      vec3 base = uTint * light * gradient;
      base += uTint * (.11 * grid(vUv, 32.) + .42 * grid(vUv, 4.));
      float cap = 1. - smoothstep(.028, .035, max(edge.x, edge.y));
      base = mix(base, vec3(.71, .99, .89), rim * .8 + cap * (1. - rim) * .6);
      gl_FragColor = vec4(base, uOpacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
)

extend({ CubeSurface })

declare global {
  namespace JSX {
    interface IntrinsicElements {
      cubeSurface: MaterialNode<InstanceType<typeof CubeSurface>, typeof CubeSurface> & { uTint: string }
    }
  }
}

export function CalibrationCube({ cube, index }: { cube: (typeof cubes)[number]; index: number }) {
  const mesh = useRef<Mesh>(null)
  const material = useRef<InstanceType<typeof CubeSurface>>(null)
  const angle = index * 137.5 * Math.PI / 180
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const logSize = Math.log10(cube.sizeMeters)
  useFrame(({ camera, size }) => {
    if (!mesh.current || !material.current) return
    const { L } = useScaleStore.getState()
    const opacity = visibility(logSize, L)
    mesh.current.visible = opacity > 0
    if (!mesh.current.visible) return
    const side = cube.sizeMeters / 10 ** L
    const radius = side * (0.075 + 2.1 * smoothstep((logSize - L - 0.12) / 1.05))
    const depth = 1.8 * side / Math.min(1, size.width / size.height)
    // Layout is expressed in the observer's basis. Only the centres follow
    // the camera; the cube axes remain world-fixed when the observer orbits.
    mesh.current.position.set(radius * dx, radius * dy, -depth).applyQuaternion(camera.quaternion)
    mesh.current.scale.setScalar(side)
    material.current.uniforms.uOpacity!.value = opacity
  })
  return (
    <mesh name={cube.id} ref={mesh} rotation={[0.26, -0.55, -0.08]} visible={false}>
      <boxGeometry args={[1, 1, 1]} />
      <cubeSurface ref={material} attach="material" uTint={cube.color} transparent />
    </mesh>
  )
}
