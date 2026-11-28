import { Box3, Group, InstancedMesh, Material, Mesh, Points, Quaternion, ShaderMaterial, Vector3, type BufferGeometry } from 'three'
import { EARTH_RADIUS } from '../../core/focus'
import { objects, type ScaleObject, type GroundKind, type MicroKind } from '../../data/objects'
import { HAND_POSITION, PHONE_POSITION } from '../../data/hikerPose'
import { spacePosition } from '../space/layout'
import { createPlanet } from '../space/planets'
import { blendTexture, texturedPlanets } from '../space/planetTextures'
import { createStar } from '../space/starsources'
import { blackHoleRadius, createBlackHole } from '../space/blackHole'
import { diplodocus, giraffe, sequoia, trex, whale } from './wildlife'
import { plane, station, eiffel, burj } from './structures'
import { everest, hurricane } from './geography'
import { microFactories, microHorizontal } from '../micro/models'
import { cosmicPosition } from '../cosmic/anchors'
import { phone, stadium } from './familiar'

const factories: Record<Exclude<GroundKind, 'human' | 'hand' | 'phone'>, () => Group> = {
  giraffe, whale, sequoia, trex, diplodocus, plane, station, eiffel, burj, everest, hurricane, stadium,
}
const horizontal = new Set<GroundKind>(['whale', 'trex', 'diplodocus', 'plane', 'station', 'hurricane', 'stadium'])
const addedAngles: Partial<Record<GroundKind, number>> = { trex: 16, diplodocus: 158, stadium: 320 }
const up = new Vector3(0, 1, 0)

export interface GroundSubject {
  data: ScaleObject
  logSize: number
  x: number
  y: number
  z: number
  sag: number
  tilt: Quaternion
  bounds: Box3
  radius: number
  model: Group | null
  materials: Material[]
  /** The sculpture has a base that rests on the comparison ground. */
  grounded?: boolean
  /** View-facing illustration whose plane remains clickable after an orbit. */
  billboard?: boolean
  /** Scale from which the subject fades in, when the camera would otherwise sit inside it. */
  appearL?: number
  /** Scale from which the subject fades out to clear the view behind it. */
  vanishL?: number
}

/**
 * Scales a sculpture so that its characteristic dimension is 1, centred on X/Z
 * with its base at y = 0, and collects its materials for fading.
 */
function normalizeModel(sculpture: Group, isHorizontal: boolean, centered = false) {
  const model = new Group()
  const bounds = new Box3().setFromObject(sculpture, true)
  const extent = bounds.getSize(new Vector3())
  const dimension = (sculpture.userData.measure as number | undefined) ?? (isHorizontal ? extent.x : extent.y)
  const center = bounds.getCenter(new Vector3())
  const normalized = new Group()
  normalized.add(sculpture)
  normalized.scale.setScalar(1 / dimension)
  if (!centered) normalized.position.set(-center.x, -bounds.min.y, -center.z).divideScalar(dimension)
  model.add(normalized)
  bounds.setFromObject(model, true)
  const materials = new Set<Material>()
  model.traverse(child => {
    if (!(child instanceof Mesh || child instanceof Points)) return
    child.renderOrder = Math.max(3, child.renderOrder)
    const meshMaterials: Material[] = Array.isArray(child.material) ? child.material : [child.material]
    meshMaterials.forEach(mat => {
      mat.transparent = true
      materials.add(mat)
    })
  })
  return { model, bounds, materials: [...materials] }
}

/** Golden-angle spiral around the hiker's feet; each subject at a distance proportional to its size. */
function spiral(data: ScaleObject, angle: number, bounds: Box3, model: Group | null, materials: Material[], minimum = .68) {
  const extent = bounds.getSize(new Vector3())
  const distance = data.visual === 'human' ? 0 : Math.max(minimum, Math.hypot(extent.x, extent.z) / 2 + .16) * data.sizeMeters
  const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance
  const surface = Math.sqrt(EARTH_RADIUS ** 2 - distance ** 2)
  const tilt = new Quaternion().setFromUnitVectors(up, new Vector3(x, surface, z).normalize())
  return {
    data, logSize: Math.log10(data.sizeMeters), model, bounds, materials,
    grounded: data.visual !== 'station',
    x, y: 0, z, tilt, sag: -(distance ** 2) / (EARTH_RADIUS + surface),
    radius: extent.length() * .5,
  }
}

