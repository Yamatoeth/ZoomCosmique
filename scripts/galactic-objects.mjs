import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'

const atnf = 'https://heasarc.gsfc.nasa.gov/FTP/heasarc/dbase/tdat_files/heasarc_atnfpulsar.tdat.gz'
const snrcat = 'https://snrcat.physics.umanitoba.ca/SNRdownload.php?table=SNR'
const round = (value, places) => Number(value.toFixed(places))
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null

function pulsars(text) {
  const [header, body] = text.split('<DATA>')
  const fields = header.match(/^line\[1\] = (.+)$/m)?.[1].trim().split(/\s+/) ?? []
  const indices = ['name', 'alt_name', 'ra', 'dec', 'distance', 'period'].map(name => fields.indexOf(name))
  if (!body || indices.includes(-1)) throw new Error('Format ATNF inattendu')
  const rows = []
  for (const line of body.split('<END>')[0].trim().split(/\r?\n/)) {
    const row = line.split('|')
    const [name, alt, ra, dec, distance, period] = indices.map(index => row[index]?.trim() ?? '')
    const coords = [ra, dec].map(Number)
    if (!/^PSR [BJ]\d/.test(name) || name === 'PSR J0534+2200' || !ra || !dec ||
        !coords.every(Number.isFinite) || Math.abs(coords[1]) > 90) continue
    rows.push([name, alt, ...coords.map(value => round(value, 5)), positive(distance), positive(period)])
  }
  return rows.sort((a, b) => a[0].localeCompare(b[0], 'en'))
}

function sexagesimal(value, multiplier = 1) {
  if (!/^[+-]?\d+:\d+:\d+(?:\.\d+)?$/.test(value)) return NaN
  const [hours, minutes, seconds] = value.split(':').map(Number)
  return round((Math.abs(hours) + minutes / 60 + seconds / 3600) * multiplier * (value.startsWith('-') ? -1 : 1), 5)
}

function remnants(text) {
  const csvRow = line => (line.match(/("(?:[^"]|"")*"|[^;]*)(;|$)/g) ?? []).map(cell =>
    cell.replace(/;$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim())
  const lines = text.split(/\r?\n/)
  const start = lines.findIndex(line => line.startsWith('G;id_uncertain;'))
  const fields = csvRow(lines[start] ?? '')
  const indices = ['G', 'id_uncertain', 'id_alt', 'distance_min (kpc)', 'distance_max (kpc)', 'size_coarse (arcmin)',
    'J2000_ra (hh:mm:ss)', 'J2000_dec (dd:mm:ss)'].map(name => fields.indexOf(name))
  if (indices.includes(-1)) throw new Error('Format SNRcat inattendu')
  const existing = new Set(['G074.0-08.5', 'G184.6-05.8', 'G263.9-03.3'])
  const rows = []
  for (const line of lines.slice(start + 1)) {
    const row = csvRow(line)
    const [name, candidate, aliases, min, max, angular, ra, dec] = indices.map(index => row[index] ?? '')
    const coords = [sexagesimal(ra, 15), sexagesimal(dec)]
    if (!/^G\d{3}\.\d[+-]\d{2}\.\d$/.test(name) || candidate || existing.has(name) ||
        !coords.every(Number.isFinite) || Math.abs(coords[1]) > 90) continue
    const names = aliases.split(',').map(alias => alias.trim()).filter(alias => alias && !/\b(?:contain|near|part of)\b/i.test(alias))
    rows.push([name, names, ...coords, positive(min), positive(max), positive(angular)])
  }
  return rows
}

export async function buildGalacticObjects() {
  const [atnfPath, snrPath] = await Promise.all([
    download(atnf, 'data-raw/galactic/atnf.tdat.gz'),
    download(snrcat, 'data-raw/galactic/snrcat.csv'),
  ])
  const psr = pulsars(gunzipSync(await readFile(atnfPath)).toString())
  const snr = remnants(await readFile(snrPath, 'utf8'))
  if (psr.length < 2000 || snr.length < 150) throw new Error('Catalogues galactiques incomplets')
  await writeCatalogueFile('objets-galactiques.json', JSON.stringify({ pulsars: psr, remnants: snr }))
  console.log(`Voie lactée : ${psr.length} pulsars (${psr.filter(row => row[4]).length} en 3D), ${snr.length} vestiges (${snr.filter(row => row[4] && row[5]).length} en 3D)`)
}
