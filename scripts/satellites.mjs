import { readFile } from 'node:fs/promises'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'

/**
 * Orbits of the major moons (osculating elements around their planet, ecliptic J2000)
 * and state vectors of the spacecraft leaving the Solar System, from JPL Horizons.
 */
const epoch = '2026-11-28 00:00'
const epochJd = 2461372.5

// [id in the site, Horizons body, planet centre]
const moons = [
  ['lune', '301', '399'],
  ['phobos', '401', '499'], ['deimos', '402', '499'],
  ['io', '501', '599'], ['europa', '502', '599'], ['ganymede', '503', '599'], ['callisto', '504', '599'],
  ['amalthea', '505', '599'], ['thebe', '514', '599'], ['himalia', '506', '599'],
  ['mimas', '601', '699'], ['enceladus', '602', '699'], ['tethys', '603', '699'], ['dione', '604', '699'],
  ['rhea', '605', '699'], ['titan', '606', '699'], ['hyperion', '607', '699'], ['iapetus', '608', '699'], ['phoebe', '609', '699'],
  ['janus', '610', '699'], ['epimetheus', '611', '699'], ['prometheus', '616', '699'], ['pandora', '617', '699'],
  ['miranda', '705', '799'], ['ariel', '701', '799'], ['umbriel', '702', '799'], ['titania', '703', '799'], ['oberon', '704', '799'],
  ['triton', '801', '899'], ['nereid', '802', '899'], ['proteus', '808', '899'],
  ['larissa', '807', '899'], ['galatea', '806', '899'], ['despina', '805', '899'],
  ['charon', '901', '999'],
  // Pluto's small moons circle the Pluto–Charon barycentre, not Pluto itself.
  ['nix', '902', '9'], ['hydra', '903', '9'], ['kerberos', '904', '9'], ['styx', '905', '9'],
]

// [id in the site, Horizons spacecraft]
const probes = [['voyager-2', '-32'], ['pioneer-10', '-23'], ['pioneer-11', '-24'], ['new-horizons', '-98']]

async function horizons(name, parameters) {
  const query = new URLSearchParams({ format: 'json', MAKE_EPHEM: "'YES'", TLIST: `'${epoch}'`, CSV_FORMAT: "'YES'", ...parameters })
  const path = await download(`https://ssd.jpl.nasa.gov/api/horizons.api?${query}`, `data-raw/horizons/${name}-2026-11-28.json`)
  const record = JSON.parse(await readFile(path, 'utf8'))
  const data = record.result?.match(/\$\$SOE\s*([^\r\n]+)\s*\$\$EOE/)?.[1]
  if (!data) throw new Error(`Éphéméride Horizons invalide : ${name} (${record.error ?? 'données absentes'})`)
  const values = data.split(',').slice(2, -1).map(Number)
  if (!values.every(Number.isFinite)) throw new Error(`Champs Horizons inattendus : ${name}`)
  return values
}

const round = (value, digits) => Number(value.toPrecision(digits))

export async function buildSatellites() {
  const moonOrbits = {}
  // Sequential requests: Horizons limits concurrent queries.
  for (const [id, body, centre] of moons) {
    const [e, , i, om, w, , nPerSecond, ma, , a] = await horizons(`moon-${id}`, {
      COMMAND: `'${body}'`, CENTER: `'500@${centre}'`, EPHEM_TYPE: "'ELEMENTS'", REF_PLANE: "'ECLIPTIC'", OUT_UNITS: "'KM-S'",
    })
    if (!(e >= 0 && e < 1 && a > 0)) throw new Error(`Orbite inattendue : ${id}`)
    moonOrbits[id] = { epoch: epochJd, aKm: round(a, 7), e: round(e, 6), i: round(i, 7), om: round(om, 7), w: round(w, 7),
      ma: round(ma, 7), n: round(nPerSecond * 86400, 9) }
  }
  const probeStates = {}
  for (const [id, body] of probes) {
    const vector = await horizons(`probe-${id}`, {
      COMMAND: `'${body}'`, CENTER: "'500@10'", EPHEM_TYPE: "'VECTORS'", REF_PLANE: "'FRAME'", OUT_UNITS: "'KM-S'", VEC_TABLE: "'2'", TIME_TYPE: "'UT'",
    })
    if (vector.length !== 6) throw new Error(`Vecteur inattendu : ${id}`)
    probeStates[id] = { epoch: '2026-11-28T00:00:00Z', positionKm: vector.slice(0, 3), velocityKmS: vector.slice(3) }
  }
  await writeCatalogueFile('satellites.json', JSON.stringify({ moons: moonOrbits, probes: probeStates }))
  const au = state => Math.round(Math.hypot(...state.positionKm) / 149597870.7)
  console.log(`Horizons · ${moons.length} satellites, sondes : ${probes.map(([id]) => `${id} ${au(probeStates[id])} UA`).join(', ')}`)
}
