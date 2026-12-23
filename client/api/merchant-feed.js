// /merchant-feed.xml: Google Merchant Center product feed (RSS 2.0, one item per
// variant), built live from the public product API so prices and stock stay current.
// Only public catalogue data is used; nothing private is read or exposed.
const SITE = 'https://animalveda.com'
// VITE_API_URL is the API origin (same as the app uses), without /api
const API = (process.env.VITE_API_URL || 'https://pawstore-awtw.onrender.com').replace(/\/+$/, '').replace(/\/api$/, '') + '/api'
const FREE_SHIPPING_FROM = 999
const SHIPPING_FEE = 59

const xml = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
const money = (n) => `${Number(n).toFixed(2)} INR`
const plain = (s = '') => String(s).replace(/[#*_`>[\]]/g, '').replace(/\s+/g, ' ').trim()

// Google product taxonomy (text form is accepted by Merchant Center)
function googleCategory(p) {
  const name = (p.name || '').toLowerCase()
  const cat = name.includes('cat ') || name.startsWith('cat') ? 'Cat' : 'Dog'
  switch (p.category) {
    case 'dry-food':
    case 'wet-food': return `Animals & Pet Supplies > Pet Supplies > ${cat} Supplies > ${cat} Food`
    case 'treats': return `Animals & Pet Supplies > Pet Supplies > ${cat} Supplies > ${cat} Treats`
    case 'bedding': return `Animals & Pet Supplies > Pet Supplies > ${cat} Supplies > ${cat} Beds`
    case 'apparel': return 'Animals & Pet Supplies > Pet Supplies > Dog Supplies > Dog Apparel'
    case 'collars-leashes': return /leash/.test(name) && !/collar|harness/.test(name)
      ? 'Animals & Pet Supplies > Pet Supplies > Pet Leashes'
      : 'Animals & Pet Supplies > Pet Supplies > Pet Collars & Harnesses'
    default: return 'Animals & Pet Supplies > Pet Supplies'
  }
}

const CATEGORY_NAMES = {
  'dry-food': 'Dry food', 'wet-food': 'Wet food', treats: 'Treats', bedding: 'Beds',
  apparel: 'Apparel', 'collars-leashes': 'Collars & leashes', health: 'Health care',
}

export function buildFeed(items) {
  const entries = []
  for (const p of items) {
    if (!p || p.isActive === false || !p.slug || !Array.isArray(p.variants)) continue
    // Prescription-only medicines must never go into a shopping feed
    const tags = (p.tags || []).map((t) => String(t).toLowerCase())
    if (tags.some((t) => t.includes('prescription') || t === 'rx' || t.includes('schedule h'))) continue
    const multi = p.variants.length > 1
    for (const v of p.variants) {
      if (!v || !v.sku || !(Number(v.price) > 0)) continue
      const extra = [v.size, v.flavour].filter(Boolean).join(', ')
      const title = plain(extra && !p.name.includes(v.size || '\u0000') ? `${p.name} (${extra})` : p.name).slice(0, 150)
      const desc = plain(p.description || p.short || p.name).slice(0, 4900)
      const imgs = [...(v.images || []), ...(p.images || [])].filter((u) => /^https:\/\//.test(u || ''))
      if (!imgs.length) continue
      const mrp = Number(v.mrp) || 0
      const price = Number(v.price)
      const onSale = mrp > price
      const ship = price >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE
      entries.push(`  <item>
   <g:id>${xml(v.sku)}</g:id>
   ${multi ? `<g:item_group_id>${xml(p.slug)}</g:item_group_id>\n   ` : ''}<g:title>${xml(title)}</g:title>
   <g:description>${xml(desc)}</g:description>
   <g:link>${SITE}/product/${xml(p.slug)}</g:link>
   <g:image_link>${xml(imgs[0])}</g:image_link>
${imgs.slice(1, 6).map((u) => `   <g:additional_image_link>${xml(u)}</g:additional_image_link>\n`).join('')}   <g:availability>${Number(v.stock) > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
   <g:price>${money(onSale ? mrp : price)}</g:price>
${onSale ? `   <g:sale_price>${money(price)}</g:sale_price>\n` : ''}   <g:brand>${xml(p.brand || 'AnimalVeda')}</g:brand>
   <g:condition>new</g:condition>
   <g:identifier_exists>no</g:identifier_exists>
   <g:google_product_category>${xml(googleCategory(p))}</g:google_product_category>
   <g:product_type>${xml(CATEGORY_NAMES[p.category] || 'Pet supplies')}</g:product_type>
${v.size ? `   <g:size>${xml(v.size)}</g:size>\n` : ''}   <g:shipping>
    <g:country>IN</g:country>
    <g:service>Standard</g:service>
    <g:price>${money(ship)}</g:price>
    <g:min_handling_time>0</g:min_handling_time>
    <g:max_handling_time>1</g:max_handling_time>
    <g:min_transit_time>2</g:min_transit_time>
    <g:max_transit_time>5</g:max_transit_time>
   </g:shipping>
  </item>`)
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
 <channel>
  <title>AnimalVeda by Gulhane Medical</title>
  <link>${SITE}</link>
  <description>Pet food, treats, accessories and animal health products from AnimalVeda, delivered across India.</description>
${entries.join('\n')}
 </channel>
</rss>
`
}

export default async function handler(req, res) {
  let items = []
  try {
    const r = await fetch(`${API}/products?limit=1000`, { signal: AbortSignal.timeout(15000) })
    if (r.ok) items = (await r.json()).items || []
  } catch { /* API asleep: send an empty feed rather than an error page */ }
  if (!items.length) {
    // Do not cache an empty feed: Merchant Center should retry and get the real one
    res.statusCode = 503
    res.setHeader('Retry-After', '120')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    return res.end('Product feed temporarily unavailable, please retry.')
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
  res.end(buildFeed(items))
}
