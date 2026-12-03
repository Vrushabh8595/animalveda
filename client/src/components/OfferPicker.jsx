import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TicketPercent, Loader2, PartyPopper, Sparkles } from 'lucide-react'
import { api } from '@/lib/api'
import { inr, OFFERS } from '@/lib/format'
import { savedReferral } from '@/lib/referral'
import { useAuth } from '@/store/auth'
import { useOffer, offerOptions } from '@/store/offer'
import { playSound, haptic } from '@/lib/feedback'

// "Choose your offer" dropdown for the cart and checkout. Exactly one offer per
// order, and nothing is applied until the customer picks one (so they see the
// saving): 10% off every order, the 12% first-order coupon, or a 15% referral. With `ctx` the server checks the choice right away (cart and
// checkout), so a wrong code is caught where it is entered.
export default function OfferPicker({ ctx, discount = 0, className = '', id = 'offer' }) {
  const user = useAuth((s) => s.user)
  const { choice, code, coupon, error, busy, pick, validate } = useOffer()
  const friendCode = savedReferral()
  const ref = useQuery({ queryKey: ['my-referral'], queryFn: () => api.get('/auth/me/referral'), enabled: !!user, staleTime: 30_000 })
  const credits = ref.data?.credits || 0
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const options = offerOptions({ credits, friendCode, typed: choice === 'code' ? code : '' })
  const value = options.some((o) => o.value === choice) ? choice : ''
  const potential = Math.round(((ctx?.subtotal || 0) * OFFERS.everyday) / 100)

  const choose = async (v, typedCode = '') => {
    if (v === 'enter') { setTyping(true); return }
    setTyping(false); haptic(8)
    pick(v, v === 'friend' ? friendCode : typedCode)
    if (v === 'everyday') playSound('success')
    else if (v && ctx) { if (await validate(ctx)) playSound('success') }
  }
  const applyTyped = () => { const c = draft.trim(); if (!c) return; setDraft(''); choose('code', c) }

  let status
  if (busy) status = <span className="text-ink-500 inline-flex items-center gap-1.5"><Loader2 size={13} className="animate-spin" /> Checking this offer…</span>
  else if (coupon) status = (
    <span key={`${choice}-${coupon.percent}`} className="nav-active-in inline-flex items-center gap-1.5 rounded-lg bg-green-50 text-green-800 px-2.5 py-1.5">
      <PartyPopper size={15} className="shrink-0" />
      <span>{coupon.label} applied{discount > 0 ? <>: you save <b>{inr(discount)}</b></> : ''} 🎉</span>
    </span>
  )
  else status = (
    <span className="inline-flex items-center gap-1.5 text-brand-700">
      <Sparkles size={14} className="shrink-0 animate-pulse" />
      {error ? <span role="alert" className="text-red-600">{error}</span>
        : <span>Pick an offer to save{potential > 0 ? <> <b>{inr(potential)}</b> or more</> : ''} on this order</span>}
    </span>
  )

  return (
    <div className={`card p-3.5 ${className}`}>
      <label htmlFor={id} className="font-bold text-sm flex items-center gap-2 mb-2">
        <TicketPercent size={16} className="text-brand-700" /> Choose your offer
      </label>
      <select id={id} value={typing ? 'enter' : value} onChange={(e) => choose(e.target.value)} disabled={busy}
        className={`w-full border rounded-xl px-3 py-2.5 text-sm font-semibold bg-white outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 disabled:opacity-60 transition-colors ${!value && !typing ? 'border-brand-400 text-brand-700 offer-nudge' : 'border-ink-200'}`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {typing && (
        <div className="mt-2 flex gap-2 animate-fade-in">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyTyped() } }} autoFocus
            placeholder="Coupon or referral code" aria-label="Coupon or referral code" maxLength={30} autoCapitalize="characters" autoCorrect="off" spellCheck="false"
            className="flex-1 min-w-0 border border-ink-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
          <button type="button" onClick={applyTyped} className="btn-primary !py-2 !px-4 text-sm shrink-0">Apply</button>
        </div>
      )}
      <p className="mt-2 text-xs font-semibold">{status}</p>
      <p className="mt-1 text-[11px] text-ink-500">Only one offer per order. You can use a different offer on your next order.</p>
    </div>
  )
}
