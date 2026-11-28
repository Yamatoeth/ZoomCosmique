import { readFile } from 'node:fs/promises'
import { smallBodies } from '../src/data/smallBodies.ts'
import { download } from './download.mjs'
import { writeCatalogueFile } from './catalogue-output.mjs'

/** Osculating heliocentric elements from the JPL Small-Body Database API. */
async function elements(body) {
  const query = new URLSearchParams({ sstr: body.sbdb, 'full-prec': 'true', 'phys-par': 'true' })
  const file = `data-raw/sbdb/${body.id}.json`
  const record = JSON.parse(await readFile(await download(`https://ssd-api.jpl.nasa.gov/sbdb.api?${query}`, file), 'utf8'))
  if (!record.orbit) throw new Error(`SBDB : orbite absente pour ${body.name} (${record.message ?? 'réponse inattendue'})`)
  const value = name => Number(record.orbit.elements.find(element => element.name === name)?.value)
  const diameter = Number(record.phys_par?.find(parameter => parameter.name === 'diameter')?.value)
  const orbit = {
    epoch: Number(record.orbit.epoch), e: value('e'), a: value('a'), i: value('i'),
    om: value('om'), w: value('w'), ma: value('ma'), n: value('n'),
    ...(Number.isFinite(diameter) ? { diameterKm: diameter } : {}),
  }
  if (![orbit.epoch, orbit.e, orbit.a, orbit.i, orbit.om, orbit.w, orbit.ma, orbit.n].every(Number.isFinite)) {
    throw new Error(`SBDB : éléments incomplets pour ${body.name}`)
  }
  return [body.id, orbit]
}

export async function buildSmallBodies() {
  const entries = []
  for (const body of smallBodies) entries.push(await elements(body))
  await writeCatalogueFile('petits-corps.json', JSON.stringify(Object.fromEntries(entries)))
  console.log(`JPL SBDB · ${entries.length} petits corps`)
}
