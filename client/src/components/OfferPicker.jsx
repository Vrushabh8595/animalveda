import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TicketPercent, Loader2, Check } from 'lucide-react'
import { api } from '@/lib/api'
import { inr, OFFERS } from '@/lib/format'
import { savedReferral } from '@/lib/referral'
import { useAuth } from '@/store/auth'
import { useOffer, offerOptions } from '@/store/offer'
import { playSound, haptic } from '@/lib/feedback'

// "Choose your offer" dropdown for the cart and checkout. Exactly one offer per
// order: 10% off every order by default, or the 12% first-order coupon, or a
// 15% referral. With `ctx` (checkout) the server checks the choice right away;
// in the cart it is a preview that checkout confirms.
export default function OfferPicker({ ctx, discount = 0, className = '' }) {
  const user = useAuth((s) => s.user)
  const { choice, code, coupon, error, busy, pick, validate } = useOffer()
  const friendCode = savedReferral()
  const ref = useQuery({ queryKey: ['my-referral'], queryFn: () => api.get('/auth/me/referral'), enabled: !!user, staleTime: 30_000 })
  const credits = ref.data?.credits || 0
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const options = offerOptions({ credits, friendCode, typed: choice === 'code' ? code : '' })
  const value = options.some((o) => o.value === choice) ? choice : 'everyday'

  const choose = async (v, typedCode = '') => {
    if (v === 'enter') { setTyping(true); return }
    setTyping(false); haptic(8)
    pick(v, v === 'friend' ? friendCode : typedCode)
    if (ctx && v !== 'everyday') { if (await validate(ctx)) playSound('success') }
  }
  const applyTyped = () => { const c = draft.trim(); if (!c) return; setDraft(''); choose('code', c) }

  const chosen = options.find((o) => o.value === value)
  let status
  if (busy) status = <span className="text-ink-500 inline-flex items-center gap-1.5"><Loader2 size={13} className="animate-spin" /> Checking this offer…</span>
  else if (error) status = <span role="alert" className="text-red-600">{error}</span>
  else if (value === 'everyday' || (ctx && coupon)) status = <span className="text-green-700 inline-flex items-center gap-1.5"><Check size={14} />{ctx && coupon ? coupon.label : `${OFFERS.everyday}% off applied`}{discount > 0 ? `: you save ${inr(discount)}` : ''}</span>
  else status = <span className="text-green-700">{chosen?.percent ? `${chosen.percent}% off` : 'Code'}{value === 'first' ? ' your first order' : value === 'friend' || value === 'reward' ? ' with referral' : ''} selected{discount > 0 ? `: you save about ${inr(discount)}` : ''}. We confirm it at checkout.</span>

  return (
    <div className={`card p-3.5 ${className}`}>
      <label htmlFor={ctx ? 'offer-checkout' : 'offer-cart'} className="font-bold text-sm flex items-center gap-2 mb-2">
        <TicketPercent size={16} className="text-brand-700" /> Choose your offer
      </label>
      <select id={ctx ? 'offer-checkout' : 'offer-cart'} value={typing ? 'enter' : value} onChange={(e) => choose(e.target.value)} disabled={busy}
        className="w-full border border-ink-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 disabled:opacity-60">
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
