// Serves /blog, /blog/:slug and /blog/category/:x with the
// right <title>, description, canonical, Open Graph and JSON-LD already in the
// HTML (plus the article text), so Google and WhatsApp/Facebook link previews
// see the real content without running JavaScript. The React app then takes
// over in the browser as usual.
import { toHtml } from '../src/lib/markdown.js'
import { aiSummary, faqsOf, faqLd, PUBLISHER } from '../src/lib/aiSummary.js'

const SITE = 'https://animalveda.com'
// VITE_API_URL is the API origin (same as the app uses), without /api
const API = (process.env.VITE_API_URL || 'https://pawstore-awtw.onrender.com').replace(/\/+$/, '').replace(/\/api$/, '') + '/api'
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Meta descriptions: keep whole sentences where possible; otherwise stop at a word, never mid-word.
const clip = (s = '', n = 158) => {
  s = String(s || '').replace(/\s+/g, ' ').trim()
  if (s.length <= n) return s
  const cut = s.slice(0, n)
  const end = cut.lastIndexOf('. ')
  if (end > n * 0.55) return cut.slice(0, end + 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:(–-]+$/, '') + '…'
}
// Blog photos are served through animalveda.com/img (Vercel's CDN), not the Render host
const ownImg = (u) => { const m = /\/api\/blog\/images\/([0-9a-f]{24})$/.exec(u || ''); return m ? `https://animalveda.com/img/${m[1]}` : u }
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
// The store's registered pharmacist in charge (see /licences-and-registrations)
const REVIEWER = 'Aditya Atul Gulhane, D.Pharm, Registered Pharmacist (Reg. No. RP-285006)'
// Same main menu and footer links as the rest of the site, so crawlers see blog pages as part of the store
const NAV = '<nav><a href="/">Home</a> | <a href="/products">All products</a> | <a href="/category/dry-food">Dry food</a> | <a href="/category/wet-food">Wet food</a> | <a href="/category/treats">Treats</a> | <a href="/category/health">Pet health and recovery</a> | <a href="/category/livestock-medicines">Livestock medicines</a> | <a href="/category/feed-supplements">Feeds and supplements</a> | <a href="/products?group=accessories">Accessories</a> | <a href="/farm-supplies">Farm and wholesale</a> | <a href="/blog">Blog</a> | <a href="/request-medicine">Request a medicine</a> | <a href="/contact-us">Contact us</a></nav><p><a href="/">Home</a> › <a href="/blog">Blog</a></p>'
const FOOT = '<footer><p>AnimalVeda by Gulhane Medical Stores, Ner, Yavatmal (Maharashtra). Call or WhatsApp +91 7620377278 · care@animalveda.com</p><p><a href="/about-us">About us</a> | <a href="/licences-and-registrations">Licences and registrations</a> | <a href="/shipping-policy">Shipping policy</a> | <a href="/refund-policy">Refund and return policy</a> | <a href="/privacy-policy">Privacy policy</a> | <a href="/terms-and-conditions">Terms and conditions</a></p></footer>'
// Two or three shop links that fit the article's topic
const shopLinks = (topic = '') => {
  const s = String(topic).toLowerCase()
  const links = /cattle|livestock|cow|buffalo|goat|dairy|poultry|horse|calf|farm/.test(s)
    ? [['Livestock medicines', '/category/livestock-medicines'], ['Feeds and supplements', '/category/feed-supplements'], ['Farm and wholesale supplies', '/farm-supplies']]
    : /cat/.test(s) ? [['Wet food', '/category/wet-food'], ['Dry food', '/category/dry-food'], ['Pet health and recovery', '/category/health']]
    : /health|medic/.test(s) ? [['Pet health and recovery', '/category/health'], ['Livestock medicines', '/category/livestock-medicines'], ['Request a medicine', '/request-medicine']]
    : [['Dry food', '/category/dry-food'], ['Treats', '/category/treats'], ['Pet health and recovery', '/category/health']]
  return '<section><h2>Shop related products</h2><ul>' + links.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('') + '</ul></section>'
}
const ld = (o) => `<script type="application/ld+json" data-seo-ld>${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) })

async function getJson(path) {
  const r = await fetch(API + path, { signal: AbortSignal.timeout(6000), headers: { accept: 'application/json' } })
  if (r.status === 404) return { notFound: true }
  if (!r.ok) throw new Error('api ' + r.status)
  return r.json()
}

let shellCache = null
async function shell(req) {
  if (shellCache && Date.now() - shellCache.at < 5 * 60 * 1000) return shellCache.html
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const r = await fetch(`https://${host}/index.html`, { signal: AbortSignal.timeout(4000) })
  const html = (await r.text())
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+(name|property)="(description|robots|og:[a-z:_]+|twitter:[a-z:_]+)"[^>]*>\s*/g, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/g, '')
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g, '')
    // index.html carries the home page's crawler copy; drop it so each blog page gets its own
    .replace(/<noscript data-prerender>[\s\S]*?<\/noscript>/, '')
  shellCache = { html, at: Date.now() }
  return html
}

