import { useEffect, useRef, useState, Fragment } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Truck, ShieldCheck, Leaf, HeartHandshake, Camera, Copy, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { products, categories } from '@/data/products'
import ProductCard from '@/components/ProductCard'
import ProductRail from '@/components/ProductRail'
import HeroCarousel from '@/components/HeroCarousel'
import DoorstepCare from '@/components/DoorstepCare'
import { STORE_FAQS } from '@/lib/seo'
import { OFFERS } from '@/lib/format'

const CAT_EMOJI = {
  'dry-food': '🦴', 'wet-food': '🍲', treats: '🍪',
  'collars-leashes': '🦮', health: '💊', apparel: '🧥', bedding: '🛏️',
  'livestock-medicines': '💉', 'feed-supplements': '🐄',
}
const CAT_TINT = ['bg-brand-50', 'bg-pine-50', 'bg-sand-100', 'bg-brand-50', 'bg-pine-50', 'bg-sand-100', 'bg-brand-50']

const NEED_TILES = [
  { to: '/category/dry-food', title: 'Everyday Meals', copy: 'Complete dry nutrition', emoji: '🥣', from: 'bg-gradient-to-br from-brand-100 to-brand-50' },
  { to: '/category/wet-food', title: 'Wet & Gravy', copy: 'Tempting, tender meals', emoji: '🍲', from: 'bg-gradient-to-br from-pine-100 to-pine-50' },
  { to: '/category/treats', title: 'Treats & Rewards', copy: 'For the very good boys', emoji: '🍪', from: 'bg-gradient-to-br from-sand-200 to-sand-100' },
  { to: '/category/bedding', title: 'Comfort & Beds', copy: 'Cosy naps, happy pups', emoji: '🛏️', from: 'bg-gradient-to-br from-brand-100 to-sand-100' },
]

const PROMOS = [
  { to: '/category/dry-food', label: 'Dry Food', from: 'From ₹299', emoji: '🦴' },
  { to: '/category/treats', label: 'Treats', from: 'From ₹99', emoji: '🍪' },
  { to: '/category/health', label: 'Health & Recovery', from: 'From ₹199', emoji: '💊' },
  { to: '/category/apparel', label: 'Winter Apparel', from: 'From ₹449', emoji: '🧥' },
]

