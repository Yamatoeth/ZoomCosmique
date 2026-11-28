import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, Vector3, type Material, type ShaderMaterial } from 'three'
import { smoothstep } from '../../core/scaleMath'
import { LY, skyPosition } from '../../data/cosmos'
import { deepSky, type DeepSkyObject } from '../../data/deepSky'
import { useScaleStore } from '../../state/useScaleStore'
import { clusterStars } from '../space/smallBodyData'
import { SUN } from './anchors'
import { PointCloud } from './builders'
import { deepSkyModel, familyMarker } from './deepSkyModels'

interface Entry {
  object: DeepSkyObject
  offset: Vector3
  logSize: number
  model: ReturnType<typeof deepSkyModel>
  realStars: boolean
}

const familyOf = (o: DeepSkyObject) => o.family === 'nebula' ? 'nebula' : 'cluster'

function dispose(model: ReturnType<typeof deepSkyModel>) {
  model.group.traverse(o => {
    const drawable = o as Mesh
    if (drawable.geometry) { drawable.geometry.dispose(); (drawable.material as Material).dispose() }
  })
}

/**
 * Nebulae and star clusters at their real places. Each has its own model (in
 * light-years) seen at its scale, mostly during a visit, and a coloured marker
 * that shows it on the map of the Milky Way.
 */
export function DeepSkyLayer() {
  const entries = useMemo<Entry[]>(() => deepSky.map(object => ({
    object, offset: skyPosition(object), logSize: Math.log10(object.diameter * LY), model: deepSkyModel(object), realStars: false,
  })), [])
  const markers = useMemo(() => {
    const cloud = new PointCloud()
    for (const e of entries) cloud.add(e.offset.x / LY, e.offset.y / LY, e.offset.z / LY, familyMarker[e.object.kind]!, 6.5, 1)
    const points = cloud.build('Repères du ciel profond')
    const group = new Group()
    group.add(points)
    return { group, points }
  }, [entries])
  const root = useMemo(() => {
    const group = new Group()
    group.name = 'Ciel profond'
    for (const e of entries) group.add(e.model.group)
    return group
  }, [entries])
  useEffect(() => () => { entries.forEach(e => dispose(e.model)); markers.points.geometry.dispose() }, [entries, markers])

  useFrame(({ gl }) => {
    const { L, focusWorld, hiddenFamilies, visit, visitWeight } = useScaleStore.getState()
    const unit = 10 ** L, dpr = gl.getPixelRatio()
    // Swap in the real member stars of the open clusters once they are loaded.
    const real = clusterStars()
    for (const e of entries) {
      if (real && !e.realStars && e.object.family === 'cluster' && e.object.kind === 'open' && real[e.object.id]) {
        root.remove(e.model.group)
        dispose(e.model)
        e.model = deepSkyModel(e.object, real[e.object.id])
        root.add(e.model.group)
        e.realStars = true
      }
      const hidden = hiddenFamilies.includes(familyOf(e.object))
      const visited = visit?.id === e.object.id ? visitWeight : 0
      // Shown from a little below its own scale up to the scale of the whole galaxy.
      const fade = hidden ? 0 : Math.max(visited, smoothstep((L - (e.logSize - 1.4)) / .5) * (1 - smoothstep((L - 22.2) / .7)))
      e.model.group.visible = fade > .002
      if (!e.model.group.visible) continue
      e.model.group.position.set(
        (SUN.x + e.offset.x - focusWorld[0]) / unit, (SUN.y + e.offset.y - focusWorld[1]) / unit, (SUN.z + e.offset.z - focusWorld[2]) / unit)
      e.model.group.scale.setScalar(LY / unit)
      for (const mesh of e.model.meshes) (mesh.material as ShaderMaterial).uniforms.uFade!.value = fade
      if (e.model.points) {
        const uniforms = (e.model.points.material as ShaderMaterial).uniforms
        uniforms.uFade!.value = fade
        uniforms.uDpr!.value = dpr
      }
    }
    // Markers on the galactic map: they fade once an object is large enough to be seen itself.
    const markerFade = smoothstep((L - 18.1) / .5) * (1 - smoothstep((L - 22.4) / .6))
    markers.group.visible = markerFade > 0
    if (markers.group.visible) {
      markers.group.position.set((SUN.x - focusWorld[0]) / unit, (SUN.y - focusWorld[1]) / unit, (SUN.z - focusWorld[2]) / unit)
      markers.group.scale.setScalar(LY / unit)
      const uniforms = (markers.points.material as ShaderMaterial).uniforms
      const allHidden = hiddenFamilies.includes('nebula') && hiddenFamilies.includes('cluster')
      uniforms.uFade!.value = allHidden ? 0 : markerFade * .85
      uniforms.uDpr!.value = dpr
    }
  })

  return <>
    <primitive object={root} />
    <primitive object={markers.group} />
  </>
}
