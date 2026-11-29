import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Camera, PackageSearch } from 'lucide-react'
import { api } from '@/lib/api'
import RefreshButton from './RefreshButton'

const OPEN = ['New', 'Contacted', 'Sourcing', 'Quoted'] // can still be cancelled
const TONE = {
  New: 'bg-brand-100 text-brand-800', Contacted: 'bg-pine-100 text-pine-800', Sourcing: 'bg-amber-100 text-amber-800',
  Quoted: 'bg-violet-100 text-violet-800', Fulfilled: 'bg-green-100 text-green-800', Unavailable: 'bg-ink-100 text-ink-700',
  Cancelled: 'bg-red-100 text-red-700',
}
const CANCEL_REASONS = ['Found it somewhere else', 'No longer needed', 'Price is too high', 'Taking too long', 'Other']

// Product / medicine requests the customer sent ("Request a medicine")
export default function MyRequests() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['my-requests'], queryFn: () => api.get('/requests/mine'), staleTime: 0, refetchOnWindowFocus: true })
  const list = q.data?.requests || []

  // Link requests this browser sent before signing in (ref + phone saved on the device)
  const claimed = useRef(false)
  useEffect(() => {
    if (claimed.current) return
    claimed.current = true
    let items = []
    try { items = JSON.parse(localStorage.getItem('animalveda-requests') || '[]') } catch { /* ignore */ }
    items = items.filter((r) => r?.ref && /^\d{10}$/.test(r.phone || '')).map((r) => ({ ref: r.ref, phone: r.phone })).slice(0, 20)
    if (!items.length) return
    api.post('/requests/claim', { items })
      .then((r) => { if (r?.linked) qc.invalidateQueries({ queryKey: ['my-requests'] }) })
      .catch(() => {})
  }, [qc])

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
        <h1 className="text-2xl sm:text-3xl">My Requests</h1>
        <RefreshButton />
      </div>
      {q.isLoading ? (
        <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="card h-28 animate-pulse" />)}</div>
      ) : q.isError ? (
        <div className="card p-8 text-center text-ink-500 text-sm">
          Couldn’t load your requests right now.
          <button onClick={() => q.refetch()} className="block mx-auto mt-3 text-brand-600 font-semibold">Try again</button>
        </div>
      ) : list.length === 0 ? (
        <div className="card p-10 text-center text-ink-500">
          <PackageSearch size={40} className="mx-auto mb-3 text-brand-400" />
          No requests yet. Can’t find a medicine or product?
          <Link to="/request-medicine" className="mt-3 mx-auto w-fit btn-primary !py-2 !px-4 !text-sm"><Camera size={15} /> Request it</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((r) => <RequestCard key={r.ref} r={r} />)}
          <Link to="/request-medicine" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 pt-1"><Camera size={15} /> Request another product</Link>
        </div>
      )}
    </div>
  )
}

function RequestCard({ r }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const final = reason === 'Other' ? other.trim() : reason
  const cancel = useMutation({
    mutationFn: () => api.post(`/requests/${encodeURIComponent(r.ref)}/cancel`, { reason: final }),
    onSuccess: () => { setOpen(false); qc.invalidateQueries({ queryKey: ['my-requests'] }) },
  })
  const what = [r.need, r.animal === 'Other' ? r.animalOther : r.animal, r.brand, r.strength, r.quantity && `qty ${r.quantity}`].filter(Boolean).join(' · ')

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-ink-500 font-mono">{r.ref} · {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          <p className="font-bold mt-0.5 truncate">{r.product || 'Photo request'}</p>
          {what && <p className="text-sm text-ink-500 truncate">{what}</p>}
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${TONE[r.status] || TONE.New}`}>{r.status}</span>
      </div>

      {r.status === 'Cancelled' && (
        <p className="text-sm text-ink-700 bg-sand-50 rounded-xl px-3 py-2 mt-3">
          {r.cancelledBy === 'admin'
            ? r.cancelReason === 'Product not available'
              ? 'Sorry, this product is not available right now, so we cancelled your request.'
              : `Cancelled by AnimalVeda${r.cancelReason ? `: ${r.cancelReason}` : ''}.`
            : `You cancelled this request${r.cancelReason ? `: ${r.cancelReason}` : ''}.`}
        </p>
      )}
      {r.status === 'Unavailable' && (
        <p className="text-sm text-ink-700 bg-sand-50 rounded-xl px-3 py-2 mt-3">Sorry, we couldn’t find this product right now.</p>
      )}

      {OPEN.includes(r.status) && !open && (
        <div className="flex justify-end mt-3">
          <button onClick={() => setOpen(true)} className="btn-ghost !py-1.5 !px-3 !text-sm !text-red-600 !border-red-200">Cancel request</button>
        </div>
      )}
      {open && (
        <div className="mt-3 pt-3 border-t border-ink-100">
          <p className="text-sm font-semibold">Why do you want to cancel?</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {CANCEL_REASONS.map((c) => (
              <button key={c} type="button" onClick={() => setReason(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${reason === c ? 'bg-red-600 text-white border-red-600' : 'bg-white border-ink-200'}`}>{c}</button>
            ))}
          </div>
          {reason === 'Other' && (
            <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={200} placeholder="Tell us why"
              className="mt-2 w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400" />
          )}
          {cancel.isError && <p role="alert" className="text-sm text-red-600 mt-2">{cancel.error.message}</p>}
          <div className="flex justify-end gap-2 mt-3">
            <button type="button" onClick={() => { setOpen(false); cancel.reset() }} className="btn-ghost !py-1.5 !px-3 !text-sm">Keep it</button>
            <button type="button" disabled={final.length < 2 || cancel.isPending} onClick={() => cancel.mutate()}
              className="btn-primary !py-1.5 !px-3 !text-sm !bg-red-600 hover:!bg-red-700 disabled:opacity-50">
              {cancel.isPending ? 'Cancelling…' : 'Cancel request'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
