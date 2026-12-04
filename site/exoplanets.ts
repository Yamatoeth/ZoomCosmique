import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { atlasEntry, objectPageSlug, objectPageSlugs } from '../src/data/atlas.ts'
import { EXOPLANET_SOURCE, planetarySystem, type SurveyObject, type SystemRow } from '../src/data/surveyObjects.ts'
import { name, shareImage } from './guides.ts'
import { absolute, breadcrumbSchema, escape, metadata, page, siteId, website, type Crumb } from './html.ts'

/**
 * Static pages for a selection of well-known planetary systems from the NASA Exoplanet
 * Archive. The 4,800-odd others keep their deep link (/?object=exo-…) without a page.
 */

interface Featured {
  /** Host name in the archive's Planetary Systems Composite Parameters table. */
  host: string
  /** Common name, when the archive abbreviates it. */
  title?: string
  /** Atlas entry of the star itself, linked both ways. */
  star?: string
  highlight: string
}

const featured: readonly Featured[] = [
  { host: 'TRAPPIST-1', highlight: "Seven Earth-sized planets circle this ultracool red dwarf, all of them closer to it than Mercury is to the Sun. Three or four lie where liquid water could exist on the surface. JWST has measured the heat glowing from the two innermost planets." },
  { host: 'Proxima Cen', title: 'Proxima Centauri', star: 'proxima', highlight: "The nearest star to the Sun hosts Proxima b, a planet at least as massive as Earth that orbits in the star’s habitable zone every 11.2 days. The red dwarf’s frequent flares could strip away a planet’s atmosphere." },
  { host: 'Barnard\'s star', title: 'Barnard’s Star', star: 'barnard', highlight: "After decades of false alarms, astronomers confirmed small planets around this old red dwarf in 2024 and 2025, each less massive than Earth and orbiting in a few days, far too hot for liquid water." },
  { host: 'eps Eri', title: 'Epsilon Eridani', star: 'epseri', highlight: "A young, nearby orange dwarf surrounded by belts of dust and ice, like a younger version of the Solar System. Its giant planet was confirmed by combining the star’s wobble with precise position measurements." },
  { host: 'tau Cet', title: 'Tau Ceti', star: 'tauceti', highlight: "One of the nearest single Sun-like stars. Its candidate planets were found through tiny wobbles of the star, at the limit of what spectrographs can measure, and the star is circled by a thick debris disk." },
  { host: 'Ross 128', star: 'ross128', highlight: "Ross 128 b is a temperate planet with at least 1.4 times Earth’s mass, orbiting one of the quietest red dwarfs near the Sun, about 11 light-years away." },
  { host: 'Teegarden\'s Star', title: 'Teegarden’s Star', highlight: "A small red dwarf about 12.5 light-years away. The CARMENES survey found two Earth-mass planets there in 2019, both in or near the habitable zone." },
  { host: '51 Peg', title: '51 Pegasi', highlight: "51 Pegasi b was the first planet found around a Sun-like star, announced in 1995 by Michel Mayor and Didier Queloz, who shared the 2019 Nobel Prize in Physics. This “hot Jupiter” circles its star in 4.2 days." },
  { host: 'PSR B1257+12', highlight: "The first confirmed exoplanets, announced in 1992 by Aleksander Wolszczan and Dale Frail, orbit a pulsar, the spinning remnant of a supernova. They were found through tiny delays in the arrival of its radio pulses." },
  { host: 'HD 209458', highlight: "HD 209458 b, nicknamed Osiris, was the first exoplanet seen passing in front of its star, in 1999, and the first with a detected atmosphere. Hydrogen escapes from it in a comet-like tail." },
  { host: 'ups And', title: 'Upsilon Andromedae', highlight: "In 1999 Upsilon Andromedae became the first Sun-like star known to have several planets, all giants found through the star’s wobble." },
  { host: 'HR 8799', highlight: "In 2008 HR 8799 became the first planetary system photographed directly: four young giant planets glowing in infrared light, far from their star." },
  { host: 'bet Pic', title: 'Beta Pictoris', highlight: "A young star wrapped in a huge edge-on disk of dust. Its two giant planets, Beta Pictoris b and c, have both been imaged directly." },
  { host: 'PDS 70', highlight: "PDS 70 b and c are the first planets imaged while still forming, inside a gap they are clearing in the disk of gas and dust around their young star." },
  { host: 'Kepler-16', highlight: "Kepler-16 b orbits two stars at once, like Tatooine in Star Wars. In 2011 it became the first planet confirmed transiting a pair of stars." },
  { host: 'Kepler-22', highlight: "Kepler-22 b, announced in 2011, was the first planet the Kepler telescope found in a star’s habitable zone. It is about 2.4 times wider than Earth." },
  { host: 'Kepler-186', highlight: "Kepler-186 f, announced in 2014, was the first Earth-sized planet found in the habitable zone of another star, a red dwarf about 580 light-years away." },
  { host: 'Kepler-452', highlight: "Kepler-452 b, announced in 2015, circles a Sun-like star every 385 days, in the habitable zone. About 60% wider than Earth, it may be rocky or wrapped in gas." },
  { host: 'Kepler-442', highlight: "Kepler-442 b is one of the known planets closest to Earth in size and in the amount of starlight it receives." },
  { host: 'Kepler-11', highlight: "Six planets packed tightly together, five of them closer to their star than Mercury is to the Sun, announced in 2011." },
  { host: 'TOI-700', highlight: "NASA’s TESS found TOI-700 d in 2020, an Earth-sized planet in its red dwarf’s habitable zone. TOI-700 e, slightly smaller and also in the habitable zone, followed in 2023." },
  { host: 'LHS 1140', highlight: "LHS 1140 b is a temperate super-Earth crossing the face of a nearby red dwarf, one of the best targets for detecting the atmosphere of a habitable-zone planet." },
  { host: 'K2-18', highlight: "K2-18 b is a sub-Neptune in its star’s habitable zone. Hubble detected water vapor in its atmosphere, and JWST found methane and carbon dioxide in 2023." },
  { host: '55 Cnc', title: '55 Cancri', highlight: "Five planets orbit this star. 55 Cancri e, a lava-covered super-Earth with a year shorter than 18 hours, was in 2024 the first rocky exoplanet with evidence of an atmosphere, measured by JWST." },
  { host: 'WASP-39', highlight: "In 2022 WASP-39 b became the first exoplanet in whose atmosphere carbon dioxide was clearly detected, in JWST’s first months of science." },
  { host: 'WASP-12', highlight: "WASP-12 b is so close to its star that tides are dragging it inward. Its orbit shrinks measurably each year, and the star will eventually swallow it." },
  { host: 'GJ 1214', highlight: "GJ 1214 b is a sub-Neptune wrapped in haze so thick that its spectrum long looked featureless. JWST mapped the heat of its day and night sides in 2023." },
  { host: 'HD 189733', highlight: "A hot Jupiter whose deep blue color was measured by Hubble, probably from silicate particles high in its scorching atmosphere." },
]

