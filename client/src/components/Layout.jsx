import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import BottomNav from './BottomNav'
import { useSeo } from '@/lib/useSeo'
import { useTracking } from '@/lib/track'
import { useAuth } from '@/store/auth'
import { NotificationAlerts } from './Notifications'
import BlockedNotice from './BlockedNotice'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { captureReferral } from '@/lib/referral'

export default function Layout() {
  const { pathname, search } = useLocation()
  useEffect(() => { captureReferral(search) }, [search]) // ?ref=CODE share links
  useSeo()
  useTracking()
  // Checkout has its own sticky "place order" bar on phones
  const hideBottomNav = pathname === '/checkout'
  const user = useAuth((s) => s.user)
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Header />
      {user?.blocked && <BlockedNotice compact />}
      <main className="flex-1 bg-sand-50">
        <Outlet />
      </main>
      <Footer />
      {/* Phone spacer so the footer's last line clears the fixed bottom bar / checkout bar */}
      <div aria-hidden="true" className="lg:hidden bg-pine-900" style={{ height: `calc(${hideBottomNav ? '5.5rem' : '6.75rem'} + env(safe-area-inset-bottom))` }} />
      {!hideBottomNav && <BottomNav />}
      {!['/checkout', '/cart'].includes(pathname) && <WhatsAppButton />}
      {user && user.role !== 'admin' && <NotificationAlerts />}
      <PrivacyNotice hideBottomNav={hideBottomNav} />
      <ScrollRestoration />
    </div>
  )
}

// Small floating WhatsApp chat button (bottom-right). On phones it sits just
// above the bottom bar; it hides while the keyboard is open (hide-on-kb).
const WA_NUMBER = '917620377278'
function WhatsAppButton() {
  const href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Hi AnimalVeda, I have a question: ')}`
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with AnimalVeda on WhatsApp" title="Chat on WhatsApp"
      className="hide-on-kb group fixed z-30 right-3 lg:right-6 bottom-[var(--wa-bottom)] lg:bottom-6 grid place-items-center w-11 h-11 lg:w-[52px] lg:h-[52px] rounded-full bg-[#25D366] text-white shadow-[0_8px_20px_-6px_rgba(0,0,0,.35)] ring-2 ring-white hover:scale-105 active:scale-95 transition"
      style={{ '--wa-bottom': 'calc(5.9rem + env(safe-area-inset-bottom))' }}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="w-6 h-6 lg:w-7 lg:h-7" fill="currentColor">
        <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.3.67 4.44 1.82 6.26L4 29l8.06-1.76a12.2 12.2 0 0 0 3.98.66C22.68 27.9 28 22.57 28 16S22.68 3 16.04 3Zm0 22.7c-1.24 0-2.45-.22-3.6-.65l-.26-.1-4.78 1.04 1.08-4.6-.17-.27A9.62 9.62 0 0 1 6.4 14.9c0-5.25 4.33-9.5 9.64-9.5 5.3 0 9.6 4.25 9.6 9.5 0 5.4-4.3 10.8-9.6 10.8Zm5.28-7.12c-.29-.14-1.71-.83-1.97-.93-.27-.1-.46-.14-.65.14-.2.29-.75.93-.92 1.12-.17.19-.34.21-.63.07-.29-.14-1.22-.44-2.32-1.41-.86-.76-1.44-1.7-1.6-1.98-.17-.29-.02-.44.13-.58.13-.13.29-.33.43-.5.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.14-.65-1.55-.89-2.12-.23-.56-.47-.48-.65-.49h-.55c-.19 0-.5.07-.77.36-.26.28-1 .98-1 2.38 0 1.4 1.03 2.76 1.17 2.95.14.19 2.02 3.08 4.9 4.32.68.29 1.22.47 1.63.6.69.22 1.31.19 1.8.12.55-.08 1.71-.7 1.95-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33Z" />
      </svg>
    </a>
  )
}

// First-visit privacy notice: says plainly what we collect and why, with a link to
// the full policy. Shown once; the choice is remembered in this browser.
const NOTICE_KEY = 'animalveda-privacy-ok'
function PrivacyNotice({ hideBottomNav }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    try { if (!localStorage.getItem(NOTICE_KEY)) { const t = setTimeout(() => setShow(true), 1500); return () => clearTimeout(t) } } catch { /* storage blocked: skip */ }
  }, [])
  if (!show) return null
  const ok = () => { try { localStorage.setItem(NOTICE_KEY, new Date().toISOString()) } catch { /* ignore */ } setShow(false) }
  return (
    <div role="dialog" aria-label="Privacy notice"
      className="animate-fade-in fixed z-40 left-3 right-3 text-[13px] sm:text-sm lg:left-6 lg:right-auto lg:max-w-md lg:bottom-6 bottom-[var(--pn-bottom)] rounded-2xl bg-white p-4 shadow-[0_16px_40px_-12px_rgba(15,40,30,.45)] ring-1 ring-ink-100 text-ink-700"
      style={{ '--pn-bottom': `calc(${hideBottomNav ? '5.5rem' : '5.9rem'} + env(safe-area-inset-bottom))` }}>
      <p className="font-bold text-ink-900">Your privacy</p>
      <p className="mt-1 leading-relaxed">We use cookies to keep you signed in and count visits (Google Analytics), your address to deliver orders, and your location only if you tap “Use my current location”. We never sell your data.</p>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={ok} className="btn-primary !py-2 !px-5">OK, got it</button>
        <Link to="/privacy-policy" onClick={ok} className="font-semibold text-brand-600 hover:text-brand-700 px-2 py-2">Privacy policy</Link>
      </div>
    </div>
  )
}
