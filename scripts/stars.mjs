import { readFile } from 'node:fs/promises'
import { equatorialDirection, equatorialToScene } from '../src/core/galactic.ts'
import { download } from './download.mjs'
import { writeCatalogue, writeCatalogueFile } from './catalogue-output.mjs'

const hyg = 'https://raw.githubusercontent.com/astronexus/HYG-Database/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/CURRENT/hygdata_v41.csv'
const parsecToLightYears = 3.261563777
const names = {
  70890: ['proxima', 'Proxima du Centaure'], 71683: ['alphacen', 'Alpha du Centaure'],
  32349: ['sirius', 'Sirius'], 37279: ['procyon', 'Procyon'], 91262: ['vega', 'Véga'],
  69673: ['arcturus', 'Arcturus'], 97649: ['altair', 'Altaïr'], 37826: ['pollux', 'Pollux'],
}

export function fields(line) {
  return Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g),
    ([, quoted, plain]) => quoted === undefined ? plain : quoted.replaceAll('""', '"'))
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const gaussian = (wavelength, center, left, right) => Math.exp(-.5 * ((wavelength - center) * (wavelength < center ? left : right)) ** 2)
// Wyman, Sloan & Shirley (2013), analytic approximation to CIE 1931 matching functions.
const spectrum = Array.from({ length: 81 }, (_, i) => {
  const w = 380 + 5 * i
  return [w,
    .362 * gaussian(w, 442, .0624, .0374) + 1.056 * gaussian(w, 599.8, .0264, .0323) - .065 * gaussian(w, 501.1, .049, .0382),
    .821 * gaussian(w, 568.8, .0213, .0247) + .286 * gaussian(w, 530.9, .0613, .0322),
    1.217 * gaussian(w, 437, .0845, .0278) + .681 * gaussian(w, 459, .0385, .0725)]
})

export function starColor(index) {
  if (index === '') return [.83, .88, 1]
  const bv = .92 * clamp(Number(index), -.4, 2.5)
  const temperature = 4600 * (1 / (bv + 1.7) + 1 / (bv + .62))
  let x = 0, y = 0, z = 0
  for (const [w, cx, cy, cz] of spectrum) {
    const radiance = (500 / w) ** 5 / Math.expm1(1.438776877e7 / (w * temperature))
    x += radiance * cx
    y += radiance * cy
    z += radiance * cz
  }
  const rgb = [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z]
  const peak = Math.max(...rgb)
  return rgb.map(value => clamp(value / peak, 0, 1))
}

export async function buildStars() {
  const source = await download(hyg, 'data-raw/hyg/hygdata_v41.csv')
  const [header, ...rows] = (await readFile(source, 'utf8')).trimEnd().split(/\r?\n/)
  const columns = Object.fromEntries(fields(header).map((name, index) => [name, index]))
  const nearby = [], sky = [], selected = []
  for (const row of rows) {
    const f = fields(row)
    if (f[columns.id] === '0') continue // The Sun has its own scene marker.
    const distance = Number(f[columns.dist]) * parsecToLightYears
    const mag = f[columns.mag] ? Number(f[columns.mag]) : Infinity
    if (!(distance > 0 && distance <= 80) && !(mag < 6.5)) continue
    const color = starColor(f[columns.ci])
    if (distance > 0 && distance <= 80) {
      const position = equatorialToScene(...['x', 'y', 'z'].map(key => Number(f[columns[key]]) * parsecToLightYears))
      const absolute = Number(f[columns.absmag])
      const size = clamp(7.5 * 10 ** (-.075 * absolute), 1.1, 9.5)
      nearby.push(...position, ...color, size)
      const alias = names[f[columns.hip]]
      const proper = f[columns.proper]
      if (alias || (proper && mag < 4)) selected.push({
        id: alias?.[0] ?? `hyg-${f[columns.id]}`, name: alias?.[1] ?? proper, position, mag,
      })
    }
    if (mag < 6.5) {
      const direction = equatorialDirection(Number(f[columns.ra]) * 15, Number(f[columns.dec]))
      sky.push(...direction, ...color, clamp(2.65 * 10 ** (-.12 * mag), .68, 5.4))
    }
  }
  if (nearby.length < 2_000 * 7 || sky.length < 8_000 * 7) throw new Error('Catalogue HYG incomplet')
  await writeCatalogue('etoiles-voisines', nearby, 7)
  await writeCatalogue('ciel-hyg', sky, 7)
  await writeCatalogueFile('etoiles-noms.json', JSON.stringify(selected.sort((a, b) => a.mag - b.mag)))
}