export default function Home() {
  const catRef = useRef(null)
  const scrollCats = (dir) => catRef.current?.scrollBy({ left: dir * Math.max(240, catRef.current.clientWidth * 0.7), behavior: 'smooth' })
  const picked = products.filter((p) => p.tags?.includes('bestseller'))
  const bestsellers = (picked.length ? picked : products).slice(0, 8)
  const under300 = products.filter((p) => p.variants[0].price <= 300).slice(0, 9)
  const fresh = products.slice(0, 12)
  // More products on the home page: everything not already in Bestsellers
  const shown = new Set(bestsellers.map((p) => p.id))
  const more = products.filter((p) => !shown.has(p.id)).slice(0, 12)
  // Pharmacy rows so medicines and farm products show on the home page, not only dog food
  const byCat = (slug, n = 12) => products.filter((p) => p.category === slug).slice(0, n)
  const PHARMACY_ROWS = [
    { slug: 'livestock-medicines', eyebrow: 'Animal pharmacy', title: 'Livestock medicines', items: byCat('livestock-medicines') },
    { slug: 'health', eyebrow: 'Pet pharmacy', title: 'Pet health & recovery', items: byCat('health') },
    { slug: 'feed-supplements', eyebrow: 'For dairy & poultry farms', title: 'Feeds & supplements', items: byCat('feed-supplements') },
    // Accessories mix collars, clothes and beds, newest-first within each, so the row shows a bit of everything
    { slug: 'accessories', to: '/products?group=accessories', eyebrow: 'Walks, comfort & style', title: 'Pet accessories', items: [...byCat('collars-leashes', 5), ...byCat('apparel', 4), ...byCat('bedding', 4)] },
  ].filter((r) => r.items.length)


  return (
    <div>
      {/* The one H1 for the page: the hero slides use H2s and rotate, so this gives
          search engines and screen readers a stable page heading. */}
      <h1 className="sr-only">AnimalVeda: Pet &amp; Animal Medicine, Food and Care Online</h1>
      <HeroCarousel />

      {/* ---------- Category circles overlapping the banner ---------- */}
      <section className="container-x">
        <div className="relative mt-5 sm:mt-6 bg-white rounded-[1.75rem] ring-1 ring-ink-100 shadow-[0_18px_40px_-28px_rgba(26,26,23,.4)] px-2 sm:px-12 pt-5 pb-5">
          <button type="button" onClick={() => scrollCats(-1)} aria-label="Scroll categories left" className="hidden sm:grid absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white ring-1 ring-ink-200 shadow place-items-center text-ink-700 hover:text-brand-600"><ChevronLeft size={18} /></button>
          <button type="button" onClick={() => scrollCats(1)} aria-label="Scroll categories right" className="hidden sm:grid absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white ring-1 ring-ink-200 shadow place-items-center text-ink-700 hover:text-brand-600"><ChevronRight size={18} /></button>
          <nav ref={catRef} aria-label="Shop by category" className="flex gap-3 sm:gap-5 overflow-x-auto no-scrollbar snap-x scroll-smooth px-2">
            {categories.map((c, i) => (
              <Link key={c.slug} to={`/category/${c.slug}`} title={`Buy ${c.name} online`} className="group snap-start flex flex-col items-center gap-2 shrink-0 w-[84px] sm:w-[112px]">
                <span aria-hidden="true" className={`w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full grid place-items-center text-3xl ${CAT_TINT[i % CAT_TINT.length]} ring-1 ring-ink-100 group-hover:ring-brand-300 group-hover:-translate-y-1 transition shadow-sm`}>
                  {CAT_EMOJI[c.slug] || '🐾'}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-center text-ink-700 group-hover:text-brand-600 leading-tight">{c.name}</span>
              </Link>
            ))}
            <Link to="/farm-supplies" title="Farm and wholesale supplies" className="group snap-start flex flex-col items-center gap-2 shrink-0 w-[84px] sm:w-[112px]">
              <span aria-hidden="true" className="w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full grid place-items-center text-3xl bg-brand-50 ring-1 ring-ink-100 group-hover:ring-brand-300 group-hover:-translate-y-1 transition shadow-sm">🚜</span>
              <span className="text-[11px] sm:text-xs font-bold text-center text-ink-700 group-hover:text-brand-600 leading-tight">Farm &amp; Wholesale</span>
            </Link>
          </nav>
        </div>
      </section>

      {/* ---------- Offers (one per order) ---------- */}
      <section className="container-x pt-6 sm:pt-8" aria-labelledby="home-offers">
        <OffersStrip />
      </section>

      {/* ---------- Bestsellers ---------- */}
      <section className="container-x pt-8 sm:pt-12">
        <div className="flex items-end justify-between mb-3 sm:mb-7">
          <div>
            <p className="eyebrow mb-1">Loved by pups</p>
            <h2 className="text-xl sm:text-3xl font-semibold">Bestsellers</h2>
          </div>
          <Link to="/products" className="text-brand-600 font-bold text-sm flex items-center gap-1 shrink-0">View all <ArrowRight size={16} /></Link>
        </div>
        {/* Phones: 2-column grid so more products show at once; desktop: scroll row */}
        <div className="grid grid-cols-2 gap-3 sm:hidden">{bestsellers.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <div className="hidden sm:block"><ProductRail products={bestsellers} scroll /></div>
      </section>

      {/* ---------- Bulk & wholesale orders: highlighted number ---------- */}
      <section className="container-x pt-10" aria-label="Bulk and wholesale orders">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-pine-800 text-white p-5 sm:p-8 flex flex-col md:flex-row md:items-center gap-5">
          <span className="grid place-items-center w-14 h-14 rounded-2xl bg-brand-500 shrink-0 text-2xl" aria-hidden="true">📦</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-300">Bulk &amp; wholesale orders</p>
            <h2 className="mt-1 text-2xl sm:text-3xl text-white leading-tight">Buying in bulk? Call <a href="tel:+917620377278" className="text-brand-300 underline decoration-2 underline-offset-4 whitespace-nowrap">7620377278</a> for the maximum discount</h2>
            <p className="mt-2 text-white/75 text-sm sm:text-base">Farms, vet clinics, agri-vet and pet shops get 20% off and our best bulk prices. Send your list on WhatsApp for a quick quote, delivered across India.</p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a href="tel:+917620377278" className="inline-flex items-center gap-2 rounded-full bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm px-5 py-3 transition">📞 Call 7620377278</a>
            <a href={`https://wa.me/917620377278?text=${encodeURIComponent('Hi AnimalVeda, I want to place a bulk order: ')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#1f9d55] hover:bg-[#188046] text-white font-extrabold text-sm px-5 py-3 transition">WhatsApp</a>
            <Link to="/wholesale-veterinary-medicines" className="inline-flex items-center gap-1.5 rounded-full bg-white/10 ring-1 ring-white/30 hover:bg-white/20 font-bold text-sm px-5 py-3 transition">Wholesale details <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* ---------- Request a product ---------- */}
      <section className="container-x pt-6 sm:pt-8">
        <Link to="/request-medicine" className="group relative flex items-center gap-4 sm:gap-6 overflow-hidden rounded-[1.6rem] bg-pine-800 text-white p-4 sm:p-7 active:scale-[.99] transition">
          <span aria-hidden="true" className="absolute -right-10 -top-12 w-44 h-44 rounded-full bg-pine-600/60" />
          <span aria-hidden="true" className="absolute right-24 -bottom-16 w-32 h-32 rounded-full bg-brand-500/25" />
          <LogoMark size={64} className="relative shrink-0 animate-float sm:w-20 sm:h-20" />
          <div className="relative flex-1 min-w-0">
            <p className="text-[10px] sm:text-xs font-extrabold uppercase tracking-[.14em] text-brand-300">Medicine · Food · Custom</p>
            <p className="font-display text-lg sm:text-3xl font-semibold leading-tight mt-0.5">Can’t find what your animal needs?</p>
            <p className="text-white/70 text-xs sm:text-base mt-1">Send us a photo. We’ll source it & get back with a price.</p>
          </div>
          <span className="relative hidden sm:inline-flex items-center gap-2 bg-brand-500 text-white font-extrabold px-5 py-3 rounded-full group-hover:gap-3 transition-all shrink-0">
            <Camera size={18} /> Request now
          </span>
          <span className="relative sm:hidden grid place-items-center w-10 h-10 rounded-full bg-brand-500 shrink-0"><Camera size={18} /></span>
        </Link>
      </section>

      {/* ---------- Pharmacy and farm rows ---------- */}
      {PHARMACY_ROWS.map((r) => (
        <Fragment key={r.slug}>
        {/* Farm wholesale, request a medicine and delivery cards sit just above the farm feeds row */}
        {r.slug === 'feed-supplements' && <PromoBanners />}
        <section className="container-x pt-8 sm:pt-12" aria-labelledby={`home-${r.slug}`}>
          <div className="flex items-end justify-between mb-3 sm:mb-5">
            <div>
              <p className="eyebrow mb-1">{r.eyebrow}</p>
              <h2 id={`home-${r.slug}`} className="text-xl sm:text-3xl font-semibold">{r.title}</h2>
            </div>
            <Link to={r.to || `/category/${r.slug}`} className="text-brand-600 font-bold text-sm flex items-center gap-1 shrink-0">View all <ArrowRight size={16} /></Link>
          </div>
          <ProductRail products={r.items} scroll />
        </section>
        </Fragment>
      ))}

      {/* ---------- Shop by need ---------- */}
      <section className="container-x pt-8 sm:pt-12">
        <h2 className="text-xl sm:text-3xl font-semibold mb-4 sm:mb-7">Who are we shopping for today?</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {NEED_TILES.map((t) => (
            <Link key={t.title} to={t.to}
              className={`group relative rounded-[1.4rem] p-4 sm:p-6 overflow-hidden ${t.from} ring-1 ring-ink-100 hover:shadow-lg active:scale-[.98] transition min-h-[140px] sm:min-h-[160px] flex flex-col justify-between`}>
              <span className="text-4xl">{t.emoji}</span>
              <div>
                <p className="font-display font-semibold text-lg text-ink-900 leading-tight">{t.title}</p>
                <p className="text-sm text-ink-500 mt-0.5">{t.copy}</p>
                <span className="inline-flex items-center gap-1 text-brand-700 font-bold text-sm mt-2 group-hover:gap-2 transition-all">Shop now <ArrowRight size={15} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Under ₹300: 3-up compact grid on phones ---------- */}
      {under300.length > 0 && (
        <section className="container-x pt-8 sm:pt-12">
          <div className="rounded-[1.75rem] bg-gradient-to-br from-brand-50 to-sand-100 ring-1 ring-brand-100 p-3.5 sm:p-7">
            <div className="flex items-end justify-between mb-3 sm:mb-5 px-0.5">
              <div>
                <p className="eyebrow mb-0.5">Pocket-friendly</p>
                <h2 className="text-xl sm:text-3xl font-semibold">Everything under ₹300</h2>
              </div>
              <Link to="/products?sort=price-asc" className="text-brand-600 font-bold text-sm flex items-center gap-1 shrink-0">See all <ArrowRight size={16} /></Link>
            </div>
            <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4 lg:[&>*:nth-child(n+7)]:hidden">
              {under300.map((p) => <ProductCard key={p.id} product={p} size="compact" />)}
            </div>
          </div>
        </section>
      )}

      {/* ---------- More products ---------- */}
      {more.length > 0 && (
        <section className="container-x pt-8 sm:pt-12">
          <div className="flex items-end justify-between mb-3 sm:mb-7">
            <div>
              <p className="eyebrow mb-1">Shop more</p>
              <h2 className="text-xl sm:text-3xl font-semibold">Picked for your pets</h2>
            </div>
            <Link to="/products" className="text-brand-600 font-bold text-sm flex items-center gap-1 shrink-0">View all <ArrowRight size={16} /></Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {more.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* ---------- Why AnimalVeda ---------- */}
      <section className="container-x pt-14 pb-2">
        <div className="relative overflow-hidden rounded-[2rem] bg-pine-900 text-white p-5 sm:p-12">
          <div className="absolute -bottom-20 -right-16 w-80 h-80 rounded-full bg-pine-700/40 blur-3xl" />
          <div className="relative">
            <p className="eyebrow !text-brand-300 mb-2">Why AnimalVeda</p>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold max-w-xl leading-tight">Good food, great comfort, zero nasties.</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-6 sm:mt-9">
              {[
                [Leaf, 'Real ingredients', 'Meat first, no artificial colours or fillers'],
                [ShieldCheck, 'Vet-approved', 'Formulated with canine nutritionists'],
                [Truck, 'Fast, free delivery', 'Across India, free over ₹999'],
                [HeartHandshake, 'Pet-parent support', 'All 7 days, weekends too'],
              ].map(([Icon, h, s]) => (
                <div key={h} className="bg-white/5 rounded-2xl p-3.5 sm:p-5 ring-1 ring-white/10 min-w-0">
                  <span className="grid place-items-center w-11 h-11 rounded-xl bg-brand-500 text-white mb-3"><Icon size={21} /></span>
                  <p className="font-bold text-white">{h}</p>
                  <p className="text-sm text-white/60 mt-1">{s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Coming soon: doorstep care ---------- */}
      <DoorstepCare />

      {/* ---------- Promo rail ---------- */}
      <section className="container-x pb-4">
        <h2 className="text-xl sm:text-3xl font-semibold mb-4 sm:mb-7">Deals worth a tail wag</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {PROMOS.map((p) => (
            <Link key={p.label} to={p.to}
              className="card p-3 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 hover:border-brand-300 hover:shadow-md transition">
              <span className="w-14 h-14 rounded-2xl bg-sand-100 grid place-items-center text-2xl shrink-0">{p.emoji}</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink-500">{p.label}</p>
                <p className="font-display font-semibold text-lg text-ink-900 leading-tight">{p.from}</p>
                <span className="text-brand-600 font-bold text-sm">Shop now →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Fresh picks ---------- */}
      <section className="container-x pt-10 pb-4">
        <div className="flex items-end justify-between mb-3 sm:mb-7">
          <div>
            <p className="eyebrow mb-1">Just in</p>
            <h2 className="text-xl sm:text-3xl font-semibold">Fresh picks</h2>
          </div>
          <Link to="/products" className="text-brand-600 font-bold text-sm flex items-center gap-1 shrink-0">View all <ArrowRight size={16} /></Link>
        </div>
        <ProductRail products={fresh} scroll />
      </section>

      {/* ---------- First-order coupon ---------- */}
      <section className="container-x pt-14 pb-2">
        <CouponTicket />
      </section>

      {/* ---------- FAQs (same list as the FAQPage schema in lib/seo.js) ---------- */}
      <section className="container-x pt-14 pb-4" aria-labelledby="home-faq">
        <p className="eyebrow mb-1">Good to know</p>
        <h2 id="home-faq" className="text-xl sm:text-3xl font-semibold">Frequently asked questions</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {STORE_FAQS.map(([q, a], i) => (
            <details key={q} name="home-faq" open={i === 0} onToggle={(e) => { const d = e.currentTarget; if (d.open) d.parentElement.querySelectorAll('details[open]').forEach((x) => { if (x !== d) x.open = false }) }} className="group card p-4 sm:p-5">
              <summary className="cursor-pointer list-none flex items-start justify-between gap-3 font-bold text-ink-900">
                <h3 className="text-[15px] sm:text-base">{q}</h3>
                <span aria-hidden="true" className="text-brand-600 text-xl leading-none transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-ink-700 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-600">AnimalVeda by Gulhane Medical is a licensed medical store. <Link to="/licences-and-registrations" className="font-bold text-brand-700 hover:underline">See our licences</Link></p>
      </section>
    </div>
  )
}

// Looks like a real tear-off coupon: a dark stub with the discount, a dashed
// perforation with cut-out notches, and the code in a dashed box you can copy.
const CODE = 'NewAnimalVeda'

// The three offers side by side. On phones they slide along by themselves
// (pausing while touched), with dots; cards rise in one after another and a
// light shine sweeps across now and then. Only one offer works per order.
function OffersStrip() {
  const cards = [
    { pct: OFFERS.everyday, title: 'On every order', sub: 'Select it in your cart or at checkout.', cls: 'bg-pine-800 text-white', sub2: 'text-white/70' },
    { pct: OFFERS.firstOrder, title: 'On your first order', sub: <>Use code <b className="font-mono">{CODE}</b> at checkout</>, cls: 'bg-brand-500 text-white', sub2: 'text-white/85' },
    { pct: OFFERS.referral, title: 'With a friend’s referral', sub: <>Share your code from <Link to="/account/referrals" className="underline font-bold">Refer &amp; earn</Link></>, cls: 'bg-white text-ink-900 ring-1 ring-ink-100', sub2: 'text-ink-500' },
  ]
  const rowRef = useRef(null)
  const [seen, setSeen] = useState(false)
  const [active, setActive] = useState(0)
  const paused = useRef(false)

  // Start the rise-in animation when the strip scrolls into view
  useEffect(() => {
    const el = rowRef.current
    if (!el || !('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Which card is in view (for the dots)
  const onScroll = () => {
    const el = rowRef.current
    if (!el) return
    const w = el.firstElementChild?.getBoundingClientRect().width || 1
    setActive(Math.min(cards.length - 1, Math.round(el.scrollLeft / (w + 12))))
  }
  const goTo = (i) => {
    const el = rowRef.current
    const card = el?.children[i]
    if (card) el.scrollTo({ left: card.offsetLeft - el.firstElementChild.offsetLeft, behavior: 'smooth' })
  }

  // Phones only: glide to the next card every few seconds, back to the first at the end
  useEffect(() => {
    if (!seen) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t = setInterval(() => {
      const el = rowRef.current
      if (!el || paused.current || reduce || document.hidden || el.scrollWidth <= el.clientWidth + 4) return
      goTo((active + 1) % cards.length)
    }, 3800)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, active])

  const hold = () => { paused.current = true }
  const release = () => { setTimeout(() => { paused.current = false }, 2500) }

  return (
    <div>
      <div className="flex items-end justify-between gap-3 mb-3">
        <h2 id="home-offers" className="text-xl sm:text-2xl font-semibold">Offers for you</h2>
        <p className="text-[11px] sm:text-xs text-ink-500 text-right">Pick one offer per order in your cart</p>
      </div>
      <div ref={rowRef} onScroll={onScroll} onTouchStart={hold} onTouchEnd={release} onMouseEnter={hold} onMouseLeave={release}
        className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth sm:grid sm:grid-cols-3">
        {cards.map((c, i) => (
          <div key={c.title} style={{ animationDelay: `${i * 130}ms`, '--shine-delay': `${1.2 + i * 1.4}s` }}
            className={`snap-start shrink-0 w-[80%] min-[420px]:w-[62%] sm:w-auto rounded-2xl p-4 sm:p-5 flex items-center gap-4 transition-transform duration-300 hover:-translate-y-1 ${c.cls} ${c.cls.includes('bg-white') ? '' : 'offer-shine'} ${seen ? 'offer-card-in' : 'opacity-0'}`}>
            <p className="font-display font-semibold leading-none text-4xl sm:text-5xl shrink-0">{c.pct}<span className="text-2xl">%</span><span className="block text-xs font-extrabold tracking-[.2em] mt-1">OFF</span></p>
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base">{c.title}</p>
              <p className={`text-xs mt-0.5 ${c.sub2}`}>{c.sub}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="sm:hidden flex justify-center gap-1.5 mt-3" aria-hidden="true">
        {cards.map((c, i) => (
          <button key={c.title} type="button" tabIndex={-1} onClick={() => { hold(); goTo(i); release() }}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? 'w-5 bg-brand-500' : 'w-1.5 bg-ink-200'}`} />
        ))}
      </div>
    </div>
  )
}

