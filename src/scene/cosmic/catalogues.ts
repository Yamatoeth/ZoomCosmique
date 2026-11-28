import { Vector3 } from 'three'
import { LY } from '../../data/cosmos'
import { SUN } from './anchors'

export async function catalogueResponse(file: string) {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${file}`)
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error(`Catalogue indisponible : ${file}`)
  return response
}

export async function loadCatalogue(name: string, stride: number) {
  const response = await catalogueResponse(`${name}.bin`)
  const buffer = await response.arrayBuffer()
  if (!buffer.byteLength || buffer.byteLength > 3_000_000 || buffer.byteLength % (stride * 4) !== 0) {
    throw new Error(`Taille du catalogue invalide : ${name}`)
  }
  const rows = new Float32Array(buffer)
  if (!rows.every(Number.isFinite)) throw new Error(`Catalogue invalide : ${name}`)
  return rows
}

/** Loads on the first nearby frame, keeping the fallback if the request fails. */
export function lazyCatalogue<T>(load: () => Promise<T>) {
  let pending = false
  let data: T | undefined
  return () => {
    if (!pending) {
      pending = true
      void load().then(value => { data = value }).catch(() => { /* Leave the fallback visible. */ })
    }
    return data
  }
}

export const loadStarPositions = lazyCatalogue(async () => {
  const response = await catalogueResponse('etoiles-noms.json')
  const rows = await response.json() as { id: string; position: [number, number, number] }[]
  return new Map(rows.map(({ id, position }) => [id, new Vector3(...position).multiplyScalar(LY).add(SUN)]))
})
