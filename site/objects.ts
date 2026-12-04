import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { atlas, atlasFamilies, objectPageSlug, type AtlasEntry } from '../src/data/atlas.ts'
import { planetElements, J2000 } from '../src/core/kepler.ts'
import { visitablePlanets } from '../src/core/solarPositions.ts'
import { discoveries } from '../src/data/discoveries.ts'
import { moons, parentNames, type MoonOrbit } from '../src/data/moons.ts'
import { smallBodies, type SmallBodyOrbit } from '../src/data/smallBodies.ts'
import { planetsOfStar, systemDocuments, systemPages, systemPaths } from './exoplanets.ts'
import { LY } from '../src/data/cosmos.ts'
import { objects } from '../src/data/objects.ts'
import { observationPhotos, photoRights } from '../src/data/observationPhotos.ts'
import { formatLength, formatYears } from '../src/core/units.ts'
import { name, shareImage } from './guides.ts'
import { absolute, breadcrumbSchema, escape, metadata, page, siteId, website, type Crumb } from './html.ts'

/**
 * One static, indexable page per curated atlas entry, at /objects/<id>/, plus an index.
 * Each page links back into the explorer with /?object=<id>.
 */

const familyName = (family: AtlasEntry['family']) => atlasFamilies.find(f => f.id === family)?.name.split(' · ')[0] ?? 'Object'
const objectPath = (id: string) => `/objects/${objectPageSlug(id)}/`
const explorerLink = (id: string) => `/?object=${encodeURIComponent(id)}`
const lightYears = (ly: number) => formatLength(ly * LY).replace(/ ly$/, ' light-years')
const decimal = (value: number, digits = 3) => value.toLocaleString('en-US', { maximumSignificantDigits: digits })
const json = <T>(file: string) => JSON.parse(readFileSync(resolve('public/data', file), 'utf8')) as T
const moonOrbits = json<{ moons: Record<string, MoonOrbit> }>('satellites.json').moons
const smallBodyOrbits = json<Record<string, SmallBodyOrbit>>('petits-corps.json')
const AU_KM = 149_597_870.7
const LIGHT_SECONDS_PER_AU = 499.005
/** Voyager 1's speed relative to the Sun, in km/s, and a light-year in km. */
const VOYAGER_SPEED = 17, LY_KM = 9.4607e12, YEAR_S = 31_557_600

/** The name as it reads inside a sentence: “the Moon”, “the Andromeda Galaxy”. */
function subject(name: string) {
  return /^(Moon|Sun|Milky Way)$/.test(name) || /(Galaxy|Nebula|Cluster|Cloud|Telescope|Supercluster|Group|Belt|Clouds)$/.test(name) ? `the ${name}` : name
}
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

function duration(days: number) {
  if (days < 2) return `${decimal(days * 24)} hours`
  if (days > 730) return `${decimal(days / 365.25)} years`
  return `${decimal(days)} days`
}
function lightTime(seconds: number) {
  if (seconds < 120) return `${decimal(seconds, 2)} seconds`
  if (seconds < 7200) return `${decimal(seconds / 60, 2)} minutes`
  return `${decimal(seconds / 3600, 2)} hours`
}

