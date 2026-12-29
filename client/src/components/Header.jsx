import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import Avatar from '@/components/Avatar'
import { ShoppingCart, Heart, User, BadgePercent, Menu, X, Phone, ChevronRight, Package, LogIn, Camera, Volume2, VolumeX, Copy, Check, MessageCircle, Boxes, Globe, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useCart } from '@/store/cart'
import { useWishlist } from '@/store/wishlist'
import { useAuth } from '@/store/auth'
import Logo, { LogoMark } from './Logo'
import { NotificationBell } from './Notifications'
import SearchBox from './SearchBox'
import { soundOn, setSoundOn, playSound } from '@/lib/feedback'

const PHONES = ['7620377278']
// Bulk / wholesale orders: this number gets the maximum discount
const BULK_PHONE = '7620377278'
const BULK_WA = `https://wa.me/91${BULK_PHONE}?text=${encodeURIComponent('Hi AnimalVeda, I want to place a bulk order: ')}`

const catNav = [
  { to: '/products', label: 'All Products', slug: '', emoji: '🐾' },
  { to: '/category/dry-food', label: 'Dry Food', slug: 'dry-food', emoji: '🦴' },
  { to: '/category/wet-food', label: 'Wet Food', slug: 'wet-food', emoji: '🍲' },
  { to: '/category/treats', label: 'Treats', slug: 'treats', emoji: '🍪' },
  { to: '/category/health', label: 'Health', slug: 'health', emoji: '💊' },
  { to: '/products?group=accessories', label: 'Accessories', slug: 'group:accessories', emoji: '🦮' },
  { to: '/category/livestock-medicines', label: 'Livestock Meds', slug: 'livestock-medicines', emoji: '💉' },
  { to: '/category/feed-supplements', label: 'Feeds & Supplements', slug: 'feed-supplements', emoji: '🐄' },
]

const COUPON = 'NewAnimalVeda'
const COUPON_SLIDE = 'coupon' // shown as a tap-to-copy code
const BULK_SLIDE = 'bulk' // tap to call the bulk-order number
const PROMO = [BULK_SLIDE, '🎉 Save 10% on every order: pick it in your cart', COUPON_SLIDE, '🏡 Coming soon: vet care & vaccination at your doorstep', '🐾 Free delivery over ₹999 (orders up to 5 kg)', '📸 Can’t find a medicine? Send us a photo', '💵 COD & UPI available across India']

