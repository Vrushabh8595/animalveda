import { Link } from 'react-router-dom'
import { MessageCircle, Phone, Check, ArrowRight, ChevronDown, BadgeCheck, Percent, PackageSearch, Truck, Mail } from 'lucide-react'
import { FARM_PAGES, FARM_WHATSAPP, FARM_PHONES, farmPageFor, seoPagesUnder } from '@/data/farmPages'
import { getProduct } from '@/data/products'
import { SEO_NOTE, LOCAL_TERMS } from '@/data/seoPages'

// Landing pages for farms (dairy, poultry, goat, horse) and B2B buyers
// (vet clinics, agri-vet shops). Content lives in data/farmPages.js.
const HIGHLIGHT_ICONS = [BadgeCheck, Percent, PackageSearch, Truck]
const wa = (text) => `https://wa.me/${FARM_WHATSAPP}?text=${encodeURIComponent(text)}`

function closeOtherFaqs(e) {
  const d = e.currentTarget
  if (d.open) d.parentElement.querySelectorAll('details[open]').forEach((x) => { if (x !== d) x.open = false })
}

export default function FarmPage({ path }) {
  const p = farmPageFor(path) || FARM_PAGES[0]
  // Only link products that are on sale (hidden pharmacy items are skipped)
  const stocked = (p.products || []).filter(([, slug]) => getProduct(slug))
  // Keyword pages (data/seoPages.js) have a parent farm page; they link to it
  // and to their sibling keyword pages instead of the full farm page list.
  const parent = p.parent ? farmPageFor(p.parent) : null
  const others = parent
    ? [parent, ...seoPagesUnder(parent.path).filter((x) => x.path !== p.path)]
    : FARM_PAGES.filter((x) => x.path !== p.path)
  const popular = parent ? [] : seoPagesUnder(p.path)
  return (
    <div className="pb-6">
      {/* Hero */}
      <section className="container-x pt-6 sm:pt-8">
        <nav aria-label="Breadcrumb" className="text-xs text-ink-500 mb-4">
          <Link to="/" className="hover:text-brand-600">Home</Link> <span aria-hidden="true">›</span>{' '}
          {p.path !== '/farm-supplies' && <><Link to="/farm-supplies" className="hover:text-brand-600">Farm supplies</Link> <span aria-hidden="true">›</span>{' '}</>}
          {parent && parent.path !== '/farm-supplies' && <><Link to={parent.path} className="hover:text-brand-600">{parent.nav}</Link> <span aria-hidden="true">›</span>{' '}</>}
          <span className="text-ink-700 font-semibold">{p.nav}</span>
        </nav>
        <div className={`grid lg:grid-cols-2 gap-8 lg:gap-12 items-center rounded-[2rem] p-6 sm:p-10 ${p.b2b ? 'bg-pine-800 text-white' : 'bg-gradient-to-br from-[#f6ecdd] to-[#eef3e6]'}`}>
          <div>
            <p className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] rounded-full px-3 py-1.5 ring-1 ${p.b2b ? 'ring-white/25 text-white/90' : 'ring-ink-200 bg-white/70 text-ink-800'}`}>{p.eyebrow}</p>
            <h1 className={`mt-4 text-3xl sm:text-5xl leading-[1.08] ${p.b2b ? 'text-white' : 'text-ink-900'}`}>{p.h1}</h1>
            <p className={`mt-4 text-[1.05rem] leading-relaxed ${p.b2b ? 'text-white/80' : 'text-ink-700'}`}>{p.intro}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={wa(p.whatsappText)} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#1f9d55] hover:bg-[#188046] text-white font-extrabold text-sm px-5 py-3 shadow-md transition">
                <MessageCircle size={18} /> Get a quote on WhatsApp
              </a>
              <a href={`tel:+91${FARM_PHONES[0]}`}
                className={`inline-flex items-center gap-2 rounded-full font-extrabold text-sm px-5 py-3 transition ${p.b2b ? 'bg-white text-pine-900 hover:bg-white/90' : 'bg-white text-ink-900 ring-1 ring-ink-200 hover:ring-brand-300'}`}>
                <Phone size={17} /> Call +91 {FARM_PHONES[0]}
              </a>
            </div>
            <p className={`mt-3 text-sm ${p.b2b ? 'text-white/65' : 'text-ink-500'}`}>20% off on wholesale orders · Delivery across India · UPI & cash on delivery</p>
          </div>
          <div className="relative">
            <div className={`overflow-hidden rounded-t-[999px] rounded-b-[1.6rem] border-[6px] aspect-[4/3.4] ${p.b2b ? 'border-brand-500' : 'border-pine-800'}`}>
              <img src={p.image} alt={p.imageAlt} width="1000" height="740" fetchPriority="high" className="w-full h-full object-cover" />
            </div>
            <span className="absolute -top-2 left-2 sm:left-6 grid place-items-center w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-brand-500 text-white text-center shadow-lg ring-4 ring-white/70">
              <span className="leading-tight"><span className="block text-[10px] font-extrabold tracking-wider">WHOLESALE</span><span className="block font-display text-2xl sm:text-3xl font-bold">20% OFF</span></span>
            </span>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="container-x mt-8" aria-label="Why choose AnimalVeda">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {p.highlights.map(([h, t], i) => {
            const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length]
            return (
              <div key={h} className="card p-4 sm:p-5">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600"><Icon size={19} /></span>
                <p className="mt-3 font-bold text-ink-900">{h}</p>
                <p className="mt-1 text-sm text-ink-600 leading-relaxed">{t}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Sections */}
      {p.sections.map((s) => (
        <section key={s.h} className="container-x mt-12">
          <h2 className="text-2xl sm:text-3xl text-ink-900">{s.h}</h2>
          {s.items && (
            <ul className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-3">
              {s.items.map((it) => (
                <li key={it} className="flex gap-3 text-ink-800 leading-relaxed">
                  <span className="mt-0.5 grid place-items-center w-6 h-6 rounded-full bg-[#1f9d55]/10 text-[#1f9d55] shrink-0"><Check size={14} strokeWidth={3} /></span>{it}
                </li>
              ))}
            </ul>
          )}
          {s.steps && (
            <ol className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {s.steps.map(([h, t], i) => (
                <li key={h} className="card p-5">
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-pine-800 text-white font-extrabold">{i + 1}</span>
                  <p className="mt-3 font-bold text-ink-900">{h}</p>
                  <p className="mt-1 text-sm text-ink-600 leading-relaxed">{t}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}

      {/* Products we stock (keyword pages) */}
      {stocked.length > 0 && (
        <section className="container-x mt-12">
          <h2 className="text-2xl sm:text-3xl text-ink-900">Products we stock</h2>
          <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stocked.map(([label, slug]) => (
              <li key={slug}>
                <Link to={`/product/${slug}`} className="group flex items-center justify-between gap-3 rounded-2xl bg-white ring-1 ring-ink-100 hover:ring-brand-300 px-4 py-3.5 font-semibold text-ink-800 transition">
                  {label} <ArrowRight size={16} className="text-brand-600 shrink-0 group-hover:translate-x-0.5 transition" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-500">{SEO_NOTE}</p>
        </section>
      )}

      {/* Related reading */}
      {p.links?.length > 0 && (
        <section className="container-x mt-12">
          <h2 className="text-2xl sm:text-3xl text-ink-900">Helpful guides and links</h2>
          <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {p.links.map(([label, to]) => (
              <li key={to}>
                <Link to={to} className="group flex items-center justify-between gap-3 rounded-2xl bg-white ring-1 ring-ink-100 hover:ring-brand-300 px-4 py-3.5 font-semibold text-ink-800 transition">
                  {label} <ArrowRight size={16} className="text-brand-600 shrink-0 group-hover:translate-x-0.5 transition" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQs: first open, one open at a time */}
      <section className="container-x mt-12" aria-labelledby="farm-faq">
        <h2 id="farm-faq" className="text-2xl sm:text-3xl text-ink-900">Frequently asked questions</h2>
        <div className="mt-5 divide-y divide-ink-100 rounded-2xl ring-1 ring-ink-100 bg-white">
          {p.faqs.map(([q, a], i) => (
            <details key={q} name="farm-faq" open={i === 0} onToggle={closeOtherFaqs} className="group p-4 sm:p-5">
              <summary className="flex items-start justify-between gap-3 cursor-pointer list-none font-bold text-ink-900">
                <h3 className="text-base">{q}</h3>
                <ChevronDown size={18} className="shrink-0 mt-0.5 text-ink-500 transition group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-ink-700 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Also searched as: Hindi, Marathi and other spellings of this page's topic */}
      {LOCAL_TERMS[p.path] && (
        <section className="container-x mt-8" aria-label="Also searched as">
          <p className="text-sm text-ink-500"><span className="font-semibold text-ink-700">Also searched as:</span> {LOCAL_TERMS[p.path].join(' · ')}</p>
        </section>
      )}

      {/* Popular searches: keyword pages under this farm page */}
      {popular.length > 0 && (
        <section className="container-x mt-12" aria-label="Popular searches">
          <h2 className="text-xl sm:text-2xl text-ink-900">Popular searches</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {popular.map((o) => (
              <Link key={o.path} to={o.path} className="rounded-full bg-white ring-1 ring-ink-200 hover:ring-brand-300 hover:text-brand-700 px-4 py-2 text-sm font-bold text-ink-700 transition">{o.nav}</Link>
            ))}
          </div>
        </section>
      )}

      {/* Other pages */}
      <section className="container-x mt-12" aria-label="More farm and wholesale pages">
        <h2 className="text-xl sm:text-2xl text-ink-900">{parent ? 'Related pages' : 'We also supply'}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {others.map((o) => (
            <Link key={o.path} to={o.path} className="rounded-full bg-white ring-1 ring-ink-200 hover:ring-brand-300 hover:text-brand-700 px-4 py-2 text-sm font-bold text-ink-700 transition">{o.nav}</Link>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="container-x mt-12">
        <div className="rounded-[1.6rem] bg-gradient-to-r from-brand-500 to-brand-600 text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center gap-5">
          <div className="flex-1">
            <p className="font-display text-2xl sm:text-3xl font-semibold leading-tight">Send your list, get wholesale prices</p>
            <p className="text-white/85 mt-1">WhatsApp or call us with the products and quantities. Open all 7 days, delivering across India.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={wa(p.whatsappText)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white text-brand-700 font-extrabold text-sm px-5 py-3"><MessageCircle size={18} /> WhatsApp</a>
            {FARM_PHONES.map((ph) => (
              <a key={ph} href={`tel:+91${ph}`} className="inline-flex items-center gap-2 rounded-full bg-white/15 ring-1 ring-white/40 font-extrabold text-sm px-5 py-3"><Phone size={16} /> +91 {ph}</a>
            ))}
            <a href="mailto:care@animalveda.com?subject=Wholesale%20enquiry" className="inline-flex items-center gap-2 rounded-full bg-white/15 ring-1 ring-white/40 font-extrabold text-sm px-5 py-3"><Mail size={16} /> Email</a>
          </div>
        </div>
      </section>
    </div>
  )
}