/** Orbit rows from JPL data, for moons, planets and small bodies. */
function orbit(entry: AtlasEntry): { rows: [string, string][]; text: string; source: string } | null {
  const moon = moons.find(m => m.id === entry.id)
  const moonOrbit = moon && moonOrbits[moon.id]
  if (moon && moonOrbit) {
    const parent = parentNames[moon.parent]
    const retrograde = moonOrbit.i > 90
    return {
      rows: [
        [`Average distance from ${parent}`, `${Math.round(moonOrbit.aKm).toLocaleString('en-US')} km`],
        ['Orbital period', duration(360 / moonOrbit.n)],
        ['Eccentricity', decimal(moonOrbit.e, 2)],
        ['Inclination to the ecliptic', `${decimal(moonOrbit.i, 3)}°`],
      ],
      text: `${capital(subject(entry.name))} circles ${moon.parent === 'terre' ? 'Earth' : parent} once every ${duration(360 / moonOrbit.n)}${retrograde ? ', in the direction opposite to the planet’s rotation (a retrograde orbit)' : ''}. Light from ${subject(entry.name)} would reach ${moon.parent === 'terre' ? 'Earth' : parent} in ${lightTime(moonOrbit.aKm / 299_792.458)}.`,
      source: 'Osculating elements from JPL Horizons at the epoch November 28, 2026, relative to the planet’s centre.',
    }
  }
  const planet = (visitablePlanets as readonly string[]).includes(entry.id)
  const body = smallBodies.find(b => b.id === entry.id)
  const elements = planet ? planetElements(entry.id, J2000) : body && smallBodyOrbits[body.id]
  if (!elements) return null
  const { a, e, i } = elements
  const periodDays = planet ? 365.25 * a ** 1.5 : 360 / (elements as SmallBodyOrbit).n
  return {
    rows: [
      ['Average distance from the Sun', `${decimal(a)} AU (${decimal(a * AU_KM / 1e6)} million km)`],
      ['Closest and farthest', `${decimal(a * (1 - e))} to ${decimal(a * (1 + e))} AU`],
      ['Orbital period', duration(periodDays)],
      ['Inclination to the ecliptic', Math.abs(i) < .01 ? '0° (Earth’s orbit defines the ecliptic)' : `${decimal(i, 3)}°`],
    ],
    text: `Sunlight takes about ${lightTime(a * LIGHT_SECONDS_PER_AU)} to reach ${subject(entry.name)}, on average. ${e > .5 ? `Its elongated orbit (eccentricity ${decimal(e, 2)}) carries it ${decimal((1 + e) / (1 - e), 2)} times farther from the Sun at its most distant than at its closest.` : ''}`.trim(),
    source: planet ? 'Keplerian elements from E. M. Standish (JPL), at the J2000 epoch.' : 'Orbital elements from the JPL Small-Body Database.',
  }
}

const references: readonly [id: string, phrase: string][] = [
  ['atome', 'a hydrogen atom'], ['globule', 'a red blood cell'], ['fourmi', 'an ant'], ['humain', 'a person'],
  ['eiffel', 'the Eiffel Tower'], ['everest', 'Mount Everest'], ['lune', 'the Moon'], ['terre', 'Earth'], ['jupiter', 'Jupiter'], ['soleil', 'the Sun'],
  ['heliosphere', 'the heliosphere'], ['voielactee', 'the Milky Way'], ['univers', 'the observable universe'],
]
const ladder = references.map(([id, phrase]) => ({ id, phrase, size: objects.find(o => o.id === id)!.sizeMeters }))
const times = (ratio: number) => ratio < 10 ? decimal(ratio, 2) : ratio < 1e6 ? Math.round(ratio).toLocaleString('en-US') : decimal(ratio, 2)

/** One or two size comparisons with familiar objects that are not too far apart in size. */
function comparisons(entry: AtlasEntry) {
  const size = entry.sizeMeters
  if (!size) return []
  const others = ladder.filter(r => r.id !== entry.id)
  const smaller = [...others].reverse().find(r => r.size <= size)
  const larger = others.find(r => r.size > size)
  const lines: string[] = []
  if (smaller && size / smaller.size <= 200) {
    const ratio = size / smaller.size
    lines.push(ratio < 1.15 ? `About the same size as ${smaller.phrase} (${formatLength(smaller.size)}).`
      : `About ${times(ratio)} times the size of ${smaller.phrase} (${formatLength(smaller.size)}).`)
  }
  if (larger && larger.size / size <= 1e4) {
    const ratio = larger.size / size
    lines.push(`About ${times(ratio)} of them lined up would span ${larger.phrase} (${formatLength(larger.size)}).`)
  }
  return lines
}