function CouponTicket() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE) } catch { /* ignore */ }
    setCopied(true); setTimeout(() => setCopied(false), 1800)
  }
  return (
    <div className="relative max-w-4xl mx-auto flex flex-col sm:flex-row rounded-[1.75rem] bg-white ring-1 ring-ink-100 shadow-[0_24px_50px_-28px_rgba(15,40,60,.45)]">
      {/* Stub */}
      <div className="relative sm:w-60 shrink-0 rounded-t-[1.75rem] sm:rounded-tr-none sm:rounded-l-[1.75rem] bg-pine-800 text-white px-6 py-6 sm:py-8 flex sm:flex-col items-center sm:justify-center gap-4 sm:gap-1 overflow-hidden">
        <span aria-hidden="true" className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-pine-600/50" />
        <span aria-hidden="true" className="absolute -right-6 -top-8 w-24 h-24 rounded-full bg-white/5" />
        <p className="relative font-display font-semibold leading-none text-6xl sm:text-7xl">12<span className="text-brand-400">%</span></p>
        <div className="relative sm:text-center">
          <p className="font-extrabold tracking-[.25em] text-lg sm:text-xl">OFF</p>
          <p className="text-[11px] font-bold uppercase tracking-[.14em] text-white/70 mt-0.5">Your first order</p>
        </div>
      </div>

      {/* Perforation with notches cut out of the ticket */}
      <div aria-hidden="true" className="relative h-0 sm:h-auto sm:w-0">
        <span className="absolute left-5 right-5 top-0 sm:left-0 sm:right-auto sm:top-5 sm:bottom-5 border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-ink-200" />
        <span className="absolute -left-3 -top-3 sm:left-[-12px] sm:top-[-12px] w-6 h-6 rounded-full bg-sand-50 ring-1 ring-inset ring-ink-100 sm:ring-0" />
        <span className="absolute -right-3 -top-3 sm:left-[-12px] sm:right-auto sm:top-auto sm:bottom-[-12px] w-6 h-6 rounded-full bg-sand-50" />
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0 px-6 py-6 sm:px-9 sm:py-8">
        <p className="eyebrow mb-1">Welcome coupon</p>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-ink-900">New here? Save on your first order.</h3>
        <p className="text-sm text-ink-500 mt-1.5">Apply this code at checkout for 12% off. Valid once per customer, on the first order. Every other order can get 10% off: pick it in your cart (one offer per order).</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copy} aria-label={`Copy coupon code ${CODE}`}
            className="group inline-flex items-center gap-3 rounded-xl border-2 border-dashed border-brand-400 bg-brand-50 pl-4 pr-3 py-2.5 hover:bg-brand-100 active:scale-[.98] transition">
            <span className="font-mono font-bold text-lg tracking-wider text-brand-800">{CODE}</span>
            <span className={`inline-flex items-center gap-1 text-xs font-extrabold uppercase rounded-lg px-2 py-1 ${copied ? 'bg-green-600 text-white' : 'bg-white text-brand-700 ring-1 ring-brand-200'}`}>
              {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
            </span>
          </button>
          <Link to="/products" className="inline-flex items-center gap-2 bg-ink-900 text-white font-bold px-5 py-3 rounded-full hover:bg-pine-800 transition">
            Start shopping <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </div>
  )
}

