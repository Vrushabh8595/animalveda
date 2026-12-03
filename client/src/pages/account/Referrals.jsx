import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Gift, Copy, Check, Share2, Users, TicketPercent } from 'lucide-react'
import { api } from '@/lib/api'

// Refer & earn: the customer's own code + share link, and rewards to use
export default function Referrals() {
  const q = useQuery({ queryKey: ['my-referral'], queryFn: () => api.get('/auth/me/referral'), staleTime: 0 })
  const d = q.data || {}
  const link = d.code ? `${location.origin}/?ref=${d.code}` : ''
  const [copied, setCopied] = useState('')
  const copy = async (what, text) => { try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 1600) } catch { /* ignore */ } }
  const message = d.code ? `Get ${d.friendPercent || 15}% off your first order at AnimalVeda (pet medicine, food & care) with my code ${d.code}: ${link}` : ''
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'AnimalVeda', text: message }) } catch { /* cancelled */ } }
    else copy('msg', message)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Refer &amp; earn</h1>
        <p className="text-ink-500 text-sm mt-1">Share your code. Your friend gets <b>{d.friendPercent || 15}% off</b> their first order, and when it’s delivered you get <b>{d.rewardPercent || 15}% off</b> a later order.</p>
      </div>

      <div className="card p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Your referral code</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="font-mono text-2xl font-extrabold tracking-wider text-brand-700">{q.isLoading ? '…' : d.code || 'Couldn’t load'}</span>
          <button onClick={() => copy('code', d.code)} disabled={!d.code} className="btn-ghost !py-1.5 !px-3 text-sm">{copied === 'code' ? <Check size={15} /> : <Copy size={15} />} {copied === 'code' ? 'Copied' : 'Copy code'}</button>
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-500">Share link</p>
        <p className="mt-1 text-sm break-all text-ink-700">{link || '…'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={share} disabled={!d.code} className="btn-primary !py-2 !px-4 text-sm"><Share2 size={15} /> {copied === 'msg' ? 'Message copied' : 'Share with friends'}</button>
          <button onClick={() => copy('link', link)} disabled={!link} className="btn-ghost !py-2 !px-4 text-sm">{copied === 'link' ? <Check size={15} /> : <Copy size={15} />} {copied === 'link' ? 'Copied' : 'Copy link'}</button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-5 flex items-start gap-3">
          <span className="w-10 h-10 rounded-full bg-green-100 text-green-700 grid place-items-center shrink-0"><Gift size={20} /></span>
          <div>
            <p className="text-2xl font-extrabold">{d.credits ?? 0}</p>
            <p className="text-sm text-ink-500">reward{d.credits === 1 ? '' : 's'} ready to use ({d.rewardPercent || 15}% off one order each). Tap <b>Use my referral reward</b> at checkout.</p>
          </div>
        </div>
        <div className="card p-5 flex items-start gap-3">
          <span className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 grid place-items-center shrink-0"><Users size={20} /></span>
          <div>
            <p className="text-2xl font-extrabold">{d.friends ?? 0}</p>
            <p className="text-sm text-ink-500">friend{d.friends === 1 ? '' : 's'} ordered with your code · {d.rewarded ?? 0} delivered so far</p>
          </div>
        </div>
      </div>

      <div className="card p-4 text-sm text-ink-700 flex gap-3">
        <TicketPercent size={18} className="text-brand-700 shrink-0 mt-0.5" />
        <p>Only one offer works per order: the everyday 10% off, a coupon code (like NewAnimalVeda), a friend’s referral code, <i>or</i> your referral reward. A code or reward replaces the everyday 10%, it isn’t added on top. Use another offer on your next order. Referral codes work on a friend’s first order only, and you can’t use your own code.</p>
      </div>
    </div>
  )
}