const slugify = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const catalog = JSON.parse(readFileSync(resolve('public/data/exoplanetes.json'), 'utf8')) as { methods: string[]; systems: SystemRow[] }
const rows = new Map(catalog.systems.map(row => [row[0], row]))
const taken = new Set<string>()

export interface SystemPage { featured: Featured; row: SystemRow; system: SurveyObject; title: string; slug: string; path: string }

export const systemPages: readonly SystemPage[] = featured.flatMap(item => {
  const row = rows.get(item.host)
  if (!row) return []
  const system = planetarySystem(row, catalog.methods)
  const title = item.title ?? item.host
  const base = slugify(title)
  // Star pages already use names such as /objects/proxima-centauri/.
  const slug = objectPageSlugs.has(base) || taken.has(base) ? `${base}-planets` : base
  taken.add(slug)
  return [{ featured: item, row, system, title, slug, path: `/objects/${slug}/` }]
})

/** The planets page of a star with its own atlas page. */
export const planetsOfStar = (star: string) => systemPages.find(page => page.featured.star === star)

const decimal = (value: number | null, digits = 3) => value === null ? '—' : value.toLocaleString('en-US', { maximumSignificantDigits: digits })
const pcToLy = 3.261563777
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

function renderSystem({ featured: item, row, system, title, path }: SystemPage) {
  const [host, , , parsecs, spectralType, temperature, stars] = row
  const planets = system.planets ?? []
  const caption = `Planetary system · ${plural(planets.length, 'confirmed planet')}`
  const description = item.highlight.match(/^[^.]+\./)?.[0] ?? item.highlight
  const crumbs: Crumb[] = [['/', name], ['/objects/', 'Objects'], [path, title]]
  const explorer = `/?object=${encodeURIComponent(system.id)}`
  const facts: [string, string][] = []
  if (parsecs) facts.push(['Distance from the Sun', `${decimal(parsecs * pcToLy)} light-years`])
  if (spectralType) facts.push(['Spectral type', spectralType])
  if (temperature) facts.push(['Star surface temperature', `${Math.round(temperature).toLocaleString('en-US')} K`])
  if (stars && stars > 1) facts.push(['Stars in the system', String(stars)])
  facts.push(['Confirmed planets', String(planets.length)])
  if (host !== title) facts.push(['Archive name', host])
  const firstYear = Math.min(...planets.map(p => p.year ?? Infinity))
  if (Number.isFinite(firstYear)) facts.push(['First planet announced', String(firstYear)])
  const star = item.star ? atlasEntry(item.star) : null
  const table = `<table><caption>Planets ordered by orbital period. Earth units: radius R⊕, mass M⊕ (minimum mass for most radial-velocity planets).</caption>
    <thead><tr><th scope="col">Planet</th><th scope="col">Radius (R⊕)</th><th scope="col">Mass (M⊕)</th><th scope="col">Orbital period</th><th scope="col">Distance from star (AU)</th><th scope="col">Temperature (K)</th><th scope="col">Announced</th><th scope="col">Method</th></tr></thead>
    <tbody>${planets.map(p => `<tr><th scope="row">${escape(p.name)}</th><td>${decimal(p.radius)}</td><td>${decimal(p.mass)}</td>
      <td>${p.period === null ? '—' : p.period < 2 ? `${decimal(p.period * 24)} hours` : p.period > 730 ? `${decimal(p.period / 365.25)} years` : `${decimal(p.period)} days`}</td>
      <td>${decimal(p.axis)}</td><td>${p.temperature === null ? '—' : Math.round(p.temperature).toLocaleString('en-US')}</td><td>${p.year ?? '—'}</td><td>${escape(p.method)}</td></tr>`).join('')}</tbody></table>`
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [website, breadcrumbSchema(crumbs), {
      '@type': 'WebPage', name: `${title} · ${caption}`, description, url: absolute(path), inLanguage: 'en', isPartOf: { '@id': siteId },
      about: { '@type': 'Thing', name: title, alternateName: system.designations, description: item.highlight, sameAs: EXOPLANET_SOURCE.url },
    }],
  }
  const others = systemPages.filter(other => other.path !== path).slice(0, 8)
  return page({
    head: metadata(`${title} · ${caption} | ${name}`, description, path, schema, true, shareImage),
    crumbs, current: 'objects',
    body: `<article>
      <header class="guide-hero"><div><p class="object-family"><a href="/objects/#exoplanet">Exoplanet systems</a></p>
        <h1>${escape(title)}</h1><p class="guide-lead">${escape(caption)}</p>
        <a class="guide-action" href="${explorer}">Fly there in 3D <span aria-hidden="true">↗</span></a></div></header>
      <section class="guide-section"><h2>Key figures</h2><dl class="object-facts">${facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></section>
      <section class="guide-section"><h2>Why it matters</h2><p>${escape(item.highlight)}</p><p>${escape(system.fact.replace(/ (The marker|The planets are far|Distance unavailable)[^]*$/, ""))}</p>
        ${star ? `<p>The star has its own page: <a href="/objects/${objectPageSlug(star.id)}/">${escape(star.name)}</a>.</p>` : ''}</section>
      <section class="guide-section"><h2>The planets</h2>${table}
        <p>Values come from the archive’s composite table, which combines the best measurements from several papers. A dash means no published value. Temperatures are estimated equilibrium temperatures, not measured surface temperatures.</p></section>
      <section class="guide-section"><h2>In the 3D explorer</h2><p>The explorer places ${escape(title)} at its measured direction and distance among the stars. Its card lists the same planets. The planets themselves are far too small to see at that scale.</p></section>
      <section class="guide-section"><h2>Source</h2><ul class="guide-sources"><li><a href="${EXOPLANET_SOURCE.url}">${escape(EXOPLANET_SOURCE.title)}</a></li></ul>
        <p>This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.</p></section>
    </article>
    <nav class="guide-next" aria-label="Other planetary systems"><h2>More planetary systems</h2><ul>${others.map(other =>
      `<li><a href="${other.path}"><strong>${escape(other.title)}</strong><span>${escape(plural(other.system.planets?.length ?? 0, 'planet'))}</span></a></li>`).join('')}</ul></nav>`,
  })
}

export const systemPaths = systemPages.map(page => page.path)

export function systemDocuments() {
  return systemPages.map(system => [system.path, { file: `objects/${system.slug}/index.html`, type: 'text/html', content: renderSystem(system) }] as const)
}
