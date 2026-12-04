import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, SphereGeometry, SpriteMaterial, Sprite, Vector3, CanvasTexture } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { orbitPosition, smallBodyElements } from '../../core/kepler'
import { simulatedJd } from '../../state/useTimeStore'
import { visibility } from '../../core/scaleMath'
import { AU } from '../../data/orbits'
import { smallBodies, type SmallBody } from '../../data/smallBodies'
import { useScaleStore } from '../../state/useScaleStore'
import { SUN } from '../cosmic/anchors'
import { random } from '../cosmic/builders'
import { smallBodyOrbits } from './smallBodyData'

/** A lumpy body of unit diameter. Large dwarf planets are nearly round; small asteroids are rugged. */
function bodyGeometry(body: SmallBody, seed: number) {
  const rand = random(seed)
  const round = body.family === 'dwarf' || body.diameterKm > 400
  const geometry = mergeVertices(new IcosahedronGeometry(.5, round ? 5 : 4))
  const p = geometry.getAttribute('position'), v = new Vector3()
  const waves = Array.from({ length: 7 }, () => [rand() * 9 + 2, rand() * 9 + 2, rand() * 9 + 2, rand() * 6.28, rand()] as const)
  const [sx, sy, sz] = body.shape ?? [1, 1, 1]
  const roughness = round ? .025 : .16
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    let r = 1
    for (const [a, b, c, phase, w] of waves) r += roughness * w * Math.sin(a * v.x + b * v.y + c * v.z + phase) / 3
    v.multiplyScalar(.5 * r).multiply(new Vector3(sx, sz, sy))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  // Normalise so that the longest axis spans one unit (sized by the body's longest dimension).
  geometry.computeBoundingBox()
  const extent = geometry.boundingBox!.getSize(new Vector3())
  geometry.scale(1 / Math.max(extent.x, extent.y, extent.z), 1 / Math.max(extent.x, extent.y, extent.z), 1 / Math.max(extent.x, extent.y, extent.z))
  geometry.computeVertexNormals()
  return geometry
}

let comaTexture: CanvasTexture | null = null
function coma() {
  if (!comaTexture) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const g = canvas.getContext('2d')!
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(210,235,255,.55)')
    gradient.addColorStop(.35, 'rgba(150,200,255,.16)')
    gradient.addColorStop(1, 'rgba(120,180,255,0)')
    g.fillStyle = gradient
    g.fillRect(0, 0, 128, 128)
    comaTexture = new CanvasTexture(canvas)
  }
  return new Sprite(new SpriteMaterial({ map: comaTexture, transparent: true, depthWrite: false, blending: AdditiveBlending }))
}

/**
 * 3D models of the small bodies at their real positions, seen when visiting
 * them (“Go to object”). The shapes are illustrative; sizes and positions are real.
 */
export function SmallBodyModels() {
  const models = useMemo(() => smallBodies.map((body, index) => {
    const group = new Group()
    group.name = body.name
    group.visible = false
    const material = new MeshStandardMaterial({ color: new Color(body.color), roughness: .92, metalness: 0, transparent: true })
    const mesh = new Mesh(bodyGeometry(body, 1000 + index * 37), material)
    mesh.renderOrder = 3
    group.add(mesh)
    let glow: Sprite | null = null
    if (body.family === 'comet') {
      glow = coma()
      glow.scale.setScalar(14)
      group.add(glow)
    }
    if (body.id === 'pluton') {
      // The bright nitrogen-ice plain (Sputnik Planitia) suggested by a pale patch.
      const heart = new Mesh(new SphereGeometry(.502, 48, 32, 0, 1.1, 1.0, .9), new MeshStandardMaterial({ color: '#f4ece0', roughness: .7, transparent: true }))
      mesh.add(heart)
    }
    return { body, group, mesh, material, glow, spin: .1 + (index % 5) * .05 }
  }), [])
  useEffect(() => () => models.forEach(m => { m.mesh.geometry.dispose(); m.material.dispose() }), [models])
  const point = useMemo(() => new Vector3(), [])

  useFrame((_, dt) => {
    const data = smallBodyOrbits()
    const { L, focusWorld, hiddenFamilies } = useScaleStore.getState()
    const unit = 10 ** L
    for (const m of models) {
      const orbit = data?.[m.body.id]
      const size = (orbit?.diameterKm ?? m.body.diameterKm) * 1000 * Math.max(...(m.body.shape ?? [1, 1, 1]))
      const opacity = orbit && !hiddenFamilies.includes(m.body.family) ? visibility(Math.log10(size), L) : 0
      m.group.visible = opacity > 0
      if (!orbit || !m.group.visible) continue
      orbitPosition(smallBodyElements(orbit, simulatedJd()), point)
      // A comet only grows a coma within a few astronomical units of the Sun.
      const activity = Math.min(1, Math.max(0, (4 - point.length()) / 2.5))
      point.multiplyScalar(AU).add(SUN)
      m.group.position.set((point.x - focusWorld[0]) / unit, (point.y - focusWorld[1]) / unit, (point.z - focusWorld[2]) / unit)
      m.group.scale.setScalar(size / unit)
      m.mesh.rotation.y += dt * m.spin
      m.material.opacity = opacity
      for (const child of m.mesh.children) ((child as Mesh).material as MeshStandardMaterial).opacity = opacity
      if (m.glow) {
        // Seen from the nucleus, the coma would veil the whole screen: it shows once the nucleus is small.
        const away = Math.min(1, Math.max(0, (L - Math.log10(size) - .7) / 1.1))
        m.glow.visible = activity * away > 0
        ;(m.glow.material as SpriteMaterial).opacity = opacity * activity * away
      }
    }
  })

  return <>{models.map(m => <primitive key={m.body.id} object={m.group} />)}</>
}
