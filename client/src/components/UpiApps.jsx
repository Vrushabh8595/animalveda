import { Mail, Phone, Clock3, RefreshCw } from 'lucide-react'
import { upiParams } from '@/lib/format'
import { SUPPORT_EMAIL } from './BlockedNotice'

// A plain upi:// link opens whatever app the phone has set as its default UPI app
// (often WhatsApp), with no choice. So on phones we list the apps and let the
// customer pick every time. Android: an intent:// link aimed at that app's
// package (opens the Play Store if it isn't installed). iPhone: each app's own
// link scheme. "Other UPI app" keeps the plain upi:// link for any other app.
const APPS = [
  { id: 'gpay', name: 'Google Pay', short: 'G', color: '#1a73e8', pkg: 'com.google.android.apps.nbu.paisa.user', ios: 'gpay://upi/pay' },
  { id: 'phonepe', name: 'PhonePe', short: 'Pe', color: '#5f259f', pkg: 'com.phonepe.app', ios: 'phonepe://pay' },
  { id: 'paytm', name: 'Paytm', short: 'P', color: '#00baf2', pkg: 'net.one97.paytm', ios: 'paytmmp://pay' },
  { id: 'bhim', name: 'BHIM', short: 'B', color: '#f47920', pkg: 'in.org.npci.upiapp', ios: null },
]

const platform = () => {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
  if (/Android/i.test(ua)) return 'android'
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document)) return 'ios'
  return 'other'
}

function appLink(app, query, os) {
  if (os === 'android') return `intent://pay?${query}#Intent;scheme=upi;package=${app.pkg};end`
  if (os === 'ios' && app.ios) return `${app.ios}?${query}`
  return null
}

export function UpiAppPicker({ amount, note, total }) {
  const os = platform()
  const query = upiParams({ amount, note })
  const apps = APPS.map((a) => ({ ...a, href: appLink(a, query, os) })).filter((a) => a.href)

  return (
    <div className="sm:hidden">
      <p className="text-xs font-bold text-ink-700 mb-2">Pay {total} with:</p>
      {/* One row that swipes sideways; the last chip peeks out so it reads as scrollable */}
      <div className="-mx-1 px-1 flex gap-2 overflow-x-auto no-scrollbar snap-x pb-0.5">
        {apps.map((a) => (
          <a key={a.id} href={a.href}
            className="snap-start shrink-0 flex items-center gap-2 rounded-xl border border-ink-200 bg-white pl-2 pr-3 py-2 font-bold text-[13px] text-ink-900 whitespace-nowrap active:scale-95 transition">
            <span aria-hidden="true" className="grid place-items-center w-7 h-7 rounded-full text-white text-[11px] font-black shrink-0" style={{ background: a.color }}>{a.short}</span>
            {a.name}
          </a>
        ))}
        <a href={`upi://pay?${query}`}
          className="snap-start shrink-0 flex items-center gap-2 rounded-xl border border-dashed border-ink-300 bg-white pl-2 pr-3 py-2 font-bold text-[13px] text-ink-700 whitespace-nowrap active:scale-95 transition">
          <span aria-hidden="true" className="grid place-items-center w-7 h-7 rounded-full bg-ink-100 text-ink-700 text-[11px] font-black shrink-0">UPI</span>
          Other UPI app
        </a>
      </div>
      <p className="text-[11px] text-ink-500 mt-1.5">
        If an app doesn’t open, it isn’t on your phone. Pick another or scan the QR. “Other UPI app” opens your phone’s default UPI app.
      </p>
    </div>
  )
}

// Shown after the customer enters their UTR, and on the order-placed page for UPI orders.
export function PaymentCheckNotice({ className = '' }) {
  return (
    <div className={`rounded-xl bg-brand-50 border border-brand-100 p-3.5 text-[13px] text-ink-700 space-y-2 text-left ${className}`}>
      <p className="flex gap-2 font-bold text-ink-900"><Clock3 size={16} className="shrink-0 mt-0.5 text-brand-600" /> Our team is checking your payment</p>
      <p>
        Once we match your UTR number, your order will be confirmed. You’ll get an email, and the order will update on the website
        (tap <span className="inline-flex items-center gap-1 font-semibold"><RefreshCw size={12} /> Refresh</span> in your profile’s Orders).
      </p>
      <p>
        Facing trouble? Call <a href="tel:+917620377278" className="font-bold text-brand-700 inline-flex items-center gap-1"><Phone size={12} />+91 76203 77278</a>, or email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-bold text-brand-700 inline-flex items-center gap-1"><Mail size={12} />{SUPPORT_EMAIL}</a>.
      </p>
      <p className="font-semibold text-ink-900">Your payment is safe: if your order can’t be confirmed, you get a full refund to the same UPI account.</p>
      <p className="text-ink-500">Sometimes it takes a little time, but our team will get back to you.</p>
    </div>
  )
}