export default function Header() {
  const count = useCart((s) => s.count())
  const wish = useWishlist((s) => s.ids.length)
  const user = useAuth((s) => s.user)
  const [open, setOpen] = useState(false)
  const [promo, setPromo] = useState(0)
  const holdPromo = useRef(false) // pause the rotation while “Copied!” shows
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const activeCat = pathname.startsWith('/category/')
    ? (['collars-leashes', 'apparel', 'bedding'].includes(pathname.split('/')[2]) ? 'group:accessories' : pathname.split('/')[2])
    : pathname === '/products' ? (params.get('group') ? 'group:' + params.get('group') : '') : null
  const accountTo = user ? (user.role === 'admin' ? '/admin' : user.role === 'author' ? '/author' : '/account') : '/login'

  useEffect(() => { setOpen(false) }, [pathname, params])
  // Category chips (phones): glide the selected chip into view
  const chipRowRef = useRef(null)
  useEffect(() => {
    const row = chipRowRef.current
    const el = row?.querySelector('[aria-current="page"]')
    if (!el || row.scrollWidth <= row.clientWidth) return
    const left = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2
    row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [pathname])
  // Rotate the promo messages. The coupon code (shown first) stays longer so
  // there's time to tap and copy it; the rotation waits while "Copied!" shows.
  useEffect(() => {
    let t
    const next = () => {
      if (holdPromo.current) t = setTimeout(next, 1000)
      else setPromo((p) => (p + 1) % PROMO.length)
    }
    t = setTimeout(next, PROMO[promo] === COUPON_SLIDE ? 10000 : 3500)
    return () => clearTimeout(t)
  }, [promo])
  // Phones: hide the whole header while scrolling down, bring it back on any
  // scroll up. It slides with a transform, so the page layout never changes
  // height mid-scroll (changing height made iOS scrolling jump back and forth).
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = Math.max(0, window.scrollY)
    let travel = 0 // distance moved in the current direction
    let ticking = false
    const update = () => {
      ticking = false
      const max = document.documentElement.scrollHeight - window.innerHeight
      const y = Math.min(Math.max(window.scrollY, 0), Math.max(max, 0)) // ignore iOS rubber-band overscroll
      const d = y - last
      last = y
      if (d === 0) return
      travel = Math.sign(d) === Math.sign(travel) ? travel + d : d
      if (y < 120) setHidden(false)
      else if (travel > 24) setHidden(true)
      else if (travel < -12) setHidden(false)
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update) } }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { setHidden(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])


  return (
    <>
      <Fireworks />
      <header className={`sticky top-0 z-40 transition-transform duration-300 ease-out will-change-transform ${hidden && !open ? 'max-lg:-translate-y-full' : ''}`}>
        {/* Utility bar — rotating promo on mobile */}
        <div className="bg-pine-800 text-white/90 text-xs">
          <div className="container-x flex items-center justify-between h-8 sm:h-9 gap-3">
            {PROMO[promo] === BULK_SLIDE
              ? <a key={promo} href={`tel:+91${BULK_PHONE}`} className="animate-fade-in sm:hidden flex items-center gap-1.5 font-semibold min-w-0"><span className="truncate">📦 Bulk orders, max discount:</span><b className="shrink-0 rounded bg-brand-500 text-white px-1.5">{BULK_PHONE}</b></a>
              : PROMO[promo] === COUPON_SLIDE
              ? <CouponCopy key={promo} className="animate-fade-in flex sm:hidden" onHold={(v) => { holdPromo.current = v }} />
              : <span key={promo} className="animate-fade-in font-semibold truncate sm:hidden">{PROMO[promo]}</span>}
            <span className="hidden sm:flex items-center gap-3 font-medium min-w-0">
              <span className="truncate"><b className="text-brand-300">10% off every order</b> · Free delivery over ₹999 (up to 5 kg) · COD & UPI</span>
              <CouponCopy className="hidden md:flex" />
            </span>
            <span className="hidden sm:flex items-center gap-2 shrink-0">
              <a href={`tel:+91${BULK_PHONE}`} className="flex items-center gap-1.5 font-semibold hover:text-brand-300" title="Call for bulk and wholesale orders">
                <Boxes size={13} /> <span className="hidden md:inline">Bulk orders, max discount:</span><span className="md:hidden">Bulk orders:</span>
                <b className="rounded-md bg-brand-500 text-white px-2 py-0.5 tracking-wide">{BULK_PHONE}</b>
              </a>
              <a href={BULK_WA} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us for bulk orders" className="grid place-items-center w-6 h-6 rounded-full bg-[#1f9d55] text-white hover:bg-[#188046]"><MessageCircle size={13} /></a>
            </span>
            <LangSwitch />
          </div>
        </div>

        {/* Main bar */}
        <div className="bg-white lg:bg-white/95 lg:backdrop-blur border-b border-ink-100">
          <div className="container-x flex items-center gap-1 min-[380px]:gap-2 sm:gap-4 h-14 sm:h-[68px]">
            <button onClick={() => setOpen(true)} className="lg:hidden shrink-0 p-2 -ml-2 max-[379px]:p-1.5 max-[379px]:-ml-1.5 max-[379px]:[&_svg]:size-5 rounded-lg hover:bg-ink-50 active:scale-90 transition" aria-label="Open menu">
              <Menu size={22} />
            </button>

            <Link to="/" className="shrink-0 min-w-0 text-[1.3rem] min-[360px]:text-[1.4rem] sm:text-2xl" aria-label="AnimalVeda home">
              <Logo className="h-[25px] min-[380px]:h-8 sm:h-10" />
            </Link>

            <div className="hidden md:flex items-center flex-1 max-w-xl mx-2">
              <SearchBox placeholder="Search dog food, treats, beds…" />
            </div>

            {/* Small phones (under 380px): smaller icons and padding so nothing is cut off */}
            <div className="flex items-center ml-auto shrink-0 max-[379px]:[&_a]:p-1.5 max-[379px]:[&_button]:p-1.5 max-[379px]:[&_svg]:size-[19px]">
              {/* Cart & pharmacy live in the bottom bar on phones; offers, wishlist and account stay up here */}
              <Link to="/offers" className={`relative p-2 sm:p-2.5 rounded-xl hover:bg-sand-100 ${pathname === '/offers' ? 'text-brand-600' : ''}`} aria-label="Offers">
                <BadgePercent size={21} />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-500 ring-2 ring-white animate-pulse" aria-hidden="true" />
              </Link>
              <Link to="/wishlist" className="relative p-2 sm:p-2.5 rounded-xl hover:bg-sand-100" aria-label="Wishlist">
                <Heart size={21} />
                {wish > 0 && <Badge>{wish}</Badge>}
              </Link>
              {user && user.role !== 'admin' && <NotificationBell />}
              <Link to="/cart" data-cart-target className="hidden lg:block relative p-2 sm:p-2.5 rounded-xl hover:bg-sand-100" aria-label={`Cart, ${count} items`}>
                <ShoppingCart size={22} />
                {count > 0 && <Badge key={count}>{count}</Badge>}
              </Link>
              <Link to={accountTo} className="relative flex items-center gap-2 p-2 sm:p-2.5 -mr-2 lg:mr-0 rounded-xl hover:bg-sand-100" aria-label={user ? 'My account' : 'Login'}>
                {user?.avatar ? <Avatar user={user} size={24} className="ring-2 ring-brand-100" /> : <User size={22} />}
                {user && <span className="lg:hidden absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-green-500 ring-2 ring-white" aria-hidden="true" />}
                <span className="hidden lg:block text-sm font-semibold max-w-[90px] truncate">{user ? user.name.split(' ')[0] : 'Login'}</span>
              </Link>
            </div>
          </div>

          {/* Mobile: search row + category pills */}
          {pathname !== '/checkout' && (
          <div className="lg:hidden">
          <div>
          <div className="md:hidden container-x pb-2.5 space-y-2.5">
            <SearchBox variant="mobile" placeholder="Search ‘Dry Food’, ‘Treats’…" />
          </div>
          <div className="lg:hidden">
            <div ref={chipRowRef} className="container-x flex gap-2 overflow-x-auto no-scrollbar pb-2.5">
              <Link to="/request-medicine"
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-out active:scale-95 ${pathname === '/request-medicine' ? 'bg-pine-800 border-pine-800 text-white nav-active-in' : 'bg-pine-50 border-pine-200 text-pine-800'}`}>
                <Camera size={13} /> Request
              </Link>
              {catNav.map((l) => {
                const on = activeCat === l.slug
                return (
                  <Link key={l.label} to={l.to}
                    aria-current={on ? 'page' : undefined}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-out active:scale-95
                      ${on ? 'bg-brand-500 border-brand-500 text-white shadow-[0_6px_14px_-6px_rgba(248,131,11,.8)] nav-active-in' : 'bg-white border-ink-200 text-ink-700'}`}>
                    <span>{l.emoji}</span>{l.slug ? l.label : 'All'}
                  </Link>
                )
              })}
            </div>
          </div>
          </div>
          </div>
          )}

          {/* Desktop category strip */}
          <div className="hidden lg:block border-t border-ink-100">
            <div className="container-x flex items-center gap-3 h-11">
            <nav aria-label="Shop categories" className="flex-1 min-w-0 flex items-center gap-0 h-11 overflow-x-auto no-scrollbar whitespace-nowrap [&>*]:shrink-0">
              <NavLink to="/" end className={({ isActive }) =>
                `relative px-2 py-1.5 text-[13px] font-bold transition ${isActive ? 'text-brand-600' : 'text-ink-700 hover:text-brand-600'}`}>
                Home
              </NavLink>
              {catNav.map((l) => {
                const on = activeCat === l.slug
                return (
                  <Link key={l.label} to={l.to}
                    className={`relative px-2 py-1.5 text-[13px] font-semibold transition after:absolute after:left-2 after:right-2 after:-bottom-[7px] after:h-[3px] after:rounded-full after:bg-brand-500 after:transition-transform after:origin-left
                      ${on ? 'text-brand-600 after:scale-x-100' : 'text-ink-700 hover:text-brand-600 after:scale-x-0 hover:after:scale-x-100'}`}>
                    {l.label}
                  </Link>
                )
              })}
              <NavLink to="/farm-supplies" className={({ isActive }) => `relative px-2 py-1.5 text-[13px] font-semibold transition ${isActive ? 'text-brand-600' : 'text-ink-700 hover:text-brand-600'}`}>Farm & Wholesale</NavLink>
              <NavLink to="/blog" className={({ isActive }) => `relative px-2 py-1.5 text-[13px] font-semibold transition ${isActive ? 'text-brand-600' : 'text-ink-700 hover:text-brand-600'}`}>Blog</NavLink>
            </nav>
              <Link to="/request-medicine" className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold bg-pine-800 text-white hover:bg-pine-700 transition">
                <Camera size={15} /> Request a medicine
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile slide-in drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="animate-fade-in absolute inset-0 bg-ink-900/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="animate-drawer absolute left-0 top-0 h-full w-[84%] max-w-[320px] bg-white flex flex-col shadow-2xl">
            <div className="bg-gradient-to-br from-pine-700 to-pine-900 text-white p-5 pb-6">
              <div className="flex items-start justify-between">
                <LogoMark size={44} />
                <button onClick={() => setOpen(false)} className="p-1.5 rounded-full bg-white/15 active:scale-90 transition" aria-label="Close menu"><X size={20} /></button>
              </div>
              <p className="font-display text-xl font-semibold mt-3">{user ? `Hi, ${user.name.split(' ')[0]} 👋` : 'Welcome to AnimalVeda'}</p>
              {user
                ? <Link to={accountTo} className="text-sm text-white/85 font-semibold inline-flex items-center gap-1 mt-0.5"><Package size={14} /> My orders & account</Link>
                : <Link to="/login" className="mt-3 inline-flex items-center gap-1.5 bg-brand-500 text-white font-bold text-sm px-4 py-2 rounded-full"><LogIn size={15} /> Login / Sign up</Link>}
            </div>
            <nav className="flex-1 overflow-y-auto p-3">
              <Link to="/request-medicine" className="flex items-center gap-3 m-1 mb-3 p-3 rounded-2xl bg-brand-50 ring-1 ring-brand-200">
                <span className="w-10 h-10 rounded-xl bg-brand-500 text-white grid place-items-center shrink-0"><Camera size={19} /></span>
                <span className="min-w-0"><span className="block font-bold text-sm text-ink-900">Request a medicine / product</span>
                  <span className="block text-xs text-ink-500">Not on the site? Send a photo, we’ll source it.</span></span>
              </Link>
              <a href={`tel:+91${BULK_PHONE}`} className="flex items-center gap-3 m-1 mb-3 p-3 rounded-2xl bg-pine-800 text-white">
                <span className="w-10 h-10 rounded-xl bg-brand-500 grid place-items-center shrink-0"><Boxes size={19} /></span>
                <span className="min-w-0"><span className="block text-xs text-white/75">Bulk orders, maximum discount</span>
                  <span className="block font-extrabold text-lg tracking-wide">{BULK_PHONE}</span></span>
              </a>
              <p className="px-3 pt-2 pb-1.5 text-[11px] font-extrabold tracking-widest text-ink-500 uppercase">Shop by category</p>
              {catNav.map((l, i) => (
                <Link key={l.label} to={l.to} style={{ animation: `fade-up .4s ${0.04 * i + 0.1}s both` }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold ${activeCat === l.slug ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-sand-100'}`}>
                  <span className="w-9 h-9 rounded-full bg-sand-100 grid place-items-center">{l.emoji}</span>
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight size={16} className="text-ink-500" />
                </Link>
              ))}
              <p className="px-3 pt-4 pb-1.5 text-[11px] font-extrabold tracking-widest text-ink-500 uppercase">More</p>
              <Link to="/farm-supplies" className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-ink-700 hover:bg-sand-100"><span className="w-9 h-9 rounded-full bg-sand-100 grid place-items-center">🐄</span><span className="flex-1">Farm & wholesale supplies</span><ChevronRight size={16} className="text-ink-500" /></Link>
              <Link to="/blog" className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-ink-700 hover:bg-sand-100"><span className="w-9 h-9 rounded-full bg-sand-100 grid place-items-center">📝</span><span className="flex-1">Pet care blog</span><ChevronRight size={16} className="text-ink-500" /></Link>
            </nav>
            <div className="border-t border-ink-100 p-4 space-y-2">
              <SoundToggle />
              {PHONES.map((p) => (
                <a key={p} href={`tel:${p}`} className="flex items-center gap-2 text-sm font-semibold text-pine-700"><Phone size={15} /> {p}</a>
              ))}
            </div>
          </aside>
        </div>
      )}
    </>
  )
}