/** Light travel time and, for nearby objects, the trip at Voyager 1's speed. */
function journey(entry: AtlasEntry) {
  const lines: string[] = []
  if (entry.lightTravelYears) {
    lines.push(`The light we receive from ${subject(entry.name)} left it about ${formatYears(entry.lightTravelYears)} ago. Because space has expanded since then, it is now farther away than that travel time suggests.`)
    return lines
  }
  const ly = entry.distanceLy ?? (entry.distanceRangeLy && (entry.distanceRangeLy[0] + entry.distanceRangeLy[1]) / 2)
  if (!ly) return lines
  lines.push(`Light from ${subject(entry.name)} takes about ${formatYears(ly)} to reach us: we see it as it was ${formatYears(ly)} ago.`)
  if (ly < 1e5) lines.push(`At the speed of Voyager 1, about ${VOYAGER_SPEED} km/s, the trip would take some ${formatYears(ly * LY_KM / VOYAGER_SPEED / YEAR_S)}.`)
  return lines
}

function discovery(entry: AtlasEntry) {
  return moons.find(m => m.id === entry.id)?.discovered ?? discoveries[entry.id]
}

function explorerText(entry: AtlasEntry, info: Details) {
  const solar = entry.family === 'moon' || entry.family === 'asteroid' || entry.family === 'comet' || entry.family === 'dwarf'
    || (visitablePlanets as readonly string[]).includes(entry.id) || entry.id === 'lune' || entry.id === 'jwst'
  const where = !entry.visit ? `The explorer shows ${subject(entry.name)} as a size comparison: zoom to its scale and it appears next to objects of similar size.`
    : solar ? `The explorer places ${subject(entry.name)} at its real position in the Solar System, computed for the date you choose with the time control.`
    : entry.family === 'spacecraft' ? `The explorer places ${subject(entry.name)} along its real trajectory, extrapolated for the date you choose.`
    : `The explorer places ${subject(entry.name)} at its measured direction and distance from the Sun.`
  const look = info.photo ? ' The photograph on this page is a real observation; the 3D model is a rendering.' : ''
  return where + look
}

interface Details {
  caption: string
  fact: string
  source?: { title: string; url: string }
  measure?: string
  prefix?: string
  photo?: { path: string; alt: string; credit: string; url: string; note?: string; rights: { label: string; url: string } }
}

function details(entry: AtlasEntry): Details {
  const object = objects.find(o => o.id === entry.id)
  const photo = entry.card?.photo ?? observationPhotos[entry.id]
  const folder = entry.card && entry.family === 'nebula' ? 'nebuleuses' : 'observations'
  return {
    caption: entry.card?.caption ?? familyName(entry.family),
    fact: entry.card?.fact ?? object?.fact ?? '',
    source: entry.card?.source ?? object?.source,
    measure: entry.card?.measure ?? object?.measure?.label,
    prefix: object?.measure?.prefix,
    photo: photo && {
      path: `/photos/${folder}/${photo.assetId ?? entry.id}.webp`, alt: photo.alt, credit: photo.credit, url: photo.url,
      note: photo.note, rights: photoRights[photo.rights ?? 'ccBy'],
    },
  }
}

/** A search-friendly summary: whole sentences up to about 160 characters. */
function summary(text: string, fallback: string) {
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text]
  let out = ''
  for (const sentence of sentences) {
    if ((out + sentence).length > 160 && out) break
    out += sentence
  }
  out = out.trim() || fallback
  return out.length > 165 ? `${out.slice(0, 160).replace(/\s+\S*$/, '')}…` : out
}

const entries = atlas.filter(entry => objectPageSlug(entry.id))
const byId = new Map(entries.map(entry => [entry.id, entry]))

