import { readFile } from 'node:fs/promises'
import { equatorialToScene } from '../src/core/galactic.ts'
import { clusters } from '../src/data/deepSky.ts'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'
import { fields, starColor } from './stars.mjs'

const hyg = 'https://raw.githubusercontent.com/astronexus/HYG-Database/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/CURRENT/hygdata_v41.csv'
const parsecToLightYears = 3.261563777
const radians = Math.PI / 180

/**
 * Members of the nearby open clusters taken from the HYG catalogue: selected by
 * direction, distance and common proper motion (mas/yr, Gaia DR2 cluster means).
 * The Hyades are close enough for their Hipparcos distances to give a real 3D
 * shape. For the Pleiades and Praesepe, directions are real but depth errors
 * would stretch the cluster along the line of sight, so depths are compressed.
 */
const selection = {
  pleiades: { radiusDeg: 3.2, pmra: 20, pmdec: -45.5, tolerance: 7, near: 100, far: 200, depth: .25 },
  hyades: { radiusDeg: 12, pmra: 101, pmdec: -28, tolerance: 45, near: 30, far: 65, depth: 1 },
  praesepe: { radiusDeg: 1.8, pmra: -36, pmdec: -12.9, tolerance: 7, near: 130, far: 250, depth: .25 },
}

function unit(raDeg, decDeg) {
  const a = raDeg * radians, d = decDeg * radians
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]
}

export async function buildClusters() {
  const source = await download(hyg, 'data-raw/hyg/hygdata_v41.csv')
  const [header, ...rows] = (await readFile(source, 'utf8')).trimEnd().split(/\r?\n/)
  const columns = Object.fromEntries(fields(header).map((name, index) => [name, index]))
  // Parse the catalogue once; keep only stars that could belong to a nearby cluster.
  const stars = []
  for (const row of rows) {
    const f = fields(row)
    const distance = Number(f[columns.dist])
    if (!(distance >= 30 && distance <= 250)) continue
    stars.push({ distance, ra: Number(f[columns.ra]), dec: Number(f[columns.dec]), pmra: Number(f[columns.pmra]),
      pmdec: Number(f[columns.pmdec]), ci: f[columns.ci], absmag: Number(f[columns.absmag]) })
  }
  const output = {}
  for (const cluster of clusters.filter(c => c.kind === 'open')) {
    const rule = selection[cluster.id]
    if (!rule) continue
    const center = unit(cluster.ra, cluster.dec)
    const centerPc = cluster.distance / parsecToLightYears
    const cos = Math.cos(rule.radiusDeg * radians)
    const members = []
    for (const star of stars) {
      if (!(star.distance >= rule.near && star.distance <= rule.far)) continue
      const direction = unit(star.ra * 15, star.dec)
      if (direction[0] * center[0] + direction[1] * center[1] + direction[2] * center[2] < cos) continue
      if (Math.hypot(star.pmra - rule.pmra, star.pmdec - rule.pmdec) > rule.tolerance) continue
      members.push({ direction, distance: star.distance, color: starColor(star.ci), absmag: star.absmag })
    }
    const sorted = members.map(m => m.distance).sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)] ?? centerPc
    const centerScene = equatorialToScene(...center.map(c => c * centerPc * parsecToLightYears))
    output[cluster.id] = members.map(({ direction, distance, color, absmag }) => {
      const depth = centerPc + (distance - median) * rule.depth
      const p = equatorialToScene(...direction.map(c => c * depth * parsecToLightYears))
      const size = Math.min(13, Math.max(2.2, 8.5 - .75 * (Number.isFinite(absmag) ? absmag : 6)))
      return [...p.map((v, i) => +(v - centerScene[i]).toFixed(3)), ...color.map(c => +c.toFixed(3)), +size.toFixed(2)]
    })
    console.log(`HYG · ${cluster.name} · ${members.length} étoiles membres`)
  }
  await writeCatalogueFile('amas-etoiles.json', JSON.stringify(output))
}
