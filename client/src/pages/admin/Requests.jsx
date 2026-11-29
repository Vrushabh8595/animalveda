import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Phone, MessageCircle, X, MapPin, Copy, Check, Send } from 'lucide-react'
import { api } from '@/lib/api'

// Google Maps link for the delivery person: exact GPS pin if the customer shared
// their current location, otherwise a search for the typed address.
const mapLink = (r) => {
  if (typeof r.lat === 'number' && typeof r.lon === 'number') return `https://www.google.com/maps?q=${r.lat},${r.lon}`
  const q = [r.address, r.city, r.state, r.pincode].filter(Boolean).join(', ')
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''
}

function Location({ r }) {
  const [copied, setCopied] = useState(false)
  const link = mapLink(r)
  const where = [r.address, r.city, r.state].filter(Boolean).join(', ') + (r.pincode ? ` – ${r.pincode}` : '')
  if (!where.trim() && !link) return null
  const pinned = typeof r.lat === 'number'
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ } }
  const share = `Delivery for ${r.name} (${r.phone})${where.trim() ? `\n${where}` : ''}\n${link}`
  return (
    <div className="mt-3 rounded-xl bg-pine-50 ring-1 ring-pine-100 p-3">
      <p className="text-sm text-ink-800 flex gap-2"><MapPin size={16} className="text-pine-700 shrink-0 mt-0.5" />
        <span>{where.trim() || 'Location pin only'}
          <span className="block text-[11px] font-semibold text-pine-700 mt-0.5">{pinned ? `📍 Exact GPS pin${r.accuracy ? ` (±${r.accuracy} m)` : ''}` : r.locationSource === 'saved' ? 'Saved address' : 'Typed address (map search)'}</span>
        </span>
      </p>
      {link && (
        <div className="flex flex-wrap gap-2 mt-2.5">
          <a href={link} target="_blank" rel="noreferrer" className="btn-ghost !py-1.5 !px-3 text-xs"><MapPin size={13} /> Open map</a>
          <button type="button" onClick={copy} className="btn-ghost !py-1.5 !px-3 text-xs">{copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy map link'}</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer" className="btn-ghost !py-1.5 !px-3 text-xs"><Send size={13} /> Send to delivery boy</a>
        </div>
      )}
    </div>
  )
}

const STATUSES = ['New', 'Contacted', 'Sourcing', 'Quoted', 'Fulfilled', 'Unavailable', 'Cancelled']
const OPEN = ['New', 'Contacted', 'Sourcing', 'Quoted']
const CANCEL_REASONS = ['Product not available', 'Customer asked to cancel', 'Could not reach the customer', 'Other']
// Message the customer sees (in-app alert) and that we send on WhatsApp
const sorryText = (r, reason) => reason === 'Product not available'
  ? `Sorry, ${r.product || 'the product you asked for'} is not available right now, so we have cancelled your request ${r.ref}. Please send another request or call us if you need something similar.`
  : `Your request ${r.ref}${r.product ? ` for ${r.product}` : ''} has been cancelled. Reason: ${reason}.`
const TONE = {
  New: 'bg-brand-100 text-brand-800', Contacted: 'bg-pine-100 text-pine-800', Sourcing: 'bg-amber-100 text-amber-800',
  Quoted: 'bg-violet-100 text-violet-800', Fulfilled: 'bg-green-100 text-green-800', Unavailable: 'bg-ink-100 text-ink-700',
  Cancelled: 'bg-red-100 text-red-700',
}