function facts(entry: AtlasEntry, info: Details) {
  const rows: [string, string][] = []
  if (entry.sizeMeters) rows.push([info.measure ?? 'Size', `${info.prefix ?? ''}${formatLength(entry.sizeMeters).replace(/ ly$/, ' light-years').replace(/ AU$/, ' astronomical units')}`])
  if (entry.distanceLy) rows.push(['Distance from the Sun', lightYears(entry.distanceLy)])
  else if (entry.distanceRangeLy) rows.push(['Distance from the Sun', `${lightYears(entry.distanceRangeLy[0])} to ${lightYears(entry.distanceRangeLy[1])}`])
  if (entry.redshift !== undefined) rows.push(['Redshift', `z = ${entry.redshift}`])
  if (entry.lightTravelYears) rows.push(['Light travel time', formatYears(entry.lightTravelYears)])
  // Search aliases such as “Europa (Jupiter)” only repeat the name.
  const aliases = entry.designations?.filter(alias => !alias.startsWith(`${entry.name} (`) && alias !== entry.name)
  if (aliases?.length) rows.push(['Also known as', aliases.join(', ')])
  const found = discovery(entry)
  if (found) rows.push(['Discovered', found])
  return rows
}

function linkList(list: readonly AtlasEntry[]) {
  return list.map(other => `<li><a href="${objectPath(other.id)}"><strong>${escape(other.name)}</strong><span>${escape(details(other).caption)}</span></a></li>`).join('')
}

