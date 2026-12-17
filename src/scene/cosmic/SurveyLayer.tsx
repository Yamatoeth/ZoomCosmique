import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, Group, Matrix4, Vector3 } from 'three'
import { smoothstep } from '../../core/scaleMath'
import { LY, KLY, MLY } from '../../data/cosmos'
import { desiObject, DESI_ROW_BYTES, loadDesi, loadGalacticObjects, surveyObject, type SurveyFamily } from '../../data/surveyObjects'
import { useScaleStore } from '../../state/useScaleStore'
import { SUN } from './anchors'
import { PointCloud } from './builders'

const styles = {
  pulsar: { color: '#6ef5d2', size: 3.6, alpha: .82, unit: KLY },
  snr: { color: '#ffb377', size: 5.5, alpha: .96, unit: KLY },
  exoplanet: { color: '#ffd76a', size: 3.4, alpha: .8, unit: LY },
  'desi-galaxy': { color: '#81bbff', size: 2.3, alpha: .37, unit: MLY },
  'desi-quasar': { color: '#e0a3ff', size: 2.8, alpha: .57, unit: MLY },
} satisfies Record<SurveyFamily, { color: string; size: number; alpha: number; unit: number }>

/**
 * Most distant exoplanet hosts come from Kepler's single fixed field (Cygnus–Lyra), which draws a long,
 * thin cone out of the Sun. Beyond this range the map only shows that survey footprint, not the galaxy,
 * so those systems stay in the catalogue and search but are left off the point cloud.
 */
const EXOPLANET_MAP_RANGE_LY = 1000

type PointSeries = {
  family: SurveyFamily
  group: Group
  points: ReturnType<PointCloud['build']>
  sourceAt: (index: number) => string | undefined
}

function buildSeries(family: SurveyFamily, cloud: PointCloud, sourceAt: PointSeries['sourceAt']): PointSeries {
  const group = new Group()
  group.name = family
  group.visible = false
  const points = cloud.build(family)
  group.add(points)
  return { family, group, points, sourceAt }
}

function visibility(family: SurveyFamily, L: number) {
  if (family === 'exoplanet') {
    return smoothstep((L - 15.6) / 1) * (1 - smoothstep((L - 21.2) / .8))
  }
  if (family === 'pulsar' || family === 'snr') {
    return smoothstep((L - 17.5) / 1.8) * (1 - smoothstep((L - 21.45) / .8))
  }
  return smoothstep((L - 24.8) / 1.05)
}