export default function Requests() {
  const qc = useQueryClient()
  const [status, setStatus] = useState('')
  const [zoom, setZoom] = useState(null)
  const q = useQuery({ queryKey: ['requests', status], queryFn: () => api.get(`/admin/requests${status ? `?status=${encodeURIComponent(status)}` : ''}`) })
  const upd = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/requests/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  })
  const list = q.data?.requests || []
  const [cancelling, setCancelling] = useState(null) // request _id with the cancel panel open

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Product requests</h1>
      <p className="text-ink-500 text-sm mb-5">Medicines / food / custom items customers asked us to source.</p>

      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5">
        {['', ...STATUSES].map((s) => (
          <button key={s || 'all'} onClick={() => setStatus(s)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-bold border ${status === s ? 'bg-pine-800 text-white border-pine-800' : 'bg-white border-ink-200'}`}>{s || 'All'}</button>
        ))}
      </div>

      {q.isLoading && <p className="text-ink-500">Loading…</p>}
      {q.isError && <p className="text-red-600 text-sm">Couldn’t load requests: {q.error.message}</p>}
      {!q.isLoading && !q.isError && list.length === 0 && <div className="card p-10 text-center text-ink-500">No requests yet.</div>}

      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((r) => (
          <div key={r._id} className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-ink-500 font-mono">{r.ref} · {new Date(r.createdAt).toLocaleString('en-IN')}</p>
                <p className="font-extrabold text-lg leading-tight mt-0.5">{r.product || 'Photo request'}</p>
                <p className="text-sm text-ink-700">{r.need} for {r.animal === 'Other' ? (r.animalOther || 'Other animal') : r.animal}{r.brand ? ` · ${r.brand}` : ''}{r.strength ? ` · ${r.strength}` : ''}{r.quantity ? ` · qty ${r.quantity}` : ''}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${TONE[r.status]}`}>{r.status}</span>
                {r.urgency === 'Urgent' && <span className="text-xs font-bold text-red-600">⚡ Urgent</span>}
              </div>
            </div>
            {r.status === 'Cancelled' && (
                <div className="text-sm text-red-700 bg-red-50 rounded-xl px-3 py-2 mt-3">
                  <b>Cancelled {r.cancelledBy === 'customer' ? 'by the customer' : r.cancelledBy === 'admin' ? 'by admin' : ''}</b>{r.cancelReason ? `: ${r.cancelReason}` : ''}
                  {r.cancelledBy === 'admin' && (
                    <a href={`https://wa.me/91${r.phone}?text=${encodeURIComponent(sorryText(r, r.cancelReason))}`} target="_blank" rel="noreferrer"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-green-700"><MessageCircle size={13} /> Send the sorry message on WhatsApp</a>
                  )}
                </div>
              )}
              {r.details && <p className="text-sm text-ink-700 bg-sand-50 rounded-xl p-3 mt-3 whitespace-pre-wrap">{r.details}</p>}
            {r.photos?.length > 0 && (
              <div className="flex gap-2 mt-3">
                {r.photos.map((src, i) => (
                  <button key={i} onClick={() => setZoom(src)}><img src={src} alt="" className="w-20 h-20 rounded-xl object-cover ring-1 ring-ink-100" /></button>
                ))}
              </div>
            )}
            <Location r={r} />
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-ink-100">
              <span className="text-sm font-semibold mr-auto">{r.name} · {r.phone}{r.city ? ` · ${r.city}` : ''} {r.pincode}</span>
              <a href={`tel:${r.phone}`} className="btn-ghost !py-1.5 !px-3 text-sm"><Phone size={14} /> Call</a>
              <a href={`https://wa.me/91${r.phone}`} target="_blank" rel="noreferrer" className="btn-ghost !py-1.5 !px-3 text-sm"><MessageCircle size={14} /> WhatsApp</a>
              {OPEN.includes(r.status) && cancelling !== r._id && (
                  <button onClick={() => setCancelling(r._id)} className="btn-ghost !py-1.5 !px-3 text-sm !text-red-600 !border-red-200"><X size={14} /> Cancel</button>
                )}
                <select value={r.status} onChange={(e) => e.target.value === 'Cancelled' ? setCancelling(r._id) : upd.mutate({ id: r._id, status: e.target.value })}
                className="border border-ink-200 rounded-full px-3 py-1.5 text-sm font-semibold bg-white">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            {cancelling === r._id && <CancelPanel r={r} onClose={() => setCancelling(null)} onDone={() => { setCancelling(null); qc.invalidateQueries({ queryKey: ['requests'] }) }} />}
          </div>
        ))}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 bg-black/80 grid place-items-center p-4" onClick={() => setZoom(null)}>
          <button className="absolute top-4 right-4 text-white" aria-label="Close"><X /></button>
          <img src={zoom} alt="" className="max-w-full max-h-full rounded-xl" />
        </div>
      )}
    </div>
  )
}

// Cancel a request with a reason. The customer gets an in-app alert (if they were
// signed in), and a WhatsApp message opens ready to send.
function CancelPanel({ r, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const final = reason === 'Other' ? other.trim() : reason
  const msg = final ? sorryText(r, final) : ''
  const cancel = useMutation({
    mutationFn: () => api.patch(`/admin/requests/${r._id}`, { status: 'Cancelled', note: final, message: msg }),
    onSuccess: () => {
      window.open(`https://wa.me/91${r.phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
      onDone()
    },
  })
  return (
    <div className="mt-3 rounded-xl bg-red-50 ring-1 ring-red-100 p-3">
      <p className="font-bold text-sm">Cancel request {r.ref}</p>
      <div className="flex flex-wrap gap-2 mt-2">
        {CANCEL_REASONS.map((c) => (
          <button key={c} type="button" onClick={() => setReason(c)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${reason === c ? 'bg-red-600 text-white border-red-600' : 'bg-white border-ink-200'}`}>{c}</button>
        ))}
      </div>
      {reason === 'Other' && (
        <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={150} placeholder="Reason"
          className="mt-2 w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-red-400" />
      )}
      {msg && <p className="text-xs text-ink-700 bg-white rounded-lg p-2.5 mt-2"><b>Message to customer:</b> {msg}</p>}
      {cancel.isError && <p className="text-xs text-red-600 mt-1">{cancel.error.message}</p>}
      <div className="flex flex-wrap justify-end gap-2 mt-3">
        <button type="button" onClick={onClose} className="btn-ghost !py-1.5 !px-3 !text-sm">Keep request</button>
        <button type="button" disabled={final.length < 2 || cancel.isPending} onClick={() => cancel.mutate()}
          className="btn-primary !py-1.5 !px-3 !text-sm !bg-red-600 hover:!bg-red-700 disabled:opacity-50">
          {cancel.isPending ? 'Cancelling…' : 'Cancel & message on WhatsApp'}
        </button>
      </div>
    </div>
  )
}