/**
 * The microscopic world lies between the hiker's boots, around the exact origin,
 * so that double precision keeps its detail down to the Planck scale.
 */
function buildMicroSubjects(): GroundSubject[] {
  const centered = new Set<MicroKind>(['atom', 'helium', 'xray', 'gamma', 'uranium'])
  let spiralIndex = 0
  const subjects = objects.filter(o => o.layer === 'micro').sort((a, b) => b.sizeMeters - a.sizeMeters).map(data => {
    if (data.layer !== 'micro') throw new Error('unreachable')
    const logSize = Math.log10(data.sizeMeters)
    // The Planck landmark anchors a label at the focus. Its illustration is the sky shader.
    if (data.visual === 'planck') return {
      data, logSize, model: null, materials: [], bounds: new Box3(new Vector3(), new Vector3()), radius: 0,
      x: 0, y: 0, z: 0, sag: 0, tilt: new Quaternion(), vanishL: logSize - .07,
    }
    const origin = centered.has(data.visual) || data.measure !== undefined
    if (data.visual === 'tardigrade') {
      // Placed next to the grain of sand below; it keeps the others' spiral slots.
      const { model, bounds, materials } = normalizeModel(microFactories.tardigrade(), true)
      return spiral(data, 0, bounds, model, materials, .62)
    }
    const { model, bounds, materials } = normalizeModel(microFactories[data.visual](), microHorizontal.has(data.visual), origin)
    if (!origin) {
      const angle = -(++spiralIndex) * 137.5 * Math.PI / 180 + .9
      // Turn the coin slightly toward the gap between the hiker's soles.
      return spiral(data, angle + (data.visual === 'coin' ? .45 : 0), bounds, model, materials, .62)
    }
    if (data.visual === 'atom') {
      // The 1s distribution extends beyond the nominal Bohr diameter.
      spiralIndex++
      bounds.set(new Vector3(-.5, -.5, -.5), new Vector3(.5, .5, .5))
    }
    // The wave shader moves the tube above and below its original geometry.
    if (data.visual === 'xray' || data.visual === 'gamma') {
      bounds.min.y -= .22
      bounds.max.y += .22
    }
    if (data.visual === 'string') bounds.expandByScalar(.09)
    const billboard = data.visual === 'electron' || data.visual === 'neutrino' || data.visual === 'unification'
    const window = data.visual === 'atom' ? {}
      : { appearL: logSize - (data.visual === 'string' ? .69 : .85), vanishL: logSize + .32 }
    return { data, logSize, model, materials, bounds, radius: bounds.getSize(new Vector3()).length() * .5,
      x: 0, y: 0, z: 0, sag: 0, tilt: new Quaternion(), billboard, ...window } as GroundSubject
  })
  // The tardigrade beside the grain of sand, as in the classic microscope comparison.
  const sand = subjects.find(s => s.data.visual === 'sand')
  const tardigrade = subjects.find(s => s.data.visual === 'tardigrade')
  if (sand && tardigrade) {
    const footprint = (s: GroundSubject) => {
      const e = s.bounds.getSize(new Vector3())
      return Math.hypot(e.x, e.z) / 2 * s.data.sizeMeters
    }
    // Left or right of the sand as seen from the default view (camera on +Z),
    // on the side away from the hiker's feet at the origin.
    const gap = (footprint(sand) + footprint(tardigrade)) * 1.3
    tardigrade.x = sand.x + Math.sign(sand.x || 1) * gap
    tardigrade.z = sand.z
  }
  return subjects
}