export function SurveyLayer() {
  const root = useRef<Group>(null)
  const loaded = useRef({ galactic: false, desi: false })
  const series = useRef<PointSeries[]>([])
  const canvas = useThree(s => s.gl.domElement)
  const camera = useThree(s => s.camera)
  const highlight = useMemo(() => {
    const cloud = new PointCloud()
    cloud.add(0, 0, 0, '#fff1cb', 15, 1)
    const marker = cloud.build('Selected survey object')
    marker.visible = false
    return marker
  }, [])

  useEffect(() => {
    const container = root.current
    return () => {
      for (const layer of series.current) {
        container?.remove(layer.group)
        layer.points.geometry.dispose()
        layer.points.material.dispose()
      }
      series.current = []
      loaded.current = { galactic: false, desi: false }
      highlight.geometry.dispose()
      highlight.material.dispose()
    }
  }, [highlight])

  useEffect(() => {
    let press: { id: number; x: number; y: number } | null = null
    const matrix = new Matrix4(), point = new Vector3()
    const down = (event: PointerEvent) => {
      press = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
    }
    const move = (event: PointerEvent) => {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = null
    }
    const cancel = () => { press = null }
    const up = (event: PointerEvent) => {
      const start = press
      cancel()
      if (!start || event.pointerId !== start.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return
      const bounds = canvas.getBoundingClientRect()
      const x = event.clientX - bounds.left, y = event.clientY - bounds.top
      let best = (event.pointerType === 'touch' ? 12 : 8) ** 2
      let candidate: { layer: PointSeries; index: number } | undefined
      for (const layer of series.current) {
        if (!layer.group.visible || layer.points.material.uniforms.uFade!.value < .2) continue
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(layer.group.matrixWorld)
        const positions = layer.points.geometry.getAttribute('position') as BufferAttribute
        for (let i = 0; i < positions.count; i++) {
          point.fromBufferAttribute(positions, i).applyMatrix4(matrix)
          if (point.z < -1 || point.z > 1) continue
          const d = ((point.x + 1) * bounds.width / 2 - x) ** 2 + ((1 - point.y) * bounds.height / 2 - y) ** 2
          if (d < best) { best = d; candidate = { layer, index: i } }
        }
      }
      const id = candidate?.layer.sourceAt(candidate.index)
      if (id) useScaleStore.getState().select(id)
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', cancel)
    canvas.addEventListener('lostpointercapture', cancel)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('lostpointercapture', cancel)
    }
  }, [camera, canvas])

  useFrame(({ gl }) => {
    const group = root.current
    if (!group) return
    const { L, focusWorld, hiddenFamilies, selected, visit, visitWeight } = useScaleStore.getState()
    const unit = 10 ** L
    const dpr = gl.getPixelRatio()
    const attach = (layer: PointSeries) => {
      group.add(layer.group)
      series.current.push(layer)
    }
    if (L > 15 && L < 22.5 && !loaded.current.galactic) {
      loaded.current.galactic = true
      void loadGalacticObjects().then(entries => {
        if (root.current !== group) return
        for (const family of ['exoplanet', 'pulsar', 'snr'] as const) {
          const cloud = new PointCloud()
          const ids: string[] = []
          const style = styles[family]
          for (const { id, positionLy, distanceLy, family: kind } of entries) {
            if (kind !== family || !positionLy) continue
            if (kind === 'exoplanet' && distanceLy! > EXOPLANET_MAP_RANGE_LY) continue
            const [x, y, z] = positionLy
            const scale = style.unit === LY ? 1 : 1000
            cloud.add(x / scale, y / scale, z / scale, style.color, style.size, style.alpha)
            ids.push(id)
          }
          attach(buildSeries(family, cloud, index => ids[index]))
        }
      }).catch(() => { /* The named objects remain available. */ })
    }
    if (L > 24.5 && !loaded.current.desi) {
      loaded.current.desi = true
      void loadDesi().then(rows => {
        if (root.current !== group) return
        const galaxies = new PointCloud(), quasars = new PointCloud()
        const galaxyOffsets: number[] = [], quasarOffsets: number[] = []
        for (let offset = 0; offset < rows.byteLength; offset += DESI_ROW_BYTES) {
          const quasar = rows.getFloat32(offset + 12, true) < 0
          const style = styles[quasar ? 'desi-quasar' : 'desi-galaxy']
          const cloud = quasar ? quasars : galaxies
          const offsets = quasar ? quasarOffsets : galaxyOffsets
          cloud.add(rows.getFloat32(offset, true), rows.getFloat32(offset + 4, true), rows.getFloat32(offset + 8, true),
            style.color, style.size, style.alpha)
          offsets.push(offset)
        }
        attach(buildSeries('desi-galaxy', galaxies, index => desiObject(rows, galaxyOffsets[index]!).id))
        attach(buildSeries('desi-quasar', quasars, index => desiObject(rows, quasarOffsets[index]!).id))
      }).catch(() => { /* The illustrated web remains available. */ })
    }
    for (const layer of series.current) {
      const fade = hiddenFamilies.includes(layer.family) ? 0 : visibility(layer.family, L)
      layer.group.visible = fade > .001
      if (!layer.group.visible) continue
      layer.group.position.set((SUN.x - focusWorld[0]) / unit, (SUN.y - focusWorld[1]) / unit, (SUN.z - focusWorld[2]) / unit)
      layer.group.scale.setScalar(styles[layer.family].unit / unit)
      layer.points.material.uniforms.uFade!.value = fade
      layer.points.material.uniforms.uDpr!.value = dpr
    }
    const visited = visit ? surveyObject(visit.id) : undefined
    const picked = selected ? surveyObject(selected) : undefined
    const object = visited ?? picked
    const position = object?.positionLy
    const fade = visited ? visitWeight : picked && !hiddenFamilies.includes(picked.family) ? visibility(picked.family, L) : 0
    highlight.visible = !!position && fade > .001
    if (highlight.visible && position) {
      highlight.position.set((position[0] * LY + SUN.x - focusWorld[0]) / unit,
        (position[1] * LY + SUN.y - focusWorld[1]) / unit, (position[2] * LY + SUN.z - focusWorld[2]) / unit)
      highlight.material.uniforms.uFade!.value = fade
      highlight.material.uniforms.uDpr!.value = dpr
    }
  }, -.34)

  return <group ref={root}><primitive object={highlight} /></group>
}
