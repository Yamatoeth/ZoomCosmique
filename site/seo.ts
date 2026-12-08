import type { Plugin } from 'vite'
import { guides, homeDescription, homeTitle, name, origin, shareImage, type Guide } from './guides.ts'
import { absolute, breadcrumbSchema, escape, metadata, page, siteId, website, type Crumb } from './html.ts'
import { objectDocuments, objectPaths } from './objects.ts'
import { headersFile } from './securityHeaders.ts'

const appId = absolute('/#explorer')
const home = absolute('/')

const homeSchema = {
  '@context': 'https://schema.org',
  '@graph': [website, {
    '@type': 'WebApplication', '@id': appId, url: home, name, inLanguage: 'en', description: homeDescription,
    applicationCategory: 'EducationalApplication', browserRequirements: 'JavaScript and WebGL for 3D exploration',
    isPartOf: { '@id': siteId }, softwareHelp: absolute('/guide/'),
  }],
}
const imageCredit = 'NASA, ESA, CSA, I. Labbe (Swinburne University of Technology), R. Bezanson (University of Pittsburgh), and A. Pagan (STScI)'

function related(paths: readonly string[]) {
  return paths.map(path => {
    const guide = guides.find(page => page.path === path)
    if (!guide) throw new Error(`Unknown guide path: ${path}`)
    return `<li><a href="${path}"><strong>${escape(guide.title)}</strong><span>${escape(guide.description)}</span></a></li>`
  }).join('')
}

function renderGuide(guide: Guide) {
  const { path, title, description, summary, action, sections, links, sources } = guide
  const indexed = !sections.length
  const url = absolute(path)
  const breadcrumbItems: Crumb[] = [['/', name], ['/guide/', 'Field Guide'], ...(indexed ? [] : [[path, title] as const])]
  const breadcrumbs = breadcrumbSchema(breadcrumbItems)
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [website, breadcrumbs, indexed ? {
      '@type': 'CollectionPage', name: title, description, url, inLanguage: 'en', isPartOf: { '@id': siteId },
      hasPart: links.map(href => ({ '@type': 'WebPage', url: absolute(href) })),
    } : {
      '@type': 'Article', headline: title, description, url, inLanguage: 'en',
      isPartOf: { '@id': siteId }, mainEntityOfPage: url, citation: sources.map(([, href]) => absolute(href)),
    }],
  }
  return page({
    head: metadata(`${title} | ${name}`, description, path, schema, !indexed),
    crumbs: breadcrumbItems, current: 'guide',
    body: `<article>
      <header class="guide-hero${indexed ? ' guide-hero--index' : ''}">
        <div><h1>${escape(title)}</h1><p class="guide-lead">${escape(summary)}</p>
        <a class="guide-action" href="${escape(action[0])}">${escape(action[1])} <span aria-hidden="true">↗</span></a></div>
        ${indexed ? `<figure><img src="${shareImage.path}" alt="${escape(shareImage.alt)}" fetchpriority="high"><figcaption>Pandora’s Cluster, seen by Webb. <a href="https://esawebb.org/images/weic2305a/">${imageCredit}</a></figcaption></figure>` : ''}
      </header>
      ${sections.map(([heading, html]) => `<section class="guide-section"><h2>${escape(heading)}</h2>${html}</section>`).join('')}
      ${sources.length ? `<section class="guide-section"><h2>Sources</h2><ul class="guide-sources">${sources.map(([label, href]) =>
        `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ul></section>` : ''}
    </article>
    <nav class="guide-next" aria-label="${indexed ? 'Field guide topics' : 'Related guides'}"><h2>${indexed ? 'Explore the guide' : 'Related guides'}</h2><ul>${related(links)}</ul></nav>`,
  })
}

function startup() {
  return `<main class="site-startup">
    <h1>Tiny to Cosmic</h1>
    <p>${homeDescription}</p>
    <nav aria-label="Field guide"><ul>${related(['/guide/', '/guide/scale-of-the-universe/', '/guide/desi-galaxy-map/'])}<li><a href="/objects/"><strong>Objects in the atlas</strong><span>Key figures and sources for every planet, moon, star, nebula and galaxy in the explorer.</span></a></li></ul></nav>
    <noscript><style>.site-startup { position: static; width: min(91%, 50rem); height: auto; padding-block: clamp(1.8rem, 9vw, 5rem); margin: 0 auto; overflow: visible; clip: auto; white-space: normal; } body:has(.site-startup) { background: #091514; }</style><p>JavaScript and WebGL are needed for the 3D explorer. The Field Guide can be read in any browser.</p></noscript>
  </main>`
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${['/', ...guides.map(guide => guide.path), ...objectPaths].map(path => `<url><loc>${absolute(path)}</loc></url>`).join('\n  ')}
</urlset>
`
const robots = `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

Sitemap: ${absolute('/sitemap.xml')}
`

export function staticSite(): Plugin {
  const documents = new Map([
    ...guides.map(guide => [guide.path, { file: `${guide.path.slice(1)}index.html`, type: 'text/html', content: renderGuide(guide) }] as const),
    ...objectDocuments(),
    ['/sitemap.xml', { file: 'sitemap.xml', type: 'application/xml', content: sitemap }],
    ['/robots.txt', { file: 'robots.txt', type: 'text/plain', content: robots }],
  ])
  return {
    name: 'tiny-to-cosmic-static-site',
    transformIndexHtml(html) {
      return html.replace('<!-- site-metadata -->', () => metadata(homeTitle, homeDescription, '/', homeSchema))
        .replace('<!-- explorer-introduction -->', startup)
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = 'url' in request && typeof request.url === 'string' ? request.url.split('?')[0]! : ''
        const doc = documents.get(path) ?? documents.get(path.replace(/index\.html$/, ''))
        if (!doc) {
          if (path && !path.endsWith('/') && documents.has(`${path}/`)) {
            response.writeHead(308, { Location: `${path}/` }).end()
            return
          }
          next()
          return
        }
        response.setHeader('Content-Type', `${doc.type}; charset=utf-8`)
        response.end(doc.content)
      })
    },
    generateBundle() {
      for (const { file, content } of documents.values()) this.emitFile({ type: 'asset', fileName: file, source: content })
      this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile })
    },
  }
}
