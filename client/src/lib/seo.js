// Central SEO config — used at runtime (useSeo) AND at build time
// (scripts/prerender-seo.mjs writes a static <head> per route for crawlers).
// Keep this file free of JSX and "@/" aliases so Node can import it directly.
import { products, categories } from '../data/products.js'
import { FARM_PAGES, LANDING_PAGES } from '../data/farmPages.js'

export const SITE_URL = 'https://animalveda.com'
export const SITE_NAME = 'AnimalVeda'
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`
const PHONE = '+91-7620377278'

export const CATEGORY_META = {
  'dry-food': { title: 'Dry Dog Food Online: Drools, Pedigree & More', h1: 'Dry Dog Food', desc: 'Buy dry dog food online at the best prices: Drools, Pedigree and vet-approved kibble for puppies, adults and seniors. Free delivery over ₹999, COD available.' },
  'wet-food': { title: 'Wet Dog Food & Gravy Pouches Online', h1: 'Wet Dog Food', desc: 'Shop wet dog food, gravy pouches and chunks online. Tasty, complete meals for picky eaters. Free delivery over ₹999 across India.' },
  treats: { title: 'Dog Treats, Biscuits & Chews Online', h1: 'Dog Treats & Chews', desc: 'Healthy dog treats, biscuits and chews for training and rewards. Shop Pedigree Biscrok and more with fast delivery and COD.' },
  'collars-leashes': { title: 'Dog Collars, Leashes & Harnesses Online', h1: 'Collars, Leashes & Harnesses', desc: 'Durable dog collars, leashes and no-pull harnesses for every size. Shop reflective and designer styles online at AnimalVeda.' },
  health: { title: 'Pet Medicines, Supplements & Health Care Online', h1: 'Pet Medicines & Health Care', desc: 'Buy vet medicines, supplements and recovery care for dogs, cats and farm animals. Can’t find a medicine? Send a photo and we’ll source it.' },
  'livestock-medicines': { title: 'Livestock Medicines: Cattle & Goat Dewormers', h1: 'Livestock Medicines', desc: 'Buy Leo Bio-Care dewormers, liver fluke medicines, antibiotics and injections for cows, buffaloes, goats, sheep and poultry. Delivery across India, bulk rates on call.' },
  'feed-supplements': { title: 'Poultry Feed & Cattle Supplements Online', h1: 'Feeds & Supplements', desc: 'Buy Venky’s broiler, layer and deshi poultry feed (50 kg bags), plus calcium, liver tonics, mineral mixture and vitamins for dairy cattle, goats and poultry.' },
  apparel: { title: 'Dog Clothes, Sweaters & Raincoats Online', h1: 'Dog Clothes & Apparel', desc: 'Warm dog sweaters, raincoats and winter wear in all sizes. Shop comfy dog apparel online with delivery across India.' },
  bedding: { title: 'Dog Beds & Bedding Online', h1: 'Dog Beds & Bedding', desc: 'Soft, washable dog beds and bedding for restful naps. Shop dog beds online at AnimalVeda with free delivery over ₹999.' },
}

export const STATIC_PAGES = {
  '/': { title: 'AnimalVeda: Veterinary Medicines & Pet Food Online India', desc: 'Licensed medical store for veterinary medicines, dog & cat food and cattle care online in India. Send a photo of any medicine. COD & free delivery over ₹999.' },
  '/products': { title: 'Buy Pet Food, Veterinary Medicines & Accessories Online', desc: 'Shop dog and cat food, veterinary medicines, treats and accessories from a licensed medical store. Great prices, COD and free delivery over ₹999 across India.' },
  '/offers': { title: 'Pet Food & Medicine Offers and Deals', desc: 'Today’s best deals on dog food, treats, medicines and accessories. Save more at AnimalVeda with limited-time discounts.' },
  '/request-medicine': { title: 'Request Any Veterinary Medicine: Send a Photo, We Source It', desc: 'Can’t find a medicine, food or custom-compounded medicine for your dog, cat, cattle, goat, horse or poultry? Send a photo and details. AnimalVeda will source it.' },
  '/about-us': { title: 'About AnimalVeda by Gulhane Medical', desc: 'AnimalVeda is the online store of Gulhane Medical Stores, a licensed medical store in Ner, Yavatmal, supplying veterinary medicines and pet food across India.' },
  '/contact-us': { title: 'Contact AnimalVeda: Vet Medical Store in Ner, Yavatmal', desc: `Questions about an order or a medicine? Call ${PHONE} or email care@animalveda.com. Open all 7 days, weekends included.` },
  '/shipping-policy': { title: 'Shipping Policy', desc: 'Delivery to every state in India. Free delivery over ₹999 on orders up to 5 kg; heavier orders charged by weight and distance. COD available.' },
  '/refund-policy': { title: 'Refund & Return Policy', desc: 'Return unopened products within 7 days. Damaged or wrong items are replaced or refunded.' },
  '/privacy-policy': { title: 'Privacy Policy', desc: 'How AnimalVeda collects, uses and protects your personal information.' },
  '/terms-and-conditions': { title: 'Terms & Conditions', desc: 'Terms of ordering, pricing and delivery at AnimalVeda.' },
  '/delivery-across-india': { title: 'Pet & Veterinary Medicine Delivery Across India: All States', desc: 'AnimalVeda delivers pet food, veterinary medicines and farm supplies to all 28 states and 8 union territories, Kashmir to Kanyakumari. Check the delivery charge for your PIN code.' },
  '/licences-and-registrations': { title: 'Licences & Registrations: AnimalVeda by Gulhane Medical', desc: 'AnimalVeda is run by Gulhane Medical Stores, Ner (Yavatmal), licensed by FDA Maharashtra. Drug licences MH-YEO-460179 to 460182 and FSSAI registration 21522253000108.' },
}

// Pages that should never be indexed
export const NOINDEX = ['/author', '/cart', '/checkout', '/wishlist', '/login', '/register', '/search', '/account', '/admin', '/order', '/sso-callback', '/auth']

const abs = (p) => SITE_URL + (p === '/' ? '' : p)
// Meta descriptions: keep whole sentences where possible; otherwise stop at a word, never mid-word.
const clip = (s, n = 158) => {
  s = String(s || '').replace(/\s+/g, ' ').trim()
  if (s.length <= n) return s
  const cut = s.slice(0, n)
  const end = cut.lastIndexOf('. ')
  if (end > n * 0.55) return cut.slice(0, end + 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:(–-]+$/, '') + '…'
}
// Google shows about 60 characters of a title, so the brand is added only when it fits.
const withBrand = (t) => (t.includes(SITE_NAME) || t.length > 47 ? t : `${t} | ${SITE_NAME}`)
// Short product name for titles: the part before the first comma, cut at a word near 38 characters.
const shortName = (name, max = 38) => {
  const first = String(name || '').split(',')[0].trim()
  const base = first.length >= 12 ? first : String(name || '')
  if (base.length <= max) return base
  const cut = base.slice(0, max + 1)
  return cut.slice(0, cut.lastIndexOf(' ') > 20 ? cut.lastIndexOf(' ') : max).replace(/[\s,&:;-]+$/, '')
}

// Return and shipping terms (keep in sync with /refund-policy and /shipping-policy)
const RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy', applicableCountry: 'IN', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 7, returnMethod: 'https://schema.org/ReturnByMail', url: `${SITE_URL}/refund-policy`,
}
const shippingFor = (price) => ({
  '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: price >= 999 ? 0 : 59, currency: 'INR' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
  deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 5, unitCode: 'DAY' } },
})

const orgLd = {
  '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, alternateName: 'AnimalVeda by Gulhane Medical', legalName: 'Gulhane Medical Stores', url: SITE_URL,
  logo: `${SITE_URL}/apple-touch-icon.png`, contactPoint: [PHONE].map((telephone) => ({ '@type': 'ContactPoint', telephone, email: 'care@animalveda.com', contactType: 'customer service', areaServed: 'IN', availableLanguage: ['en', 'hi', 'mr'] })),
}
// Local business details (GEO): the licensed store behind AnimalVeda
const ADDRESS = { '@type': 'PostalAddress', streetAddress: 'Shop No. 1, Property No. 35, Ward No. 9, Main Road, Nerparsopant', addressLocality: 'Ner', addressRegion: 'Maharashtra', postalCode: '445102', addressCountry: 'IN' }
const storeLd = {
  '@context': 'https://schema.org', '@type': ['Pharmacy', 'PetStore'], '@id': `${SITE_URL}/#store`,
  name: 'AnimalVeda by Gulhane Medical', legalName: 'Gulhane Medical Stores', url: SITE_URL, image: DEFAULT_IMAGE, logo: `${SITE_URL}/apple-touch-icon.png`,
  telephone: PHONE, email: 'care@animalveda.com', address: ADDRESS, areaServed: { '@type': 'Country', name: 'India' }, priceRange: '₹₹',
  paymentAccepted: 'Cash on delivery, UPI', currenciesAccepted: 'INR', hasMerchantReturnPolicy: RETURN_POLICY,
  description: 'Licensed medical store (FDA Maharashtra drug licences MH-YEO-460179 to MH-YEO-460182, FSSAI 21522253000108) selling veterinary medicines, pet food and animal care products online across India.',
  hasCredential: [
    { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Drug licence', name: 'Retail and wholesale drug licences MH-YEO-460179, MH-YEO-460180, MH-YEO-460181, MH-YEO-460182', recognizedBy: { '@type': 'GovernmentOrganization', name: 'Food and Drugs Administration, Maharashtra' } },
    { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Food business registration', name: 'FSSAI registration 21522253000108', recognizedBy: { '@type': 'GovernmentOrganization', name: 'Food Safety and Standards Authority of India' } },
  ],
}
// Store FAQs: shown on the home page and in its FAQPage schema (keep both in sync via this list)
export const STORE_FAQS = [
  ['Is AnimalVeda a licensed store?', 'Yes. AnimalVeda is the online store of Gulhane Medical Stores in Ner, Yavatmal (Maharashtra), licensed by FDA Maharashtra (drug licences MH-YEO-460179 to MH-YEO-460182) and registered with FSSAI (21522253000108).'],
  ['Do you deliver veterinary medicines and pet food across India?', 'Yes. We deliver to every state and union territory in India. Orders up to 5 kg get free delivery over ₹999; heavier orders are charged by weight and distance, shown at checkout before you pay.'],
  ['Can I pay cash on delivery?', 'Yes. You can pay by cash on delivery (COD) or UPI.'],
  ['What if the medicine I need is not listed?', 'Send a photo of the medicine or its prescription on the Request a medicine page and our team will source it for you.'],
  ['Do I need a prescription?', 'Prescription medicines (Schedule H and H1) are supplied only against a valid prescription from a registered veterinarian, checked by our registered pharmacist.'],
  ['Which animals do you have products for?', 'Dogs, cats, pet birds and poultry, horses, cows, buffaloes and goats: medicines, supplements, food, treats, feed and accessories. Items that are not listed can be requested and we source them for you.'],
  ['Do you sell wholesale or in bulk?', 'Yes. Pet shops, breeders, kennels, shelters, clinics and dairy or poultry farms get 20% off on wholesale orders. WhatsApp or call +91 7620377278, or email care@animalveda.com with your list.'],
]
const storeFaqLd = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: STORE_FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}
const siteLd = {
  '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL,
  potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
}
const crumbs = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
})

