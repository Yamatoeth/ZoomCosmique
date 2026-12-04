import { atlas, atlasFamilies, objectPageSlug, type AtlasEntry } from '../src/data/atlas.ts'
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
      ${info.source ? `<section class="guide-section"><h2>Source</h2><ul class="guide-sources"><li><a href="${escape(info.source.url)}">${escape(info.source.title)}</a></li></ul></section>` : ''}
    </article>
    ${related.length + siblings.length ? `<nav class="guide-next" aria-label="Related objects"><h2>${related.length ? 'Nearby in the atlas' : `More ${escape(family.toLowerCase())}`}</h2><ul>${linkList([...related, ...siblings])}</ul></nav>` : ''}`,
  })
}

function renderIndex() {
  const path = '/objects/'
  const crumbs: Crumb[] = [['/', name], [path, 'Objects']]
  const title = 'Objects in the atlas'
  const description = `All ${entries.length} objects of the Tiny to Cosmic 3D atlas, from planets, moons and spacecraft to stars, nebulae, galaxies and scale landmarks, each with its key figures and sources.`
  const groups = atlasFamilies.map(family => ({ family, list: entries.filter(e => e.family === family.id) })).filter(group => group.list.length)
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [website, breadcrumbSchema(crumbs), {
      '@type': 'CollectionPage', name: title, description, url: absolute(path), inLanguage: 'en', isPartOf: { '@id': siteId },
      hasPart: entries.map(e => ({ '@type': 'WebPage', url: absolute(objectPath(e.id)), name: e.name })),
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
        `<li><a href="${objectPath(e.id)}">${escape(e.name)}</a></li>`).join('')}</ul></section>`).join('')}
    </article>`,
  })
}

export const objectPaths = ['/objects/', ...entries.map(entry => objectPath(entry.id))]

export function objectDocuments() {
  return [
    ['/objects/', { file: 'objects/index.html', type: 'text/html', content: renderIndex() }] as const,
    ...entries.map(entry => [objectPath(entry.id), { file: `objects/${objectPageSlug(entry.id)}/index.html`, type: 'text/html', content: renderObject(entry) }] as const),
  ]
}
