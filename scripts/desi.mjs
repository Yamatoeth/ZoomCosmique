import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { cosmicDistances } from '../src/core/cosmology.ts'
import { equatorialDirection } from '../src/core/galactic.ts'
import { writeCatalogueFile } from './catalogue-output.mjs'

const root = 'https://data.desi.lbl.gov/public/dr1/survey/catalogs/dr1/LSS/iron/LSScats/v1.5'
const tracers = [['QSO', 16_000, 9_000], ['BGS_BRIGHT-21.5', 12_000, 5_000],
  ['LRG', 21_000, 11_000], ['ELG_LOPnotqso', 30_000, 15_000]]
const blockCount = 32
const rowsPerBlock = 1200
const recordBytes = 24

async function range(file, start, end) {
  const path = `data-raw/desi/${file}-${start}-${end}.part.fits`
  const cached = await readFile(path).catch(() => null)
  if (cached?.length === end - start + 1) return cached
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(`${root}/${file}`, {
        headers: { Range: `bytes=${start}-${end}` }, signal: AbortSignal.timeout(25_000),
      })
      const expected = `bytes ${start}-${end}/`
      if (response.status !== 206 || !response.headers.get('content-range')?.startsWith(expected)) {
        await response.body?.cancel()
        throw new Error(`Plage FITS indisponible (HTTP ${response.status}) : ${file}`)
      }
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.length !== end - start + 1) throw new Error(`Plage FITS tronquée : ${file}`)
      await writeFile(path, bytes)
      return bytes
    } catch (error) {
      if (attempt === 2) throw error
    }
  }
}

function fitsTable(header) {
  const keywords = new Map()
  let offset = 2880 // The primary HDU in these releases has no data.
  for (; offset < header.length; offset += 80) {
    const card = header.toString('ascii', offset, offset + 80)
    const key = card.slice(0, 8).trim()
    if (key === 'END') break
    if (card[8] === '=') keywords.set(key, card.slice(10).split('/')[0].trim().replace(/'/g, '').trim())
  }
  const stride = Number(keywords.get('NAXIS1')), count = Number(keywords.get('NAXIS2'))
  const widths = { A: 1, L: 1, B: 1, I: 2, J: 4, K: 8, E: 4, D: 8 }
  const columns = new Map()
  let size = 0
  for (let i = 1; i <= Number(keywords.get('TFIELDS')); i++) {
    const [, repeat, type] = keywords.get(`TFORM${i}`).match(/^(\d*)([A-Z])$/)
    columns.set(keywords.get(`TTYPE${i}`), { offset: size, type })
    size += Number(repeat || 1) * widths[type]
  }
  const [id, ra, dec, z] = ['TARGETID', 'RA', 'DEC', 'Z'].map(key => columns.get(key))
  if (offset >= header.length || stride !== size || !count || id?.type !== 'K' ||
      [ra, dec, z].some(column => column?.type !== 'D' && column?.type !== 'E')) {
    throw new Error('Colonnes FITS DESI inattendues')
  }
  return { base: Math.ceil((offset + 80) / 2880) * 2880, stride, count, id, ra, dec, z }
}

function rank(id) {
  let x = Number(id & 0xffffffffn)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return (x ^ (x >>> 16)) >>> 0
}

async function sample(file) {
  const table = fitsTable(await range(file, 0, 11519))
  const { base, stride, count, id, ra, dec, z } = table
  const batches = []
  for (let b = 0; b < blockCount; b += 4) {
    batches.push(...await Promise.all(Array.from({ length: 4 }, (_, i) => {
      const block = b + i
      const first = Math.floor((block + .5) * (count - rowsPerBlock) / blockCount)
      const start = base + first * stride
      return range(file, start, start + rowsPerBlock * stride - 1)
    })))
  }
  const rows = []
  for (const batch of batches) {
    for (let row = 0; row < batch.length; row += stride) {
      const target = batch.readBigUInt64BE(row + id.offset)
      const read = column => column.type === 'D' ? batch.readDoubleBE(row + column.offset) : batch.readFloatBE(row + column.offset)
      const redshift = read(z), raDeg = read(ra), decDeg = read(dec)
      if (target > 0n && redshift > .001 && redshift < 7 && raDeg >= 0 && raDeg < 360 && Math.abs(decDeg) <= 90) {
        rows.push({ target, redshift, raDeg, decDeg, rank: rank(target) })
      }
    }
  }
  return rows.sort((a, b) => a.rank - b.rank)
}

export async function buildDesi() {
  await mkdir('data-raw/desi', { recursive: true })
  const buffer = Buffer.alloc(119_000 * recordBytes)
  const seen = new Set()
  const summary = { galaxies: 0, quasars: 0 }
  for (const [tracer, north, south] of tracers) {
    const samples = await Promise.all(['NGC', 'SGC'].map(cap => sample(`${tracer}_${cap}_clustering.dat.fits`)))
    for (const [index, limit] of [north, south].entries()) {
      let used = 0
      for (const { target, redshift, raDeg, decDeg } of samples[index]) {
        if (seen.has(target)) continue
        const offset = seen.size * recordBytes
        seen.add(target)
        const r = cosmicDistances(redshift).distanceLy / 1e6
        const [x, y, z] = equatorialDirection(raDeg, decDeg).map(value => value * r)
        buffer.writeFloatLE(x, offset)
        buffer.writeFloatLE(y, offset + 4)
        buffer.writeFloatLE(z, offset + 8)
        buffer.writeFloatLE(tracer === 'QSO' ? -redshift : redshift, offset + 12)
        buffer.writeBigUInt64LE(target, offset + 16)
        if (++used === limit) break
      }
      if (used !== limit) throw new Error(`Échantillon DESI incomplet : ${tracer}, zone ${index}`)
      summary[tracer === 'QSO' ? 'quasars' : 'galaxies'] += used
    }
    console.log(`DESI ${tracer} : ${north + south} sources`)
  }
  await writeCatalogueFile('desi-dr1.bin', buffer.subarray(0, seen.size * recordBytes))
  console.log(summary)
}
