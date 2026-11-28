import { Box3, Matrix4, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { GroundSubject } from './catalogue'

export function verifyGroundClearance(subjects: GroundSubject[], hiker: Object3D) {
  const hikerVolumes: Box3[] = [], hikerFootprints: Box3[] = []
  const toMeters = new Matrix4(), point = new Vector3()
  hiker.updateWorldMatrix(true, true)
  const hikerSize = subjects.find(s => s.data.visual === 'human')!.data.sizeMeters
  const fromWorld = new Matrix4().makeScale(hikerSize, hikerSize, hikerSize).multiply(hiker.matrixWorld.clone().invert())
  hiker.traverse(child => {
    if (!(child instanceof Mesh)) return
    const vertices = child.geometry.getAttribute('position')
    const box = new Box3()
    toMeters.multiplyMatrices(fromWorld, child.matrixWorld)
    for (let i = 0; i < vertices.count; i++) box.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(toMeters))
    hikerVolumes.push(box)
    if (child.name === 'Semelle') hikerFootprints.push(box)
  })

  const onGround = subjects.filter(s => s.grounded)
  const scale = new Vector3(), position = new Vector3(), identity = new Quaternion()
  for (const globe of [false, true]) {
    const boxes = onGround.map(subject => {
      if (subject.data.visual === 'human') return { volumes: hikerVolumes, footprints: hikerFootprints }
      position.set(subject.x, subject.y + (globe ? subject.sag : 0), subject.z)
      scale.setScalar(subject.data.sizeMeters)
      toMeters.compose(position, globe ? subject.tilt : identity, scale)
      const box = subject.bounds.clone().applyMatrix4(toMeters)
      return { volumes: [box], footprints: [box] }
    })
    for (const [i, a] of boxes.entries()) {
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j]!
        const footprint = a.footprints.some(x => b.footprints.some(y =>
          x.min.x < y.max.x && x.max.x > y.min.x && x.min.z < y.max.z && x.max.z > y.min.z))
        const volume = a.volumes.some(x => b.volumes.some(y => x.intersectsBox(y)))
        if (footprint || volume) console.warn('[Zoom Cosmique] Chevauchement au sol', {
          objets: [onGround[i]!.data.name, onGround[j]!.data.name],
          emprise: footprint, volume, sol: globe ? 'globe' : 'plan',
        })
      }
    }
  }
}