// First-order coupon in the top bar: tap to copy the code
function CouponCopy({ className = '', onHold }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COUPON)
    } catch {
      // Older browsers: copy through a hidden textarea
      const t = document.createElement('textarea')
      t.value = COUPON
      t.setAttribute('readonly', '')
      t.style.position = 'fixed'
      t.style.opacity = '0'
      document.body.appendChild(t)
      t.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      t.remove()
    }
    setCopied(true)
    onHold?.(true)
    setTimeout(() => { setCopied(false); onHold?.(false) }, 2000)
  }
  return (
    <button type="button" onClick={copy} aria-label={`Copy coupon code ${COUPON}`}
      className={`items-center gap-1.5 font-semibold min-w-0 hover:text-white ${className}`}>
      <span className="truncate">🎁 12% off first order</span>
      <span translate="no" className="notranslate inline-flex items-center gap-1 rounded border border-dashed border-white/60 bg-white/10 px-1.5 py-px font-mono font-bold tracking-wide shrink-0">
        {COUPON}{copied ? <Check size={12} /> : <Copy size={12} />}
      </span>
      <span className="text-brand-300 shrink-0" aria-live="polite">{copied ? 'Copied!' : 'Tap to copy'}</span>
    </button>
  )
}

function Badge({ children }) {
  return (
    <span className="animate-pop absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 grid place-items-center rounded-full bg-brand-500 text-white text-[10px] font-bold ring-2 ring-white">
      {children}
    </span>
  )
}

