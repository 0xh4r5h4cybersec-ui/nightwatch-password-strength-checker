import type { Plugin } from 'vite'

export function publicSite(
  siteUrl?: string,
  googleVerification?: string,
): Plugin {
  const canonical = siteUrl ? new URL(siteUrl) : undefined
  if (canonical) {
    if (
      canonical.protocol !== 'https:' ||
      canonical.username ||
      canonical.password ||
      canonical.search ||
      canonical.hash
    )
      throw new Error(
        'NIGHTWATCH_SITE_URL must be a public HTTPS URL without credentials, a query, or a fragment.',
      )
    if (!canonical.pathname.endsWith('/')) canonical.pathname += '/'
  }
  if (googleVerification && !/^[A-Za-z0-9_-]+$/.test(googleVerification)) {
    throw new Error(
      'NIGHTWATCH_GOOGLE_VERIFICATION must contain only the verification token.',
    )
  }

  return {
    name: 'nightwatch-public-site',
    apply: 'build',
    transformIndexHtml() {
      if (!canonical) return []
      const image = new URL('social-preview.jpg', canonical)
      const metadata = [
        ['og:url', canonical.href],
        ['og:image', image.href],
        ['og:image:width', '1200'],
        ['og:image:height', '630'],
        ['og:image:alt', 'NightWatch password analysis dashboard'],
      ]
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: canonical.href } },
        ...metadata.map(([property, content]) => ({
          tag: 'meta',
          attrs: { property, content },
        })),
        { tag: 'meta', attrs: { name: 'twitter:image', content: image.href } },
        ...(googleVerification
          ? [
              {
                tag: 'meta',
                attrs: {
                  name: 'google-site-verification',
                  content: googleVerification,
                },
              },
            ]
          : []),
      ]
    },
    generateBundle() {
      if (!canonical) return
      const location = canonical.href
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${location}</loc></url>\n</urlset>\n`,
      })
      // Crawlers read robots.txt only at the origin root.
      if (canonical.pathname === '/') {
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', canonical).href}\n`,
        })
      }
    },
  }
}