/** Returns { title, description, canonical, image, robots, type, jsonLd[] } for a path. */
export function seoFor(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (NOINDEX.some((p) => path === p || path.startsWith(p + '/')))
    return { title: withBrand('Your account'), description: STATIC_PAGES['/'].desc, canonical: abs(path), robots: 'noindex, follow', jsonLd: [] }

  const cat = path.match(/^\/category\/([a-z0-9-]+)$/)
  if (cat) {
    const c = categories.find((x) => x.slug === cat[1])
    const m = CATEGORY_META[cat[1]]
    if (c) return {
      title: withBrand(m?.title || `${c.name} Online`), description: clip(m?.desc || `Shop ${c.name} online at AnimalVeda.`),
      canonical: abs(path), image: DEFAULT_IMAGE, type: 'website',
      jsonLd: [crumbs([['Home', '/'], ['Products', '/products'], [c.name, path]])],
    }
  }

  const prod = path.match(/^\/product\/([a-z0-9-]+)$/)
  if (prod) {
    const p = products.find((x) => x.slug === prod[1])
    if (p) {
      const v = p.variants.reduce((m, x) => (x.price < m.price ? x : m), p.variants[0])
      const c = categories.find((x) => x.slug === p.category)
      return {
        // Full product name (up to ~48 characters) and the price; the brand is added when it fits
        title: withBrand(`${shortName(p.name, 48)}, ${p.variants.length > 1 ? 'from' : 'at'} ₹${v.price}`), description: clip(`${shortName(p.name, 70)}, ${v.size} at ₹${v.price}${v.mrp > v.price ? ` (MRP ₹${v.mrp})` : ''}. ${String(p.short || '').replace(/\.?\s*$/, '.')} COD & free delivery over ₹999.`),
        canonical: abs(path), image: p.images[0], type: 'product',
        jsonLd: [
          {
            '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images, description: p.description || p.short,
            sku: v.sku, brand: { '@type': 'Brand', name: p.brand },
            offers: p.variants.map((x) => ({
              '@type': 'Offer', sku: x.sku, price: x.price, priceCurrency: 'INR', url: abs(path),
              availability: x.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition',
              shippingDetails: shippingFor(x.price), hasMerchantReturnPolicy: RETURN_POLICY, seller: { '@id': `${SITE_URL}/#store` },
            })),
          },
          crumbs([['Home', '/'], ...(c ? [[c.name, `/category/${c.slug}`]] : []), [p.name, path]]),
        ],
      }
    }
  }

  const farm = LANDING_PAGES.find((x) => x.path === path)
  if (farm) {
    const up = farm.parent && farm.parent !== '/farm-supplies' ? FARM_PAGES.find((x) => x.path === farm.parent) : null
    const parent = farm.path === '/farm-supplies' ? [] : [['Farm supplies', '/farm-supplies'], ...(up ? [[up.nav, up.path]] : [])]
    return {
      title: withBrand(farm.title), description: clip(farm.desc), canonical: abs(path), image: farm.image, type: 'website',
      jsonLd: [
        storeLd,
        {
          '@context': 'https://schema.org', '@type': 'Service', name: farm.h1, url: abs(path), description: farm.intro,
          serviceType: farm.b2b ? 'Wholesale veterinary medicine supply' : 'Veterinary medicines and livestock farm supplies',
          provider: { '@id': `${SITE_URL}/#store` }, areaServed: { '@type': 'Country', name: 'India' },
          audience: { '@type': 'BusinessAudience', audienceType: farm.nav },
        },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: farm.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
        crumbs([['Home', '/'], ...parent, [farm.nav, path]]),
      ],
    }
  }

  const s = STATIC_PAGES[path]
  if (s) return {
    title: path === '/' ? s.title : withBrand(s.title), description: clip(s.desc), canonical: abs(path), image: DEFAULT_IMAGE, type: 'website',
    jsonLd: path === '/' ? [orgLd, siteLd, storeLd, storeFaqLd]
      : ['/about-us', '/contact-us', '/licences-and-registrations'].includes(path) ? [storeLd, crumbs([['Home', '/'], [s.title, path]])]
      : [crumbs([['Home', '/'], [s.title, path]])],
  }
  return { title: withBrand('Page not found'), description: STATIC_PAGES['/'].desc, canonical: abs(path), robots: 'noindex', jsonLd: [] }
}

/** Every indexable URL — used for sitemap.xml and build-time prerendering. */
export function indexablePaths() {
  return [
    ...Object.keys(STATIC_PAGES),
    ...LANDING_PAGES.map((p) => p.path),
    ...categories.map((c) => `/category/${c.slug}`),
    ...products.map((p) => `/product/${p.slug}`),
  ]
}
