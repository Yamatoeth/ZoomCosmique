import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, Group, IcosahedronGeometry, LineBasicMaterial, LineLoop, Mesh, Points, PointsMaterial, ShaderMaterial, Vector3,
  type Object3D,
} from 'three'
import { smoothstep, visibility } from '../../core/scaleMath'
import { l2Position, moonOffset, parentPosition, planetDiameter, visitablePlanets, type VisitablePlanet } from '../../core/solarPositions'
import { moons, type Moon, type MoonParent } from '../../data/moons'
import { useScaleStore } from '../../state/useScaleStore'
import { simulatedJd } from '../../state/useTimeStore'
import { SUN } from '../cosmic/anchors'
import { outputColor } from '../terrainShaders'
import { createPlanet } from './planets'
import { blendTexture, textureId, texturedPlanets } from './planetTextures'
import { satelliteData } from './smallBodyData'

/** Lambert shading lit by the real Sun direction, so moons show phases. */
const MoonMaterial = shaderMaterial({ uColor: new Color(), uSun: new Vector3(1, 0, 0), uOpacity: 0 }, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    #include <logdepthbuf_vertex>
  }
`, /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor, uSun;
  uniform float uOpacity;
  varying vec3 vNormal;
  void main() {
    #include <logdepthbuf_fragment>
    float light = max(dot(normalize(vNormal), normalize(uSun)), 0.);
    gl_FragColor = vec4(uColor * (.04 + .96 * light), uOpacity);
    ${outputColor}
  }
`)

/** Moons with a surface map use the planet shader; the others a shaded colour. */
type MoonModel = { moon: Moon; mesh: Object3D; materials: ShaderMaterial[]; textured: boolean; orbit: LineLoop; orbitMaterial: LineBasicMaterial; size: number }
type System = { parent: MoonParent | VisitablePlanet; globe: Group | null; diameter: number; moons: MoonModel[] }

const parents: (MoonParent | VisitablePlanet)[] = [...visitablePlanets, 'pluton']

