import { readFile } from 'node:fs/promises'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'

/**
 * Confirmed exoplanets, grouped by host star, from the NASA Exoplanet Archive
 * (Planetary Systems Composite Parameters table, one row per planet).
 */
const columns = ['pl_name', 'hostname', 'ra', 'dec', 'sy_dist', 'st_spectype', 'st_teff', 'sy_snum',
  'pl_rade', 'pl_bmasse', 'pl_orbper', 'pl_orbsmax', 'pl_eqt', 'disc_year', 'discoverymethod']
const query = `select ${columns.join(',')} from pscomppars`
const url = `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=${encodeURIComponent(query)}&format=json`

const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null
const round = (value, digits) => value === null ? null : Number(value.toPrecision(digits))

export async function buildExoplanets() {
  const path = await download(url, 'data-raw/exoplanets/pscomppars.json')
  const rows = JSON.parse(await readFile(path, 'utf8'))
  if (!Array.isArray(rows) || rows.length < 5000) throw new Error('Catalogue d’exoplanètes incomplet')
  const methods = []
  const systems = new Map()
  for (const row of rows) {
    const ra = number(row.ra), dec = number(row.dec)
    if (!row.pl_name || !row.hostname || ra === null || dec === null || Math.abs(dec) > 90) continue
    let method = methods.indexOf(row.discoverymethod)
    if (method === -1) method = methods.push(row.discoverymethod) - 1
    const host = systems.get(row.hostname) ?? {
      // [host, ra, dec, distance (pc), spectral type, effective temperature (K), number of stars, planets]
      row: [row.hostname, round(ra, 8), round(dec, 8), round(number(row.sy_dist), 5), row.st_spectype || null,
        round(number(row.st_teff), 4), number(row.sy_snum), []],
    }
    // [name, radius (Earth radii), mass (Earth masses), period (days), semi-major axis (AU), equilibrium temperature (K), year, method]
    host.row[7].push([row.pl_name, round(number(row.pl_rade), 4), round(number(row.pl_bmasse), 4), round(number(row.pl_orbper), 6),
      round(number(row.pl_orbsmax), 5), round(number(row.pl_eqt), 4), number(row.disc_year), method])
    systems.set(row.hostname, host)
  }
  const list = [...systems.values()].map(system => system.row).sort((a, b) => a[0].localeCompare(b[0], 'en'))
  for (const system of list) system[7].sort((a, b) => (a[3] ?? Infinity) - (b[3] ?? Infinity))
  await writeCatalogueFile('exoplanetes.json', JSON.stringify({ methods, systems: list }))
  const planets = list.reduce((sum, system) => sum + system[7].length, 0)
  console.log(`NASA Exoplanet Archive · ${planets} planètes dans ${list.length} systèmes (${list.filter(s => s[3]).length} avec distance)`)
}
