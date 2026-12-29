// Post-build: write a static HTML file per indexable route with its own
// <title>, meta description, canonical, Open Graph tags and JSON-LD, so search
// engines and link previews see correct metadata without running JavaScript.
// Also generates sitemap.xml and robots.txt. Run after `vite build`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { seoFor, indexablePaths, SITE_URL, STORE_FAQS, CATEGORY_META } from './src/lib/seo.js'
import { products, categories } from './src/data/products.js'
import { FARM_PAGES, LANDING_PAGES, seoPagesUnder } from './src/data/farmPages.js'
import { LOCAL_TERMS } from './src/data/seoPages.js'
import { STATES, REGIONS } from './src/data/indiaStates.js'

const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist')
const template = readFileSync(join(dist, 'index.html'), 'utf8')
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// Home page: let the browser fetch the first hero photo straight from the HTML
// (before the app's JavaScript runs), which speeds up Largest Contentful Paint.
// Must match the first slide's src/srcSet/sizes in components/HeroCarousel.jsx.
// While the New Year 2027 slide is live it is the first slide, so preload its photo instead.
const NEW_YEAR_UNTIL = Date.parse('2027-01-16T00:00:00+05:30')
const HERO_IMG = Date.now() < NEW_YEAR_UNTIL
  ? 'https://images.unsplash.com/photo-1610632215073-0914404ff012?auto=format&fit=crop&w=1000&q=70'
  : 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1000&q=70'
const heroSrcSet = [400, 700, 1000].map((w) => `${HERO_IMG.replace(/([?&])w=\d+/, `$1w=${w}`)} ${w}w`).join(', ')
const HERO_PRELOAD = `<link rel="preload" as="image" href="${esc(HERO_IMG)}" imagesrcset="${esc(heroSrcSet)}" imagesizes="(max-width: 640px) 46vw, 40vw" fetchpriority="high" />`

// Static page body for crawlers that do not run JavaScript (most AI crawlers).
// It sits in a <noscript> inside #root: visitors never see it, React replaces
// it when the app mounts, and no-JS readers get real content instead of an
// empty page.
const fromPrice = (p) => (p.variants && p.variants[0] && p.variants[0].price ? `From Rs. ${p.variants[0].price}` : '')
const productLi = (p) => `<li><a href="/product/${esc(p.slug)}">${esc(p.name)}</a>${p.short ? `: ${esc(p.short)}` : ''} ${esc(fromPrice(p))}</li>`
const siteNav = `<nav><a href="/">Home</a> | <a href="/products">All products</a> | ${categories.map((c) => `<a href="/category/${esc(c.slug)}">${esc(c.name)}</a>`).join(' | ')} | <a href="/farm-supplies">Farm supplies</a> | <a href="/wholesale-veterinary-medicines">Wholesale for clinics and shops</a> | <a href="/blog">Blog</a> | <a href="/request-medicine">Request a medicine</a> | <a href="/contact-us">Contact us</a></nav>`

// Same section names as the product page tabs (pages/Product.jsx)
const MEDICINE_CATS = ['health', 'livestock-medicines']
const ACCESSORY_CATS = ['collars-leashes', 'apparel', 'bedding']
const tabLabel = (cat, k) => (MEDICINE_CATS.includes(cat)
  ? (k === 'ingredients' ? 'Composition' : 'Directions for use')
  : ACCESSORY_CATS.includes(cat) ? (k === 'ingredients' ? 'Material' : 'Care') : (k === 'ingredients' ? 'Ingredients' : 'Feeding guide'))