function renderObject(entry: AtlasEntry) {
  const info = details(entry)
  const path = objectPath(entry.id)
  const family = familyName(entry.family)
  const description = summary(info.fact, `${entry.name}, ${info.caption.toLowerCase()}, in the Tiny to Cosmic 3D atlas.`)
  const crumbs: Crumb[] = [['/', name], ['/objects/', 'Objects'], [path, entry.name]]
  const related = (entry.related ?? []).map(id => byId.get(id)).filter((e): e is AtlasEntry => !!e)
  const planets = planetsOfStar(entry.id)
  const orbitInfo = orbit(entry)
  const scale = comparisons(entry)
  const trip = journey(entry)
  const siblings = entries.filter(other => other.family === entry.family && other.id !== entry.id && !related.includes(other)).slice(0, Math.max(0, 9 - related.length))
  const rows = facts(entry, info)
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [website, breadcrumbSchema(crumbs), {
      '@type': 'WebPage', name: `${entry.name} · ${info.caption}`, description, url: absolute(path), inLanguage: 'en', isPartOf: { '@id': siteId },
      primaryImageOfPage: info.photo ? absolute(info.photo.path) : undefined,
      about: {
        '@type': 'Thing', name: entry.name, alternateName: entry.designations, description: info.fact,
        sameAs: info.source?.url, image: info.photo ? absolute(info.photo.path) : undefined,
      },
    }],
  }
  const image = info.photo ? { path: info.photo.path, alt: info.photo.alt } : shareImage
  return page({
    head: metadata(`${entry.name} · ${info.caption} | ${name}`, description, path, schema, true, image),
    crumbs, current: 'objects',
    body: `<article>
      <header class="guide-hero${info.photo ? ' guide-hero--index' : ''}">
        <div><p class="object-family"><a href="/objects/#${entry.family}">${escape(family)}</a></p>
        <h1>${escape(entry.name)}</h1><p class="guide-lead">${escape(info.caption)}</p>
        <a class="guide-action" href="${explorerLink(entry.id)}">${entry.visit ? 'Fly there in 3D' : 'See it to scale in 3D'} <span aria-hidden="true">↗</span></a></div>
        ${info.photo ? `<figure><img src="${info.photo.path}" alt="${escape(info.photo.alt)}" fetchpriority="high"><figcaption>${info.photo.note ? `${escape(info.photo.note)}. ` : ''}<a href="${escape(info.photo.url)}">${escape(info.photo.credit)}</a> · <a href="${info.photo.rights.url}">${escape(info.photo.rights.label)}</a></figcaption></figure>` : ''}
      </header>
      ${rows.length ? `<section class="guide-section"><h2>Key figures</h2><dl class="object-facts">${rows.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></section>` : ''}
      ${info.fact ? `<section class="guide-section"><h2>About ${escape(entry.name)}</h2><p>${escape(info.fact)}</p></section>` : ''}
      ${orbitInfo ? `<section class="guide-section"><h2>Orbit</h2><dl class="object-facts">${orbitInfo.rows.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
        <p>${escape(orbitInfo.text)}</p><p class="object-note">${escape(orbitInfo.source)}</p></section>` : ''}
      ${scale.length ? `<section class="guide-section"><h2>How big is it?</h2>${scale.map(line => `<p>${escape(line)}</p>`).join('')}</section>` : ''}
      ${trip.length ? `<section class="guide-section"><h2>How far is it?</h2>${trip.map(line => `<p>${escape(line)}</p>`).join('')}</section>` : ''}
      ${planets ? `<section class="guide-section"><h2>Planets</h2><p>${escape(entry.name)} has ${planets.system.planets?.length ?? 0} confirmed ${planets.system.planets?.length === 1 ? 'planet' : 'planets'} in the NASA Exoplanet Archive. <a href="${planets.path}">See the planetary system</a>.</p></section>` : ''}
      <section class="guide-section"><h2>In the 3D explorer</h2><p>${escape(explorerText(entry, info))}</p></section>
      ${info.source ? `<section class="guide-section"><h2>Source</h2><ul class="guide-sources"><li><a href="${escape(info.source.url)}">${escape(info.source.title)}</a></li></ul></section>` : ''}
    </article>
    ${related.length + siblings.length ? `<nav class="guide-next" aria-label="Related objects"><h2>${related.length ? 'Nearby in the atlas' : `More ${escape(family.toLowerCase())}`}</h2><ul>${linkList([...related, ...siblings])}</ul></nav>` : ''}`,
  })
}

function renderIndex() {
  const path = '/objects/'
  const crumbs: Crumb[] = [['/', name], [path, 'Objects']]
  const title = 'Objects in the atlas'
  const description = `All ${entries.length + systemPages.length} objects of the Tiny to Cosmic 3D atlas, from planets, moons and spacecraft to stars, exoplanet systems, nebulae, galaxies and scale landmarks, each with its key figures and sources.`
  const groups = atlasFamilies.map(family => ({
    family,
    list: family.id === 'exoplanet'
      ? systemPages.map(system => ({ name: system.title, path: system.path }))
      : entries.filter(e => e.family === family.id).map(e => ({ name: e.name, path: objectPath(e.id) })),
  })).filter(group => group.list.length)
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [website, breadcrumbSchema(crumbs), {
      '@type': 'CollectionPage', name: title, description, url: absolute(path), inLanguage: 'en', isPartOf: { '@id': siteId },
      hasPart: groups.flatMap(group => group.list).map(e => ({ '@type': 'WebPage', url: absolute(e.path), name: e.name })),
    }],
  }
  return page({
    head: metadata(`${title} | ${name}`, description, path, schema),
    crumbs, current: 'objects',
    body: `<article>
      <header class="guide-hero"><div><h1>${title}</h1><p class="guide-lead">${escape(description)}</p>
      <a class="guide-action" href="/">Open the 3D explorer <span aria-hidden="true">↗</span></a></div></header>
      <nav class="object-toc" aria-label="Families"><ul>${groups.map(({ family, list }) => `<li><a href="#${family.id}">${escape(familyName(family.id))}</a> <span>${list.length}</span></li>`).join('')}</ul></nav>
      ${groups.map(({ family, list }) => `<section class="guide-section object-group" id="${family.id}"><h2>${escape(familyName(family.id))}</h2><ul class="object-list">${list.map(e =>
        `<li><a href="${e.path}">${escape(e.name)}</a></li>`).join('')}</ul></section>`).join('')}
    </article>`,
  })
}

export const objectPaths = ['/objects/', ...entries.map(entry => objectPath(entry.id)), ...systemPaths]

export function objectDocuments() {
  return [
    ['/objects/', { file: 'objects/index.html', type: 'text/html', content: renderIndex() }] as const,
    ...entries.map(entry => [objectPath(entry.id), { file: `objects/${objectPageSlug(entry.id)}/index.html`, type: 'text/html', content: renderObject(entry) }] as const),
    ...systemDocuments(),
  ]
}