// ---- Promo banners under the slider: several offers visible at once ----
// Desktop: 3 side by side. Phones: swipe sideways (the next one peeks in).
const BANNERS = [
  { to: '/farm-supplies', eyebrow: 'Dairy, poultry & goat farms', title: 'Farm supplies at wholesale prices', cta: 'Shop farm supplies', emoji: '🐄', cls: 'bg-gradient-to-br from-pine-800 to-pine-600 text-white', eye: 'text-brand-300', btn: 'bg-brand-500 text-white' },
  { to: '/request-medicine', eyebrow: 'Can’t find a medicine?', title: 'Send a photo, we source it for you', cta: 'Request a medicine', emoji: '📸', cls: 'bg-gradient-to-br from-brand-500 to-[#f59e3d] text-white', eye: 'text-ink-900/70', btn: 'bg-ink-900 text-white' },
  { to: '/delivery-across-india', eyebrow: 'Kashmir to Kanyakumari', title: 'Delivery to every state in India', cta: 'Check your PIN code', emoji: '🚚', cls: 'bg-gradient-to-br from-[#dff0fb] to-[#fff1e2] text-ink-900', eye: 'text-pine-600', btn: 'bg-pine-800 text-white' },
]
function PromoBanners() {
  return (
    <section className="container-x pt-8 sm:pt-12" aria-label="Offers and services">
      <div className="flex sm:grid sm:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1">
        {BANNERS.map((b) => (
          <Link key={b.to} to={b.to} className={`group relative snap-start shrink-0 w-[82%] sm:w-auto overflow-hidden rounded-[1.4rem] p-5 sm:p-6 min-h-[150px] sm:min-h-[172px] flex flex-col ${b.cls} active:scale-[.99] transition`}>
            <span aria-hidden="true" className="absolute -right-3 -bottom-4 text-[72px] sm:text-[84px] leading-none opacity-90 group-hover:scale-110 transition-transform">{b.emoji}</span>
            <span className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[.12em] ${b.eye}`}>{b.eyebrow}</span>
            <span className="mt-1.5 font-display text-lg sm:text-xl font-semibold leading-snug max-w-[74%]">{b.title}</span>
            <span className="mt-auto pt-4 relative"><span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-[13px] font-extrabold leading-none ${b.btn}`}>{b.cta} <ArrowRight size={14} /></span></span>
          </Link>
        ))}
      </div>
    </section>
  )
}
