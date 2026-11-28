import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { equatorialDirection } from '../src/core/galactic.ts'
import { download } from './download.mjs'
import { writeCatalogue } from './catalogue-output.mjs'

// HEASARC’s public-domain copy of table 3 of Huchra et al. (2012), also J/ApJS/199/26 at CDS.
const source = 'https://heasarc.gsfc.nasa.gov/FTP/heasarc/dbase/tdat_files/heasarc_twomassrsc.tdat.gz'

export async function buildGalaxies() {
  const path = await download(source, 'data-raw/2mrs/heasarc_twomassrsc.tdat.gz')
  const text = gunzipSync(await readFile(path)).toString()
  const [header, body] = text.split('<DATA>')
  const columns = header.match(/^line\[1\] = (.+)$/m)?.[1].trim().split(/\s+/) ?? []
  const [raIndex, decIndex, velocityIndex, magIndex] = ['ra', 'dec', 'radial_velocity', 'ks_mag_0'].map(name => columns.indexOf(name))
  if (!body || [raIndex, decIndex, velocityIndex, magIndex].includes(-1)) throw new Error('Format 2MRS inattendu')
  const values = []
  const hubble = 70 // km/s/Mpc
  const megaparsecToMillionLightYears = 3.261563777
  for (const row of body.split('<END>')[0].trim().split(/\r?\n/)) {
    const fields = row.split('|')
    const velocity = Number(fields[velocityIndex])
    if (!Number.isFinite(velocity) || velocity < 500) continue
    const distance = velocity / hubble * megaparsecToMillionLightYears
    const position = equatorialDirection(Number(fields[raIndex]), Number(fields[decIndex]))
    const magnitude = fields[magIndex] ? Number(fields[magIndex]) : 11.75
    values.push(...position.map(value => value * distance), magnitude)
  }
  if (values.length < 40_000 * 4) throw new Error('Catalogue 2MRS incomplet')
  await writeCatalogue('galaxies-2mrs', values, 4)
}
