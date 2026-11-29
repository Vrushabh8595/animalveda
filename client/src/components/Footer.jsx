import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Phone, Mail, Clock, MessageCircle, Share2, Check, Camera, ArrowRight, ShieldCheck, Truck, RotateCcw, Stethoscope } from 'lucide-react'
import Logo from './Logo'
import { categories } from '@/data/products'

const PHONES = ['7620377278', '8982826363']
const CAT_EMOJI = { 'dry-food': '🦴', 'wet-food': '🍲', treats: '🍪', 'collars-leashes': '🦮', health: '💊', apparel: '🧥', bedding: '🛏️' }

const COLS = [
  { h: 'Quick links', links: [['All products', '/products'], ['Today’s offers', '/offers'], ['Request a medicine', '/request-medicine'], ['Under ₹300', '/products?sort=price-asc'], ['My orders', '/account'], ['Wishlist', '/wishlist']] },
  { h: 'Help', links: [['Track order', '/account'], ['Shipping policy', '/shipping-policy'], ['Refund & returns', '/refund-policy'], ['Contact us', '/contact-us']] },
  { h: 'Company', links: [['About AnimalVeda', '/about-us'], ['Pet care blog', '/blog'], ['Privacy policy', '/privacy-policy'], ['Terms & conditions', '/terms-and-conditions']] },
]
const ANIMALS = [['🐕', 'Dogs'], ['🐈', 'Cats'], ['🐄', 'Cattle'], ['🐐', 'Goats'], ['🐓', 'Poultry'], ['🐎', 'Horses'], ['🦜', 'Birds']]