function build(): System[] {
  return parents.map(parent => {
    // Pluto's globe is drawn with the small bodies.
    const globe = parent === 'pluton' ? null : createPlanet(parent)
    if (globe) { globe.visible = false; globe.name = `${parent} · real position` }
    const models = moons.filter(moon => moon.parent === parent).map((moon, index) => {
      const textured = texturedPlanets.has(moon.id)
      let mesh: Object3D, materials: ShaderMaterial[]
      if (textured) {
        mesh = createPlanet(moon.id)
        materials = []
        mesh.traverse(child => { if ((child as Mesh).isMesh) materials.push((child as Mesh).material as ShaderMaterial) })
      } else {
        const material = new MoonMaterial({ transparent: true })
        material.uniforms.uColor!.value = new Color(moon.color)
        const geometry = new IcosahedronGeometry(.5, moon.shape ? 3 : 4)
        const [x, y, z] = moon.shape ?? [1, 1, 1]
        geometry.scale(x / Math.max(x, y, z), z / Math.max(x, y, z), y / Math.max(x, y, z))
        mesh = new Mesh(geometry, material)
        materials = [material]
      }
      mesh.name = moon.name
      mesh.visible = false
      mesh.rotation.set(index * .7, index * 1.3, 0)
      const orbitMaterial = new LineBasicMaterial({ color: '#9fc4d8', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
      const orbit = new LineLoop(new BufferGeometry(), orbitMaterial)
      orbit.frustumCulled = false
      orbit.visible = false
      orbit.renderOrder = 18
      return { moon, mesh, materials, textured, orbit, orbitMaterial, size: moon.diameterKm * 1000 * Math.max(...(moon.shape ?? [1, 1, 1])) }
    })
    return { parent, globe, diameter: parent === 'pluton' ? 2_376_600 : planetDiameter(parent), moons: models }
  })
}

/** JWST at the Sun–Earth L2 point: a fixed-size marker, since the telescope itself is 21 m long. */
function jwstMarker() {
  const geometry = new BufferGeometry().setFromPoints([new Vector3()])
  const disc = document.createElement('canvas')
  disc.width = disc.height = 32
  const context = disc.getContext('2d')!
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fff'); glow.addColorStop(.35, '#fff'); glow.addColorStop(.6, 'rgba(255,255,255,.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = glow
  context.fillRect(0, 0, 32, 32)
  const material = new PointsMaterial({ color: '#ffd27a', size: 12, sizeAttenuation: false, transparent: true, depthWrite: false, map: new CanvasTexture(disc) })
  const points = new Points(geometry, material)
  points.name = 'JWST · Sun–Earth L2'
  points.frustumCulled = false
  points.visible = false
  points.renderOrder = 19
  return points
}

const planetPoint = new Vector3(), l2Point = new Vector3(), moonPoint = new Vector3(), sunDirection = new Vector3(), projected = new Vector3()

/**
 * Planets and their major moons at their real positions, seen when visiting them.
 * Sizes, distances and positions are real; surface renderings are illustrative.
 */
export function PlanetSystems({ labels }: { labels: RefObject<HTMLDivElement> }) {
  const systems = useMemo(build, [])
  const jwst = useMemo(jwstMarker, [])
  const root = useRef<Group>(null)
  const tags = useRef<Map<string, HTMLElement>>(new Map())
  const orbitsReady = useRef(false)

  useEffect(() => {
    const map = new Map<string, HTMLElement>()
    labels.current?.querySelectorAll<HTMLElement>('[data-moon]').forEach(tag => map.set(tag.dataset.moon!, tag))
    tags.current = map
  }, [labels])

  useEffect(() => () => systems.forEach(system => {
    system.globe?.traverse(child => {
      const mesh = child as Mesh
      if (mesh.isMesh) { mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose() }
    })
    for (const model of system.moons) {
      model.mesh.traverse(child => { if ((child as Mesh).isMesh) (child as Mesh).geometry.dispose() })
      model.materials.forEach(material => material.dispose())
      model.orbit.geometry.dispose(); model.orbitMaterial.dispose()
    }
    jwst.geometry.dispose(); (jwst.material as PointsMaterial).map?.dispose(); (jwst.material as PointsMaterial).dispose()
  }), [systems, jwst])

  useFrame(({ camera, size }) => {
    const { L, focusWorld } = useScaleStore.getState()
    const unit = 10 ** L
    const jd = simulatedJd()
    const data = satelliteData()
    // Orbits are drawn once from the epoch elements; positions move along them with the simulated date.
    if (data && !orbitsReady.current) {
      orbitsReady.current = true
      for (const system of systems) for (const model of system.moons) {
        const orbit = data.moons[model.moon.id]
        if (!orbit) continue
        // Sample the ellipse evenly in mean anomaly over one period.
        model.orbit.geometry.setFromPoints(Array.from({ length: 256 }, (_, k) =>
          moonOffset({ ...orbit, ma: k / 256 * 360, n: 0 }, orbit.epoch, new Vector3())))
      }
    }
    const placed: { left: number; top: number; right: number; bottom: number }[] = []
    // JWST, labelled while the Earth–L2 distance spans part of the screen.
    const earthSystem = parentPosition('terre', jd, planetPoint)
    const l2 = earthSystem && l2Position(jd, l2Point)
    const span = l2 ? 1.5e9 / unit : 0
    const tag = tags.current.get('jwst')
    const alpha = l2 ? smoothstep((span - .04) / .05) * (1 - smoothstep((span - 5) / 4)) : 0
    jwst.visible = alpha > .01
    if (l2 && jwst.visible) {
      jwst.position.set((l2.x - focusWorld[0]) / unit, (l2.y - focusWorld[1]) / unit, (l2.z - focusWorld[2]) / unit)
      ;(jwst.material as PointsMaterial).opacity = alpha
    }
    if (tag) {
      let shown = alpha
      if (l2 && shown > 0) {
        projected.copy(jwst.position).applyMatrix4(root.current!.matrixWorld).project(camera)
        const left = (projected.x * .5 + .5) * size.width + 7
        const top = (.5 - projected.y * .5) * size.height - tag.offsetHeight - 3
        const rect = { left, top, right: left + tag.offsetWidth, bottom: top + tag.offsetHeight }
        if (projected.z > 1 || rect.left < 8 || rect.right > size.width - 8 || rect.top < 8 || rect.bottom > size.height - 8
          || placed.some(r => r.left < rect.right && rect.left < r.right && r.top < rect.bottom && rect.top < r.bottom)) shown = 0
        else {
          placed.push(rect)
          tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`
        }
      }
      tag.style.opacity = String(shown)
      tag.style.visibility = shown > .01 ? 'visible' : 'hidden'
    }
    for (const system of systems) {
      const parentAt = parentPosition(system.parent, jd, planetPoint)
      const near = parentAt ? Math.hypot(parentAt.x - focusWorld[0], parentAt.y - focusWorld[1], parentAt.z - focusWorld[2]) / unit : Infinity
      // The system only matters when the camera is around it.
      const active = near < 400
      sunDirection.copy(SUN).sub(planetPoint).normalize()
      if (system.globe) {
        const opacity = active ? visibility(Math.log10(system.diameter), L) : 0
        system.globe.visible = opacity > 0
        if (system.globe.visible) {
          system.globe.position.set((planetPoint.x - focusWorld[0]) / unit, (planetPoint.y - focusWorld[1]) / unit, (planetPoint.z - focusWorld[2]) / unit)
          system.globe.scale.setScalar(system.diameter / unit)
          system.globe.traverse(child => {
            const material = (child as Mesh).material as ShaderMaterial | undefined
            if (!material?.uniforms) return
            material.uniforms.uSunDirection?.value.copy(sunDirection)
            if (material.uniforms.uOpacity) material.uniforms.uOpacity.value = opacity
            if (texturedPlanets.has(system.parent) && material.uniforms.uMap !== undefined) blendTexture(material, 'uMap', textureId(system.parent))
          })
        }
      }
      for (const model of system.moons) {
        const orbit = data?.moons[model.moon.id]
        const tag = tags.current.get(model.moon.id)
        if (!orbit || !active) {
          model.mesh.visible = model.orbit.visible = false
          if (tag) { tag.style.opacity = '0'; tag.style.visibility = 'hidden' }
          continue
        }
        moonOffset(orbit, jd, moonPoint)
        const radius = orbit.aKm * 1000 / unit
        const lineOpacity = smoothstep((radius - .015) / .03) * (1 - smoothstep((radius - 3) / 3)) * .45
        model.orbit.visible = lineOpacity > .001
        if (model.orbit.visible) {
          model.orbit.position.set((planetPoint.x - focusWorld[0]) / unit, (planetPoint.y - focusWorld[1]) / unit, (planetPoint.z - focusWorld[2]) / unit)
          model.orbit.scale.setScalar(1 / unit)
          model.orbitMaterial.opacity = lineOpacity
        }
        moonPoint.add(planetPoint)
        const opacity = visibility(Math.log10(model.size), L)
        model.mesh.visible = opacity > 0
        if (model.mesh.visible) {
          model.mesh.position.set((moonPoint.x - focusWorld[0]) / unit, (moonPoint.y - focusWorld[1]) / unit, (moonPoint.z - focusWorld[2]) / unit)
          model.mesh.scale.setScalar(model.size / unit)
          for (const material of model.materials) {
            material.uniforms.uSun?.value.copy(sunDirection)
            material.uniforms.uSunDirection?.value.copy(sunDirection)
            material.uniforms.uOpacity!.value = opacity
            if (model.textured) blendTexture(material, 'uMap', textureId(model.moon.id))
          }
        }
        if (!tag) continue
        // Label the moons whose orbits fit on screen.
        let alpha = smoothstep((radius - .05) / .05) * (1 - smoothstep((radius - 4) / 3))
        if (alpha > 0) {
          projected.set((moonPoint.x - focusWorld[0]) / unit, (moonPoint.y - focusWorld[1]) / unit, (moonPoint.z - focusWorld[2]) / unit)
            .applyMatrix4(root.current!.matrixWorld).project(camera)
          const left = (projected.x * .5 + .5) * size.width + 7
          const top = (.5 - projected.y * .5) * size.height - tag.offsetHeight - 3
          const rect = { left, top, right: left + tag.offsetWidth, bottom: top + tag.offsetHeight }
          if (projected.z > 1 || rect.left < 8 || rect.right > size.width - 8 || rect.top < 8 || rect.bottom > size.height - 8
            || placed.some(r => r.left < rect.right && rect.left < r.right && r.top < rect.bottom && rect.top < r.bottom)) alpha = 0
          else {
            placed.push(rect)
            tag.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`
          }
        }
        tag.style.opacity = String(alpha)
        tag.style.visibility = alpha > .01 ? 'visible' : 'hidden'
      }
    }
  }, -.35)

  return <group ref={root}>
    <primitive object={jwst} />
    {systems.map(system => <group key={system.parent}>
      {system.globe && <primitive object={system.globe} />}
      {system.moons.map(model => <group key={model.moon.id}><primitive object={model.mesh} /><primitive object={model.orbit} /></group>)}
    </group>)}
  </group>
}
