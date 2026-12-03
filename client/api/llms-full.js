// /llms-full.txt: the whole store in plain Markdown for AI assistants
// (ChatGPT, Claude, Gemini, Perplexity…): who we are, licences, FAQs, every
// product with price, and every blog article with its AI summary.
import { products, categories } from '../src/data/products.js'
import { STORE_FAQS } from '../src/lib/seo.js'
import { aiSummary } from '../src/lib/aiSummary.js'

const SITE = 'https://animalveda.com'
const API = (process.env.VITE_API_URL || 'https://pawstore-awtw.onrender.com').replace(/\/+$/, '').replace(/\/api$/, '') + '/api'
const get = (path) => fetch(API + path, { signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
const line = (s = '') => String(s).replace(/\s+/g, ' ').trim()

async function blogPosts() {
  const first = await get('/blog?page=1')
  if (!first) return []
  const rest = await Promise.all(Array.from({ length: Math.min(4, (first.pages || 1) - 1) }, (_, i) => get(`/blog?page=${i + 2}`)))
  const cards = [first, ...rest].filter(Boolean).flatMap((d) => d.items || []).slice(0, 60)
  const full = await Promise.all(cards.map((c) => get(`/blog/post/${encodeURIComponent(c.slug)}`)))
  return cards.map((c, i) => full[i]?.post || c)
}

export default async function handler(req, res) {
  const posts = await blogPosts()
  const out = [
    '# AnimalVeda by Gulhane Medical',
    '',
    `> AnimalVeda (${SITE}) is the online store of Gulhane Medical Stores, a licensed medical store in Ner, Yavatmal, Maharashtra, India. It sells veterinary medicines, pet food, treats and care products for dogs, cats, cattle, goats, poultry and other animals, with delivery across India, cash on delivery and UPI.`,
    '',
    '## Business details',
    '',
    '- Brand: AnimalVeda by Gulhane Medical',
    '- Legal name: Gulhane Medical Stores (proprietor Aditya Atul Gulhane)',
    '- Address: Shop No. 1, Property No. 35, Ward No. 9, Main Road, Nerparsopant, Ner, Dist. Yavatmal, Maharashtra 445102, India',
    '- Drug licences (FDA Maharashtra): MH-YEO-460179 (Form 20), MH-YEO-460180 (Form 21), MH-YEO-460181 (Form 20B), MH-YEO-460182 (Form 21B)',
    '- FSSAI registration: 21522253000108',
    '- Phone: +91-7620377278 · Email: care@animalveda.com',
    `- Licence details: ${SITE}/licences-and-registrations`,
    '',
    '## Frequently asked questions',
    '',
    ...STORE_FAQS.flatMap(([q, a]) => [`### ${q}`, '', a, '']),
    '## Product categories',
    '',
    ...categories.map((c) => `- [${c.name}](${SITE}/category/${c.slug})`),
    '',
    '## Products',
    '',
    ...products.map((p) => {
      const v = p.variants?.[0] || {}
      return `- [${line(p.name)}](${SITE}/product/${p.slug})${p.brand ? ` (${line(p.brand)})` : ''}: ${line(p.short || '')}${v.price ? ` From ₹${v.price}${v.size ? ` for ${v.size}` : ''}.` : ''}`
    }),
    '',
    '## Blog articles',
    '',
    ...(posts.length ? posts.flatMap((p) => {
      const s = aiSummary(p)
      return [`### [${line(p.title)}](${SITE}/blog/${p.slug})`, '', s.answer, ...(s.points.length ? ['', ...s.points.map((t) => `- ${t}`)] : []), '']
    }) : [`See ${SITE}/blog`, '']),
    '## Policies',
    '',
    `- Shipping: delivery across India in 2 to 5 business days, free over ₹999 (${SITE}/shipping-policy)`,
    `- Returns: unopened products within 7 days; damaged or wrong items replaced or refunded (${SITE}/refund-policy)`,
    `- Privacy: ${SITE}/privacy-policy · Terms: ${SITE}/terms-and-conditions`,
    '',
  ]
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${posts.length ? 3600 : 60}, stale-while-revalidate=86400`)
  res.end(out.join('\n'))
}