function staticBody(path, s) {
  const product = path.startsWith('/product/') ? products.find((p) => `/product/${p.slug}` === path) : null
  const category = path.startsWith('/category/') ? categories.find((c) => `/category/${c.slug}` === path) : null
  const farm = LANDING_PAGES.find((x) => x.path === path)
  let main
  if (farm) {
    main = [
      `<h1>${esc(farm.h1)}</h1><p>${esc(farm.intro)}</p>`,
      `<ul>${farm.highlights.map(([h, t]) => `<li><strong>${esc(h)}</strong>: ${esc(t)}</li>`).join('')}</ul>`,
      ...farm.sections.map((sec) => `<h2>${esc(sec.h)}</h2>` + (sec.items ? `<ul>${sec.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '') + (sec.steps ? `<ol>${sec.steps.map(([h, t]) => `<li><strong>${esc(h)}</strong>: ${esc(t)}</li>`).join('')}</ol>` : '')),
      farm.products ? `<h2>Products we stock</h2><ul>${farm.products.map(([l, slug]) => { const pr = products.find((x) => x.slug === slug); return `<li><a href="/product/${esc(slug)}">${esc(l)}</a>${pr ? ` ${esc(fromPrice(pr))}` : ''}</li>` }).join('')}</ul>` : '',
      `<h2>Helpful guides and links</h2><ul>${farm.links.map(([l, to]) => `<li><a href="${esc(to)}">${esc(l)}</a></li>`).join('')}</ul>`,
      `<h2>Frequently asked questions</h2>${farm.faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`,
      '<p>Get a quote: WhatsApp or call +91 7620377278, or email care@animalveda.com. 20% off on wholesale orders, delivery across India.</p>',
      LOCAL_TERMS[farm.path] ? `<p>Also searched as: ${LOCAL_TERMS[farm.path].map(esc).join(' · ')}</p>` : '',
      seoPagesUnder(farm.path).length ? `<h2>Popular searches</h2><p>${seoPagesUnder(farm.path).map((x) => `<a href="${x.path}">${esc(x.nav)}</a>`).join(' | ')}</p>` : '',
      `<p>Also see: ${(farm.parent ? [FARM_PAGES.find((x) => x.path === farm.parent), ...seoPagesUnder(farm.parent).filter((x) => x !== farm)] : FARM_PAGES.filter((x) => x !== farm)).map((x) => `<a href="${x.path}">${esc(x.nav)}</a>`).join(' | ')}</p>`,
    ].join('')
  } else if (product) {
    main = [
      `<h1>${esc(product.name)}</h1>`,
      `<p>${product.brand ? `Brand: ${esc(product.brand)}. ` : ''}${esc(fromPrice(product))}</p>`,
      product.short ? `<p>${esc(product.short)}</p>` : '',
      product.description ? `<p>${esc(product.description)}</p>` : '',
      typeof product.ingredients === 'string' ? `<h2>${tabLabel(product.category, 'ingredients')}</h2><p>${esc(product.ingredients)}</p>` : '',
      typeof product.feeding === 'string' ? `<h2>${tabLabel(product.category, 'feeding')}</h2><p>${esc(product.feeding)}</p>` : '',
      MEDICINE_CATS.includes(product.category) ? '<p>Checked by our registered pharmacist, Aditya Atul Gulhane (D.Pharm, Reg. No. RP-285006). Prescription medicines are supplied only against a valid veterinarian’s prescription. See <a href="/licences-and-registrations">licences and registrations</a>.</p>' : '',
    ].join('')
  } else if (category) {
    const list = products.filter((p) => p.category === category.slug)
    const meta = CATEGORY_META[category.slug] || {}
    main = `<h1>${esc(meta.h1 || category.name)}</h1><p>${esc(meta.desc || s.description)}</p><ul>${list.map(productLi).join('')}</ul>`
  } else if (path === '/' || path === '/products' || path === '/offers') {
    main = `<h1>${esc(s.title)}</h1><p>${esc(s.description)}</p>` +
      // Home lists a short selection plus every category; the full catalogue lives on /products
      (path === '/' ? `<h2>Shop by category</h2><ul>${categories.map((c) => `<li><a href="/category/${esc(c.slug)}">${esc((CATEGORY_META[c.slug] || {}).h1 || c.name)}</a></li>`).join('')}</ul><h2>Popular products</h2><ul>${products.slice(0, 30).map(productLi).join('')}</ul>` : `<h2>Products</h2><ul>${products.map(productLi).join('')}</ul>`) +
      (path === '/' ? `<h2>Frequently asked questions</h2>${STORE_FAQS.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}<p><a href="/licences-and-registrations">Licences and registrations</a></p>` : '')
  } else if (path === '/delivery-across-india') {
    main = `<h1>Pet &amp; veterinary medicine delivery across India</h1><p>${esc(s.description)}</p>` +
      `<p>Orders up to 5 kg: free delivery over ₹999, ₹59 below. Heavier orders are charged by weight and distance from our store in Ner, Yavatmal (445102), shown at checkout.</p>` +
      `<h2>States and union territories we deliver to</h2><table><tr><th>State / UT</th><th>Delivery region</th><th>Usual delivery time</th><th>Languages</th></tr>` +
      STATES.map(([n, t, z, l]) => { const r = REGIONS.find(([k]) => k === z); return `<tr><td>${esc(n)}${t === 'UT' ? ' (UT)' : ''}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(l)}</td></tr>` }).join('') + '</table>'
  } else {
    main = `<h1>${esc(s.title)}</h1><p>${esc(s.description)}</p>`
  }
  return `<noscript data-prerender>${siteNav}<main>${main}</main></noscript>`
}

function render(path) {
  const s = seoFor(path)
  const head = [
    `<title>${esc(s.title)}</title>`,
    `<meta name="description" content="${esc(s.description)}" />`,
    `<meta name="robots" content="${esc(s.robots || 'index, follow, max-image-preview:large')}" />`,
    `<link rel="canonical" href="${esc(s.canonical)}" />`,
    `<meta property="og:site_name" content="AnimalVeda" />`,
    `<meta property="og:title" content="${esc(s.title)}" />`,
    `<meta property="og:description" content="${esc(s.description)}" />`,
    `<meta property="og:url" content="${esc(s.canonical)}" />`,
    `<meta property="og:type" content="${esc(s.type || 'website')}" />`,
    s.image ? `<meta property="og:image" content="${esc(s.image)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    path === '/' ? HERO_PRELOAD : '',
    ...s.jsonLd.map((ld) => `<script type="application/ld+json" data-seo-ld>${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`),
  ].filter(Boolean).join('\n    ')
  return template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${staticBody(path, s)}</div>`)
}

const paths = indexablePaths()
for (const p of paths) {
  // cleanUrls on Vercel serves /category/dry-food from /category/dry-food.html
  const file = p === '/' ? join(dist, 'index.html') : join(dist, `${p}.html`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, render(p))
}

const today = new Date().toISOString().slice(0, 10)
const prio = (p) => (p === '/' ? '1.0' : p.startsWith('/category/') || p === '/delivery-across-india' ? '0.9' : p.startsWith('/product/') || LANDING_PAGES.some((f) => f.path === p) ? '0.8' : '0.5')
const freq = (p) => (p === '/' || p === '/offers' || p === '/products' || p.startsWith('/category/') ? 'daily' : p.startsWith('/product/') || LANDING_PAGES.some((f) => f.path === p) ? 'weekly' : 'monthly')
// Product pages also list their photos (image sitemap), so they can show in Google Images
const imagesFor = (p) => {
  if (!p.startsWith('/product/')) return ''
  const pr = products.find((x) => `/product/${x.slug}` === p)
  return (pr?.images || []).filter((u) => /^https:\/\//.test(u)).slice(0, 5)
    .map((u) => `<image:image><image:loc>${esc(u)}</image:loc><image:title>${esc(pr.name)}</image:title></image:image>`).join('')
}
writeFileSync(join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
  paths.map((p) => `  <url><loc>${SITE_URL}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod><changefreq>${freq(p)}</changefreq><priority>${prio(p)}</priority>${imagesFor(p)}</url>`).join('\n') +
  `\n</urlset>\n`)
// Search engines and AI assistants (ChatGPT, Claude, Gemini, Perplexity, Copilot…)
// are all welcome on public pages. Bots with their own group ignore the "*"
// group, so every group repeats the same private-page rules.
const PRIVATE = ['/cart', '/checkout', '/account', '/admin', '/login', '/register', '/search', '/wishlist', '/order/', '/author', '/api/']
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai', 'Google-Extended', 'PerplexityBot', 'Perplexity-User', 'Applebot-Extended', 'Bingbot', 'CCBot', 'meta-externalagent', 'Amazonbot', 'DuckAssistBot', 'YouBot', 'cohere-ai', 'MistralAI-User']
const group = (agents) => `${agents.map((a) => `User-agent: ${a}`).join('\n')}\nAllow: /\n${PRIVATE.map((p) => `Disallow: ${p}`).join('\n')}\n`
writeFileSync(join(dist, 'robots.txt'),
  `# AnimalVeda by Gulhane Medical: ${SITE_URL}\n# AI-readable summary of this site: ${SITE_URL}/llms.txt (full version: ${SITE_URL}/llms-full.txt)\n\n` +
  `${group(['*'])}\n${group(AI_BOTS)}\nSitemap: ${SITE_URL}/sitemap.xml\nSitemap: ${SITE_URL}/blog-sitemap.xml\n`)
console.log(`✓ SEO: prerendered ${paths.length} routes + sitemap.xml + robots.txt`)