// ---- Language switcher: English + the languages of every Indian state ----
// Uses Google's free website translator. Its script loads only after a shopper picks
// a language (or their phone/browser is set to one), so English visitors download nothing extra.
// [code, native name, English name, where it is spoken]
const LANGS = [
  ['en', 'English', 'English', 'All India'],
  ['hi', 'हिन्दी', 'Hindi', 'UP, MP, Bihar, Rajasthan, Delhi…'],
  ['mr', 'मराठी', 'Marathi', 'Maharashtra'],
  ['bn', 'বাংলা', 'Bengali', 'West Bengal, Tripura'],
  ['te', 'తెలుగు', 'Telugu', 'Andhra Pradesh, Telangana'],
  ['ta', 'தமிழ்', 'Tamil', 'Tamil Nadu, Puducherry'],
  ['gu', 'ગુજરાતી', 'Gujarati', 'Gujarat, Daman & Diu'],
  ['kn', 'ಕನ್ನಡ', 'Kannada', 'Karnataka'],
  ['ml', 'മലയാളം', 'Malayalam', 'Kerala, Lakshadweep'],
  ['or', 'ଓଡ଼ିଆ', 'Odia', 'Odisha'],
  ['pa', 'ਪੰਜਾਬੀ', 'Punjabi', 'Punjab, Chandigarh'],
  ['as', 'অসমীয়া', 'Assamese', 'Assam'],
  ['ur', 'اردو', 'Urdu', 'J&K, Telangana, UP'],
  ['mai', 'मैथिली', 'Maithili', 'Bihar, Jharkhand'],
  ['bho', 'भोजपुरी', 'Bhojpuri', 'Bihar, UP'],
  ['gom', 'कोंकणी', 'Konkani', 'Goa'],
  ['ne', 'नेपाली', 'Nepali', 'Sikkim, Darjeeling'],
  ['doi', 'डोगरी', 'Dogri', 'Jammu'],
  ['mni-Mtei', 'ꯃꯤꯇꯩꯂꯣꯟ', 'Manipuri', 'Manipur'],
  ['lus', 'Mizo ṭawng', 'Mizo', 'Mizoram'],
  ['sd', 'سنڌي', 'Sindhi', 'Gujarat, Rajasthan'],
  ['sa', 'संस्कृतम्', 'Sanskrit', 'All India'],
]
const CODES = LANGS.map(([c]) => c)
const readLang = () => {
  const m = typeof document !== 'undefined' && document.cookie.match(/googtrans=\/en\/([A-Za-z-]+)/)
  return m && CODES.includes(m[1]) ? m[1] : 'en'
}
// First visit: if the phone/browser is set to an Indian language, open the site in it.
// Shoppers can switch back to English at any time; their choice is remembered.
const PICKED = 'animalveda-lang-picked'
function browserLang() {
  try {
    if (localStorage.getItem(PICKED)) return null
    for (const l of navigator.languages || [navigator.language]) {
      const base = String(l || '').toLowerCase().split('-')[0]
      if (base === 'en') return null
      const hit = CODES.find((c) => c.toLowerCase() === base || c.toLowerCase().split('-')[0] === base)
      if (hit) return hit
    }
  } catch { /* storage blocked */ }
  return null
}
function setLangCookie(code) {
  const host = location.hostname.replace(/^www\./, '')
  const old = 'expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
  document.cookie = 'googtrans=; ' + old
  document.cookie = 'googtrans=; ' + old + '; domain=.' + host
  if (code !== 'en') {
    document.cookie = 'googtrans=/en/' + code + '; path=/'
    document.cookie = 'googtrans=/en/' + code + '; path=/; domain=.' + host
  }
}
function loadTranslator() {
  if (window.__avTranslate) return
  window.__avTranslate = true
  // Google wraps translated words in <font> tags; keep React from crashing when it updates them
  const rc = Node.prototype.removeChild
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) return child
    return rc.apply(this, arguments)
  }
  const ib = Node.prototype.insertBefore
  Node.prototype.insertBefore = function (node, ref) {
    if (ref && ref.parentNode !== this) return node
    return ib.apply(this, arguments)
  }
  // Hide Google's own toolbar; our small switcher is the only control
  const css = document.createElement('style')
  css.textContent = '.goog-te-banner-frame,.skiptranslate>iframe,#goog-gt-tt,.goog-te-balloon-frame,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf{display:none!important}body{top:0!important}font{background:none!important;box-shadow:none!important}'
  document.head.appendChild(css)
  const box = document.createElement('div')
  box.id = 'av-gt'
  box.style.display = 'none'
  document.body.appendChild(box)
  window.avGtInit = () => {
    new window.google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: CODES.join(','), autoDisplay: false }, 'av-gt')
    // Switch Google's hidden picker to the chosen language (the cookie alone isn't always picked up)
    const want = readLang()
    let tries = 0
    const pick = setInterval(() => {
      const combo = document.querySelector('.goog-te-combo')
      if (combo && combo.options.length > 1) {
        clearInterval(pick)
        if (combo.value !== want) { combo.value = want; combo.dispatchEvent(new Event('change', { bubbles: true })) }
      } else if (++tries > 50) clearInterval(pick)
    }, 200)
  }
  const s = document.createElement('script')
  s.src = 'https://translate.google.com/translate_a/element.js?cb=avGtInit'
  s.async = true
  document.body.appendChild(s)
}
function setSiteLang(code) {
  try { localStorage.setItem(PICKED, code) } catch { /* ignore */ }
  setLangCookie(code)
  location.reload()
}
function LangSwitch() {
  const [lang, setLang] = useState(readLang)
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (lang !== 'en') return loadTranslator()
    const auto = browserLang()
    if (auto) { try { localStorage.setItem(PICKED, auto) } catch { /* ignore */ } setLangCookie(auto); setLang(auto) }
  }, [lang])
  useEffect(() => {
    if (!open) return
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away)
    document.addEventListener('touchstart', away, { passive: true })
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('touchstart', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const current = LANGS.find(([v]) => v === lang) || LANGS[0]
  return (
    <div ref={box} translate="no" className="notranslate relative shrink-0 ml-auto -mr-1 sm:-mr-2">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
        aria-label="Choose language" title="Language / भाषा"
        className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold transition ${open ? 'bg-white/15 text-white' : 'text-white/85 hover:text-white hover:bg-white/10'}`}>
        <Globe size={12} aria-hidden="true" />
        <span className="max-w-[5.5rem] truncate">{lang === 'en' ? 'EN' : current[1]}</span>
        <ChevronDown size={12} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label="Language"
          className="animate-fade-in absolute right-0 top-full mt-1.5 z-50 w-64 max-h-[70vh] overflow-y-auto overscroll-contain rounded-2xl bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,40,30,.35)] ring-1 ring-ink-100">
          {LANGS.map(([v, label, name, where]) => {
            const on = v === lang
            return (
              <li key={v} role="option" aria-selected={on}>
                <button type="button" onClick={() => { setOpen(false); if (!on) setSiteLang(v) }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left transition ${on ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-sand-100'}`}>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold">{label}</span>
                    <span className={`block text-[10.5px] leading-tight truncate ${on ? 'text-brand-600' : 'text-ink-500'}`}>{v === 'en' ? 'English · All India' : `${name} · ${where}`}</span>
                  </span>
                  {on && <Check size={14} aria-hidden="true" className="shrink-0" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ---- New Year fireworks (celebration crackers): until 16 January 2027 ----
// A see-through canvas over the page: it never blocks clicks, pauses when the tab is hidden,
// starts after the page has loaded (no effect on load speed) and is skipped for visitors who
// ask their phone or computer for reduced motion. A few small bursts at a time, so the page
// stays easy to read.
const FIREWORKS_UNTIL = Date.parse('2027-01-16T00:00:00+05:30')
// Deep, saturated colours so bursts show on both the light page and the dark banners
const FW_COLORS = ['245,170,20', '255,115,0', '232,52,62', '226,70,160', '34,170,90', '40,120,230', '146,84,230']
function Fireworks() {
  const ref = useRef(null)
  useEffect(() => {
    if (Date.now() >= FIREWORKS_UNTIL) return
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas && canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0, h = 0, raf = 0, last = 0, started = false, nextLaunch = 0
    let rockets = [], sparks = []
    const small = () => w < 640
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const launch = () => {
      const x = w * (0.12 + Math.random() * 0.76)
      const ty = h * (0.12 + Math.random() * 0.38) // burst height
      rockets.push({ x, y: h + 6, vx: (Math.random() - 0.5) * 0.8, vy: -Math.sqrt(2 * 0.06 * (h + 6 - ty)), ty, c: FW_COLORS[(Math.random() * FW_COLORS.length) | 0] })
    }
    const burst = (r) => {
      const n = small() ? 34 : 60
      const c2 = Math.random() < 0.4 ? FW_COLORS[(Math.random() * FW_COLORS.length) | 0] : r.c
      const speed = small() ? 2.2 : 3
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.15
        const v = speed * (0.55 + Math.random() * 0.45)
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: 0.012 + Math.random() * 0.01, c: i % 3 === 0 ? c2 : r.c, s: 1.6 + Math.random() * 1.2 })
      }
    }
    const tick = (t) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 22) return // about 45 frames a second
      const step = last ? Math.min((t - last) / 16.7, 3) : 1
      last = t
      // Fade what was drawn before (keeps short trails on a transparent canvas)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.28)'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      ctx.shadowBlur = 6
      if (t > nextLaunch && rockets.length + (sparks.length ? 1 : 0) < 3) {
        launch()
        nextLaunch = t + 900 + Math.random() * 1600
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.x += r.vx * step; r.y += r.vy * step; r.vy += 0.06 * step
        ctx.shadowColor = 'rgba(' + r.c + ',0.8)'
        ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(' + r.c + ',0.95)'; ctx.fill()
        if (r.vy >= 0 || r.y <= r.ty) { burst(r); rockets.splice(i, 1) }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035 * step
        p.x += p.vx * step; p.y += p.vy * step
        p.life -= p.fade * step
        if (p.life <= 0) { sparks.splice(i, 1); continue }
        ctx.shadowColor = 'rgba(' + p.c + ',' + (p.life * 0.7).toFixed(3) + ')'
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(' + p.c + ',' + Math.min(1, p.life * 1.1).toFixed(3) + ')'; ctx.fill()
      }
      ctx.shadowBlur = 0
    }
    const start = () => { if (started || document.hidden) return; started = true; last = 0; raf = requestAnimationFrame(tick) }
    const stop = () => { started = false; cancelAnimationFrame(raf) }
    const onVis = () => (document.hidden ? stop() : start())
    resize()
    const begin = setTimeout(start, 1500)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearTimeout(begin); stop()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  if (Date.now() >= FIREWORKS_UNTIL) return null
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45]" />
}

function SoundToggle() {
  const [on, setOn] = useState(soundOn())
  const flip = () => { const v = !on; setOn(v); setSoundOn(v); if (v) playSound('inc') }
  return (
    <button onClick={flip} className="flex items-center gap-2 text-sm font-semibold text-ink-700">
      {on ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound effects: {on ? 'On' : 'Off'}
    </button>
  )
}
