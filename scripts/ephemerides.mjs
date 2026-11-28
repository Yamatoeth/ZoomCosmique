import { readFile } from 'node:fs/promises'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'

const epoch = '2026-11-28 00:00'

async function horizons(name, parameters) {
  const query = new URLSearchParams({ format: 'json', MAKE_EPHEM: "'YES'", TLIST: `'${epoch}'`, CSV_FORMAT: "'YES'", ...parameters })
  const path = await download(`https://ssd.jpl.nasa.gov/api/horizons.api?${query}`, `data-raw/horizons/${name}-2026-11-28.json`)
  const record = JSON.parse(await readFile(path, 'utf8'))
  const data = record.result?.match(/\$\$SOE\s*([^\r\n]+)\s*\$\$EOE/)?.[1]
  if (!data) throw new Error(`Éphéméride Horizons invalide : ${name} (${record.error ?? 'données absentes'})`)
  return data.split(',').slice(2, -1).map(Number)
}

export async function buildEphemerides() {
  const [voyager, sedna] = await Promise.all([
    horizons('voyager-1', { COMMAND: "'-31'", CENTER: "'500@10'", EPHEM_TYPE: "'VECTORS'", REF_PLANE: "'FRAME'", OUT_UNITS: "'KM-S'", VEC_TABLE: "'2'", TIME_TYPE: "'UT'" }),
    horizons('sedna', { COMMAND: "'90377;'", CENTER: "'500@0'", EPHEM_TYPE: "'ELEMENTS'", REF_PLANE: "'ECLIPTIC'", OUT_UNITS: "'AU-D'" }),
  ])
  if (voyager.length !== 6 || sedna.length !== 12 || ![...voyager, ...sedna].every(Number.isFinite)) {
    throw new Error('Champs Horizons inattendus')
  }
  const [eccentricity, , inclination, node, perihelion] = sedna
  const data = {
    voyager: { epoch: '2026-11-28T00:00:00Z', positionKm: voyager.slice(0, 3), velocityKmS: voyager.slice(3) },
    sedna: { eccentricity, inclination, node, perihelion, semimajorAU: sedna[9], aphelionAU: sedna[10] },
  }
  await writeCatalogueFile('ephemerides.json', JSON.stringify(data))
  console.log(`Horizons · Voyager 1 (${Math.round(Math.hypot(...data.voyager.positionKm) / 149597870.7)} UA) et Sedna (${data.sedna.aphelionAU.toFixed(1)} UA à l’aphélie)`)
}
