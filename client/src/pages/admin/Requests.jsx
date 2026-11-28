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

const STATUSES = ['New', 'Contacted', 'Sourcing', 'Quoted', 'Fulfilled', 'Unavailable']
const TONE = {
  New: 'bg-brand-100 text-brand-800', Contacted: 'bg-pine-100 text-pine-800', Sourcing: 'bg-amber-100 text-amber-800',
  Quoted: 'bg-violet-100 text-violet-800', Fulfilled: 'bg-green-100 text-green-800', Unavailable: 'bg-ink-100 text-ink-700',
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
              <select value={r.status} onChange={(e) => upd.mutate({ id: r._id, status: e.target.value })}
                className="border border-ink-200 rounded-full px-3 py-1.5 text-sm font-semibold bg-white">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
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
