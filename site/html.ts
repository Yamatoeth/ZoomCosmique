import { homeDescription, name, origin, shareImage } from './guides.ts'

export const absolute = (path: string) => new URL(path, origin).href
export const siteId = absolute('/#website')
export const escape = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
export const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

export const website = { '@type': 'WebSite', '@id': siteId, url: absolute('/'), name, inLanguage: 'en', description: homeDescription }

export function metadata(title: string, description: string, path: string, schema: unknown, article = false, image = shareImage) {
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
  <meta property="og:image" content="${absolute(image.path)}">
  <meta property="og:image:alt" content="${escape(image.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${json(schema)}</script>`
}

export type Crumb = readonly [href: string, label: string]

export function breadcrumbSchema(items: readonly Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([href, label], index) => ({ '@type': 'ListItem', position: index + 1, name: label, item: absolute(href) })),
  }
}

/** The shell shared by the field guide and the object pages. */
export function page({ head, crumbs, current, body }: { head: string; crumbs: readonly Crumb[]; current: 'guide' | 'objects'; body: string }) {
  const nav = (href: string, label: string, here: boolean) => `<a href="${href}"${here ? ' aria-current="page"' : ''}>${label}</a>`
  return `<!doctype html>
<html lang="en" class="field-guide">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#091514">
  <link rel="icon" href="/icon.png" sizes="96x96" type="image/png">
  <link rel="stylesheet" href="/guide.css">
  ${head}
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header class="guide-head"><a href="/" class="wordmark">${name}</a><nav aria-label="Site">${nav('/guide/', 'Field Guide', current === 'guide' && crumbs.length === 2)}${nav('/objects/', 'Objects', current === 'objects' && crumbs.length === 2)}<a href="/">3D Explorer</a></nav></header>
  <main id="content">
    <nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([href, label], i) => i === crumbs.length - 1
      ? `<li aria-current="page">${escape(label)}</li>`
      : `<li><a href="${href}">${escape(label)}</a></li>`).join('')}</ol></nav>
    ${body}
  </main>
  <footer class="guide-foot"><a href="/">Tiny to Cosmic · 3D Explorer</a><a href="/objects/">All objects</a><a href="/guide/data-and-methods/">Data &amp; methods</a></footer>
</body>
</html>`
}
