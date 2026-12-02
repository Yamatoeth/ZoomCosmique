import type { Plugin } from 'vite'
import { guides, homeDescription, homeTitle, name, origin, shareImage, type Guide } from './guides.ts'

const absolute = (path: string) => new URL(path, origin).href
const siteId = absolute('/#website')
const appId = absolute('/#explorer')
const escape = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
const home = absolute('/')

function metadata(title: string, description: string, path: string, schema: unknown, article = false) {
  const url = absolute(path)
  return `<title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:type" content="${article ? 'article' : 'website'}">
  <meta property="og:site_name" content="${name}">
  <meta property="og:locale" content="en_US">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${absolute(shareImage.path)}">
  <meta property="og:image:alt" content="${escape(shareImage.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${json(schema)}</script>`
}

const website = { '@type': 'WebSite', '@id': siteId, url: home, name, inLanguage: 'en', description: homeDescription }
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
  const breadcrumbItems = [['/', name], ['/guide/', 'Field Guide']].concat(indexed ? [] : [[path, title]])
  const breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map(([href, label], index) =>
      ({ '@type': 'ListItem', position: index + 1, name: label, item: absolute(href!) })),
  }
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
  return `<!doctype html>
<html lang="en" class="field-guide">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#091514">
  <link rel="icon" href="/icon.png" sizes="96x96" type="image/png">
  <link rel="stylesheet" href="/guide.css">
  ${metadata(`${title} | ${name}`, description, path, schema, !indexed)}
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header class="guide-head"><a href="/" class="wordmark">${name}</a><nav aria-label="Site"><a href="/guide/"${indexed ? ' aria-current="page"' : ''}>Field Guide</a><a href="/">3D Explorer</a></nav></header>
  <main id="content">
    <nav class="crumbs" aria-label="Breadcrumb"><ol>${breadcrumbItems.map(([href, label], i) => i === breadcrumbItems.length - 1
      ? `<li aria-current="page">${escape(label!)}</li>`
      : `<li><a href="${href}">${escape(label!)}</a></li>`).join('')}</ol></nav>
    <article>
      <header class="guide-hero${indexed ? ' guide-hero--index' : ''}">
        <div><h1>${escape(title)}</h1><p class="guide-lead">${escape(summary)}</p>
        <a class="guide-action" href="${escape(action[0])}">${escape(action[1])} <span aria-hidden="true">↗</span></a></div>
        ${indexed ? `<figure><img src="${shareImage.path}" alt="${escape(shareImage.alt)}" fetchpriority="high"><figcaption>Pandora’s Cluster, seen by Webb. <a href="https://esawebb.org/images/weic2305a/">${imageCredit}</a></figcaption></figure>` : ''}
      </header>
      ${sections.map(([heading, html]) => `<section class="guide-section"><h2>${escape(heading)}</h2>${html}</section>`).join('')}
      ${sources.length ? `<section class="guide-section"><h2>Sources</h2><ul class="guide-sources">${sources.map(([label, href]) =>
        `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ul></section>` : ''}
    </article>
    <nav class="guide-next" aria-label="${indexed ? 'Field guide topics' : 'Related guides'}"><h2>${indexed ? 'Explore the guide' : 'Related guides'}</h2><ul>${related(links)}</ul></nav>
  </main>
  <footer class="guide-foot"><a href="/">Tiny to Cosmic · 3D Explorer</a><a href="/guide/data-and-methods/">Data &amp; methods</a></footer>
</body>
</html>`
}

function startup() {
  return `<main class="site-startup">
    <h1>Tiny to Cosmic</h1>
    <p>${homeDescription}</p>
    <nav aria-label="Field guide"><ul>${related(['/guide/', '/guide/scale-of-the-universe/', '/guide/desi-galaxy-map/'])}</ul></nav>
    <noscript><p>JavaScript and WebGL are needed for the 3D explorer. The Field Guide can be read in any browser.</p></noscript>
  </main>`
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${['/', ...guides.map(guide => guide.path)].map(path => `<url><loc>${absolute(path)}</loc></url>`).join('\n  ')}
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
    },
  }
}