export default function Footer() {
  return (
    <footer className="mt-32 bg-pine-900 text-white/75">
      {/* Request CTA band */}
      <div className="container-x relative -mt-16 sm:-mt-12">
        <Link to="/request-medicine"
          className="group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 rounded-[1.6rem] bg-gradient-to-r from-brand-500 to-brand-600 text-white p-5 sm:px-8 sm:py-6 shadow-[0_20px_40px_-20px_rgba(224,100,2,.8)]">
          <span className="grid place-items-center w-12 h-12 rounded-2xl bg-white/20 shrink-0"><Camera size={22} /></span>
          <div className="flex-1">
            <p className="font-display text-xl sm:text-2xl font-semibold leading-tight">Can’t find a medicine for your animal?</p>
            <p className="text-white/85 text-sm mt-0.5">Send us a photo of the label or prescription. We’ll source it and call you back.</p>
          </div>
          <span className="inline-flex items-center gap-2 bg-white text-brand-700 font-extrabold text-sm px-5 py-2.5 rounded-full w-fit group-hover:gap-3 transition-all">
            Request now <ArrowRight size={16} />
          </span>
        </Link>
      </div>

      <div className="container-x pt-8">
        {/* Trust strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pb-10 border-b border-white/10">
          {[[Truck, 'Free delivery', 'On orders over ₹999'], [RotateCcw, 'Easy returns', 'Within 7 days'], [ShieldCheck, 'Secure payments', 'UPI & Cash on delivery'], [Stethoscope, 'Vet-approved', 'Genuine products only']].map(([Icon, h, s]) => (
            <div key={h} className="flex items-center gap-3 rounded-2xl bg-white/5 ring-1 ring-white/10 p-3 sm:p-4">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-brand-500/15 text-brand-300 shrink-0"><Icon size={19} /></span>
              <div className="min-w-0"><p className="font-bold text-white text-sm">{h}</p><p className="text-white/55 text-xs">{s}</p></div>
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className="py-12 grid gap-x-8 gap-y-10 grid-cols-2 md:grid-cols-4 lg:grid-cols-12">
          {/* Brand + contact */}
          <div className="col-span-2 md:col-span-4 lg:col-span-4">
            <Logo light className="h-10" />
            <p className="text-sm text-white/60 max-w-sm mt-4 leading-relaxed">
              Vet medicines, nutrition and everyday care for pets, livestock and every animal you love, delivered across India.
            </p>
            <div className="mt-6 max-w-sm rounded-2xl bg-white/[0.04] ring-1 ring-white/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-white font-bold text-sm">Talk to us</p>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-green-300 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Open 7 days a week
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {PHONES.map((p) => (
                  <a key={p} href={`tel:${p}`} className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-brand-500 text-white font-semibold text-[13px] px-2 py-2.5 transition whitespace-nowrap">
                    <Phone size={14} className="shrink-0" /> {p}
                  </a>
                ))}
              </div>
              <a href="mailto:care@animalveda.com" className="mt-3 flex items-center gap-2 text-sm text-white/80 hover:text-brand-300 transition">
                <Mail size={14} className="shrink-0" /> care@animalveda.com
              </a>
              <p className="mt-2 flex items-start gap-2 text-xs text-white/50 leading-relaxed">
                <Clock size={14} className="shrink-0 mt-px" /> Missed our call or no reply yet? We usually get back to you within 2 to 3 days.
              </p>
            </div>
            <SocialButtons />
          </div>

          <FooterCol title="Shop by category" links={categories.map((c) => [c.name, `/category/${c.slug}`, CAT_EMOJI[c.slug] || '🐾'])} />
          {COLS.map((c) => <FooterCol key={c.h} title={c.h} links={c.links} />)}
        </div>

        {/* Animals we serve */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 py-5 border-t border-white/10">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/40 shrink-0">We care for</span>
          <div className="flex flex-wrap gap-2">
            {ANIMALS.map(([em, a]) => (
              <span key={a} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 bg-white/5 ring-1 ring-white/10 rounded-full px-3 py-1">{em} {a}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <span>© {new Date().getFullYear()} AnimalVeda. All rights reserved. Made with ❤️ in India.</span>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="mr-1">We accept</span>
            {['UPI', 'GPay', 'PhonePe', 'Paytm', 'Cash on delivery'].map((m) => (
              <span key={m} className="bg-white/5 ring-1 ring-white/15 text-white/80 font-semibold rounded-md px-2 py-1">{m}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

// One link column (title + links). On phones two columns sit side by side.
function FooterCol({ title, links }) {
  return (
    <div className="lg:col-span-2 min-w-0">
      <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-300 mb-4">{title}</h4>
      <ul className="space-y-2.5 text-sm">
        {links.map(([label, to, emoji]) => (
          <li key={label}>
            <Link to={to} className="inline-flex items-center gap-2 text-white/70 hover:text-white transition">
              {emoji && <span className="text-sm leading-none w-4 text-center">{emoji}</span>}{label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Chat on WhatsApp · share the website · email us
function SocialButtons() {
  const [copied, setCopied] = useState(false)
  const site = typeof window !== 'undefined' ? window.location.origin : 'https://animalveda.com'
  const share = async () => {
    const data = { title: 'AnimalVeda', text: 'Vet medicines, food and care for every animal, delivered across India 🐾', url: site }
    try {
      if (navigator.share) { await navigator.share(data); return }
    } catch (e) { if (e?.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(site); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { window.prompt('Copy this link:', site) }
  }
  const cls = 'relative inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-brand-500 px-3.5 py-2 text-xs font-bold text-white transition'
  return (
    <div className="flex gap-2 mt-5">
      <a href={`https://wa.me/91${PHONES[0]}?text=${encodeURIComponent('Hi AnimalVeda! I have a question.')}`} target="_blank" rel="noopener noreferrer" className={cls} aria-label="Chat with us on WhatsApp" title="Chat on WhatsApp">
        <MessageCircle size={15} /> WhatsApp
      </a>
      <button type="button" onClick={share} className={cls} aria-label="Share AnimalVeda" title={copied ? 'Link copied!' : 'Share this website'}>
        {copied ? <Check size={15} /> : <Share2 size={15} />} {copied ? 'Copied' : 'Share'}
        {copied && <span role="status" className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-white text-pine-900 text-[11px] font-bold px-2 py-1 animate-fade-in">Link copied!</span>}
      </button>
      <a href={`mailto:care@animalveda.com?subject=${encodeURIComponent('Hello AnimalVeda')}`} className={cls} aria-label="Email us" title="Email us">
        <Mail size={15} /> Email
      </a>
    </div>
  )
}