function buildGroundSubjects(): GroundSubject[] {
  let spiralIndex = 0
  return objects.filter(obj => obj.layer === 'ground').sort((a, b) => a.sizeMeters - b.sizeMeters).map(data => {
    if (data.layer !== 'ground') throw new Error('unreachable')
    if (data.visual === 'hand' || data.visual === 'phone') {
      const hand = data.visual === 'hand'
      const { model, bounds, materials } = hand
        ? { model: null, bounds: new Box3(new Vector3(-.31, -.31, -.15), new Vector3(.31, .5, .28)), materials: [] }
        : normalizeModel(phone(), false, true)
      const [x, y, z] = hand ? HAND_POSITION : PHONE_POSITION
      return { data, logSize: Math.log10(data.sizeMeters), x, y, z, model, bounds, materials,
        sag: 0, tilt: new Quaternion(), radius: bounds.getSize(new Vector3()).length() * .5,
        appearL: -1.3, vanishL: .4 }
    }
    const addedAngle = addedAngles[data.visual]
    const angle = (addedAngle === undefined ? spiralIndex++ * 137.5 : addedAngle) * Math.PI / 180
    if (data.visual === 'human') {
      const bounds = new Box3(new Vector3(-.18, 0, -.16), new Vector3(.18, 1, .16))
      return spiral(data, angle, bounds, null, [])
    }
    const { model, bounds, materials } = normalizeModel(factories[data.visual](), horizontal.has(data.visual))
    const subject = spiral(data, angle, bounds, model, materials)
    if (data.visual === 'station') subject.y = 1.65 * data.sizeMeters
    return subject
  })
}

export function buildSubjects(): GroundSubject[] {
  const subjects = [...buildMicroSubjects(), ...buildGroundSubjects()]
  for (const data of objects) {
    if (data.layer === 'cosmic') {
      if (['m87', 'voyager', 'sedna', 'proxima-distance'].includes(data.visual)) continue
      // Framing anchors only: the cosmic layer draws these structures itself.
      const p = cosmicPosition(data.visual)
      const bounds = new Box3(new Vector3(-.5, -.5, -.5), new Vector3(.5, .5, .5))
      subjects.push({ data, logSize: Math.log10(data.sizeMeters), x: p.x, y: p.y, z: p.z,
        sag: 0, tilt: new Quaternion(), bounds, radius: .5, model: null, materials: [] })
      continue
    }
    if (data.layer !== 'space') continue
    const star = data.visual === 'soleil' || data.visual === 'betelgeuse'
    const hole = data.visual === 'sagittarius-a'
    const model = data.visual === 'terre' ? null : hole ? createBlackHole()
      : star ? createStar(data.visual === 'betelgeuse') : createPlanet(data.visual)
    const position = spacePosition(data.visual)
    const sunlight = spacePosition('soleil').clone().sub(position).normalize()
    const materials = new Set<Material>()
    model?.traverse(child => {
      if (!(child instanceof Mesh)) return
      child.renderOrder = Math.max(3, child.renderOrder)
      const material = child.material
      if (material instanceof Material) {
        material.transparent = true
        materials.add(material)
        if (material instanceof ShaderMaterial && material.uniforms.uSunDirection) material.uniforms.uSunDirection.value.copy(sunlight)
      }
    })
    const radius = hole ? blackHoleRadius : data.visual === 'saturne' ? .5 * 280e6 / data.sizeMeters : star ? .81 : data.visual === 'terre' ? .5095 : .5
    const bounds = new Box3(new Vector3(-radius, -radius, -radius), new Vector3(radius, radius, radius))
    subjects.push({ data, logSize: Math.log10(data.sizeMeters), x: position.x, y: position.y, z: position.z,
      sag: 0, tilt: new Quaternion(), bounds, radius, model, materials: [...materials],
    })
  }
  return subjects.sort((a, b) => a.logSize - b.logSize)
}

export function disposeSubjects(subjects: GroundSubject[]) {
  const geometries = new Set<BufferGeometry>()
  subjects.forEach(({ model, materials }) => {
    model?.traverse(child => {
      if (child instanceof Mesh || child instanceof Points) geometries.add(child.geometry)
      if (child instanceof InstancedMesh) child.dispose()
    })
    materials.forEach(material => material.dispose())
  })
  geometries.forEach(geometry => geometry.dispose())
}

export function setModelOpacity(subject: GroundSubject, opacity: number, time: number, offset: number, dpr: number) {
  for (const material of subject.materials) {
    if (material instanceof ShaderMaterial) {
      if (material.uniforms.uOpacity) material.uniforms.uOpacity.value = opacity
      if (material.uniforms.uTime) material.uniforms.uTime.value = time
      if (material.uniforms.uDpr) material.uniforms.uDpr.value = dpr
      if (Math.abs(offset) < 1.2 && texturedPlanets.has(subject.data.visual)) {
        blendTexture(material, 'uMap', subject.data.visual)
        if (subject.data.visual === 'lune') blendTexture(material, 'uRelief', 'lune-relief', false)
      }
    } else material.opacity = opacity
  }
}