const card = (p) => `<li><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a>${p.excerpt ? ` <p>${esc(p.excerpt)}</p>` : ''}</li>`

export default async function handler(req, res) {
  const url = new URL(req.url, 'https://x')
  const slug = url.searchParams.get('slug') || ''
  const kind = url.searchParams.get('kind') || ''
  const page = Math.max(1, parseInt(url.searchParams.get('page')) || 1)
  let head, body, status = 200
  try {
    if (slug && !kind) {
      const d = await getJson(`/blog/post/${encodeURIComponent(slug)}`)
      if (d.notFound) {
        status = 404
        head = { title: 'Article not found | AnimalVeda Blog', description: 'This article isn’t available.', canonical: `${SITE}/blog/${slug}`, robots: 'noindex', ld: [] }
        body = '<h1>Article not found</h1><p><a href="/blog">Read other articles</a></p>'
      } else {
        const p = d.post
        const canonical = `${SITE}/blog/${p.slug}`
        const sum = aiSummary(p)
        const faqs = faqsOf(p)
        head = {
          title: `${p.metaTitle || p.title} | AnimalVeda Blog`, description: clip(p.metaDescription || p.excerpt || ''), canonical, image: ownImg(p.cover), type: 'article',
          extra: `<meta property="article:published_time" content="${esc(p.publishedAt)}" /><meta property="article:modified_time" content="${esc(p.updatedAt || p.publishedAt)}" />`,
          ld: [
            { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title.slice(0, 110), description: p.metaDescription || p.excerpt, image: p.cover ? [ownImg(p.cover)] : undefined, datePublished: p.publishedAt, dateModified: p.updatedAt || p.publishedAt, author: { '@type': 'Organization', name: PUBLISHER, url: SITE }, abstract: [sum.answer, ...sum.points].filter(Boolean).join(' ') || undefined, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['#ai-summary', 'h1'] }, publisher: { '@type': 'Organization', name: 'AnimalVeda', logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png` } }, mainEntityOfPage: { '@type': 'WebPage', '@id': canonical }, articleSection: p.categoryName || undefined, keywords: (p.tags || []).join(', ') || undefined },
            faqLd(faqs, canonical),
            crumbs([['Home', SITE], ['Blog', `${SITE}/blog`], ...(p.categoryName ? [[p.categoryName, `${SITE}/blog/category/${p.category}`]] : []), [p.title, canonical]]),
          ].filter(Boolean),
        }
        const sumHtml = (sum.answer || sum.points.length) ? `<section id="ai-summary"><h2>Key takeaways</h2>${sum.answer ? `<p><strong>Quick answer:</strong> ${esc(sum.answer)}</p>` : ''}${sum.points.length ? `<h3>Key takeaways</h3><ul>${sum.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<p>Published by ${esc(PUBLISHER)}, a licensed medical store in Ner, Yavatmal (Maharashtra). Last updated ${esc(fmtDate(p.updatedAt || p.publishedAt))}.</p></section>` : ''
        const faqHtml = p.faqs?.length && faqs.length ? `<section><h2>Frequently asked questions</h2>${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''
        body = `<article><h1>${esc(p.title)}</h1><p>Published ${esc(fmtDate(p.publishedAt))}. Reviewed by ${esc(REVIEWER)}.</p>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}${p.cover ? `<img src="${esc(ownImg(p.cover))}" alt="${esc(p.coverAlt || p.title)}">` : ''}${sumHtml}${toHtml(p.content)}${faqHtml}${shopLinks(`${p.categoryName || ''} ${p.category || ''} ${p.title}`)}</article>`
      }
    } else {
      const qs = new URLSearchParams({ page: String(page) })
      if (kind === 'category') qs.set('category', slug)
      const d = await getJson(`/blog?${qs}`)
      const base = kind ? `/blog/${kind}/${slug}` : '/blog'
      const name = kind === 'category' ? d.categories?.find((c) => c.slug === slug)?.name : ''
      if (d.notFound || (kind === 'category' && !name)) {
        status = 404
        head = { title: 'Page not found | AnimalVeda Blog', description: 'This page isn’t available.', canonical: `${SITE}${base}`, robots: 'noindex', ld: [] }
        body = '<h1>Page not found</h1><p><a href="/blog">AnimalVeda blog</a></p>'
      } else {
        const title = name ? `${name}: Tips & Guides` : 'Pet Care Blog: Tips, Health & Nutrition Guides'
        const desc = name ? `Expert ${name.toLowerCase()} articles for pet parents and animal owners from the AnimalVeda team.` : 'Practical pet and animal care advice from AnimalVeda: dog and cat care, nutrition, health, medicines, grooming and livestock guides.'
        const canonical = `${SITE}${base}${page > 1 ? `?page=${page}` : ''}`
        head = {
          title: `${title}${page > 1 ? ` (page ${page})` : ''} | AnimalVeda Blog`, description: clip(desc), canonical, image: `${SITE}/og-image.png`,
          extra: [page > 1 ? `<link rel="prev" href="${SITE}${base}${page > 2 ? `?page=${page - 1}` : ''}" />` : '', page < d.pages ? `<link rel="next" href="${SITE}${base}?page=${page + 1}" />` : ''].join(''),
          ld: [crumbs([['Home', SITE], ['Blog', `${SITE}/blog`], ...(name ? [[name, `${SITE}${base}`]] : [])])],
        }
        body = `<h1>${esc(title)}</h1><ul>${d.items.map(card).join('')}</ul>${page < d.pages ? `<a href="${base}?page=${page + 1}">Older articles</a>` : ''}`
      }
    }
  } catch {
    // API asleep or down: send the normal app; it loads the content itself
    head = { title: 'AnimalVeda Blog', description: 'Pet and animal care tips from AnimalVeda.', canonical: `${SITE}/blog`, ld: [] }
    body = ''
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30')
  }
  let html
  try { html = await shell(req) } catch { res.statusCode = 302; res.setHeader('Location', '/'); return res.end() }
  const tags = [
    `<title>${esc(head.title)}</title>`,
    `<meta name="description" content="${esc(head.description)}" />`,
    `<meta name="robots" content="${esc(head.robots || 'index, follow, max-image-preview:large')}" />`,
    `<link rel="canonical" href="${esc(head.canonical)}" />`,
    `<meta property="og:site_name" content="AnimalVeda" />`,
    `<meta property="og:title" content="${esc(head.title)}" />`,
    `<meta property="og:description" content="${esc(head.description)}" />`,
    `<meta property="og:url" content="${esc(head.canonical)}" />`,
    `<meta property="og:type" content="${esc(head.type || 'website')}" />`,
    head.image ? `<meta property="og:image" content="${esc(head.image)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    head.extra || '',
    ...head.ld.map(ld),
  ].filter(Boolean).join('\n    ')
  html = html.replace('</head>', `    ${tags}\n  </head>`)
  // Readable copy for crawlers; React replaces it when the app starts
  if (body) html = html.replace(/<div id="root"><\/div>/, `<div id="root"><div style="max-width:760px;margin:0 auto;padding:24px;font-family:sans-serif">${NAV}${body}${FOOT}</div></div>`)
  res.statusCode = status
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400')
  res.end(html)
}
