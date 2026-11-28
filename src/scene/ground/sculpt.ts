import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'

type Triple = [number, number, number]
const up = new Vector3(0, 1, 0)

// A palette and unit primitives are local to each sculpture.
export class Sculpt {
  readonly group = new Group()
  private readonly palette = new Map<string, MeshStandardMaterial>()
  private readonly sphere = new SphereGeometry(1, 28, 18)
  private readonly block = new BoxGeometry(1, 1, 1)

  mesh(color: string, geometry: BufferGeometry, center: Triple = [0, 0, 0], rotation: Triple = [0, 0, 0]) {
    let material = this.palette.get(color)
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: .73 })
      this.palette.set(color, material)
    }
    const mesh = new Mesh(geometry, material)
    mesh.position.set(...center)
    mesh.rotation.set(...rotation)
    this.group.add(mesh)
    return mesh
  }

  ellipsoid(color: string, center: Triple, radii: Triple, rotation?: Triple) {
    const result = this.mesh(color, this.sphere, center, rotation)
    result.scale.set(...radii)
    return result
  }

  box(color: string, center: Triple, size: Triple, rotation?: Triple) {
    const result = this.mesh(color, this.block, center, rotation)
    result.scale.set(...size)
    return result
  }

  beam(color: string, from: Triple, to: Triple, rBottom: number, rTop = rBottom, segments = 12) {
    const axis = new Vector3(...to).sub(new Vector3(...from))
    const result = this.mesh(color, new CylinderGeometry(rTop, rBottom, axis.length(), segments))
    result.position.set(...from).addScaledVector(axis, .5)
    result.quaternion.setFromUnitVectors(up, axis.normalize())
    return result
  }
}
