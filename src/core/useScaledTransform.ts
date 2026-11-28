import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Material, Object3D } from 'three'
import { sceneCoordinate, visibility, type WorldPoint } from './scaleMath'
import { useScaleStore } from '../state/useScaleStore'

export function useScaledTransform(mesh: RefObject<Object3D>, materials: readonly Material[],
  position: WorldPoint, sizeMeters: number, extraFade?: (L: number) => number) {
  const logSize = Math.log10(sizeMeters)
  useFrame(() => {
    if (!mesh.current) return
    const { L, focusWorld } = useScaleStore.getState()
    const opacity = visibility(logSize, L) * (extraFade?.(L) ?? 1)
    mesh.current.visible = opacity > 0
    if (!mesh.current.visible) return
    const unit = 10 ** L
    mesh.current.position.set(
      sceneCoordinate(position[0], focusWorld[0], unit),
      sceneCoordinate(position[1], focusWorld[1], unit),
      sceneCoordinate(position[2], focusWorld[2], unit),
    )
    mesh.current.scale.setScalar(sizeMeters / unit)
    for (const material of materials) {
      material.opacity = opacity
      material.depthWrite = opacity >= .35
    }
  })
}
