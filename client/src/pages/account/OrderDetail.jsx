import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, XCircle, RotateCcw, ImagePlus, X } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useOrders } from '@/store/orders'
import { api } from '@/lib/api'
import { normOrder } from '@/lib/myOrders'
import { inr, STATUS_FLOW } from '@/lib/format'
import RefreshButton from './RefreshButton'
import StatusBadge, { PaymentBadge } from '@/components/StatusBadge'

export default function OrderDetail() {
  const { orderNo } = useParams()
  const local = useOrders((s) => s.get(orderNo))
  const q = useQuery({ queryKey: ['my-order', orderNo], queryFn: () => api.get(`/orders/no/${encodeURIComponent(orderNo)}`), retry: false, staleTime: 0, refetchOnWindowFocus: true, refetchInterval: 60_000 })
  const order = q.data ? normOrder(q.data) : local ? normOrder(local) : null
  if (q.isLoading && !local) return <div className="card h-40 animate-pulse" />
  if (!order) return <div className="card p-12 text-center text-ink-500">Order not found. <Link to="/account" className="text-brand-600 font-semibold">My orders</Link></div>

  const doneIndex = STATUS_FLOW.indexOf(order.status)
  const rejected = order.status === 'Payment Rejected'
  const ended = ['Cancelled', 'Returned'].includes(order.status) ? order.status : null
  const lastNote = [...(order.statusHistory || [])].reverse().find((h) => h.status === order.status)?.note

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Link to="/account" className="text-sm text-brand-600 font-semibold">← All orders</Link>
        <RefreshButton />
      </div>
      <div className="flex items-center gap-3 flex-wrap mt-2 mb-6">
        <h1 className="text-2xl sm:text-3xl break-all">{order.orderNo}</h1>
        <StatusBadge status={order.status} />
        <PaymentBadge payment={order.payment} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
        <div className="space-y-6 min-w-0">
          {/* Timeline */}
          {!rejected && !ended && (
            <section className="card p-5">
              <h2 className="font-bold mb-4">Order status</h2>
              <ol className="space-y-4">
                {STATUS_FLOW.map((step, i) => {
                  const done = i <= doneIndex
                  return (
                    <li key={step} className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold ${done ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-500'}`}>
                        {done ? <Check size={15} /> : i + 1}
                      </span>
                      <span className={`text-sm ${done ? 'font-bold text-ink-900' : 'text-ink-500'}`}>{step}</span>
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
          {ended && (
            <section className="card p-5 bg-ink-50 border-ink-200">
              <p className="font-bold text-ink-900">Order {ended === 'Cancelled' ? 'cancelled' : 'returned'}</p>
              <p className="text-sm text-ink-700 mt-1">
                {ended === 'Cancelled'
                  ? 'This order has been cancelled. If you already paid by UPI, the amount will be refunded to your account within 5 to 7 working days.'
                  : 'This order was returned. Your refund is being processed.'}
                {lastNote ? ` Note: ${lastNote}` : ''}
              </p>
              <Link to="/contact-us" className="inline-block text-sm font-bold text-brand-600 mt-2">Need help? Contact us →</Link>
            </section>
          )}
          {rejected && (
            <section className="card p-5 bg-red-50 border-red-200">
              <p className="font-bold text-red-700">{order.payment?.advance ? 'Delivery charge payment was rejected' : 'Payment was rejected'}</p>
              {order.payment?.rejectReason && <p className="text-sm text-red-800 mt-2 bg-white/70 rounded-lg px-3 py-2"><b>Reason:</b> {order.payment.rejectReason}</p>}
              <p className="text-sm text-red-600 mt-2">We couldn’t verify the UPI reference (UTR) {order.payment?.utr ? <b className="font-mono">{order.payment.utr}</b> : null}. If you have paid, call or WhatsApp <a href="tel:+917620377278" className="font-bold underline">7620377278</a> with your payment screenshot and we’ll sort it out.</p>
            </section>
          )}

          {/* Cancel / return (signed-in customer's own order) */}
          {q.data && <OrderActions order={order} />}

          {/* Items */}
          <section className="card p-5">
            <h2 className="font-bold mb-4">Items</h2>
            {order.items.map((it) => (
              <div key={it.sku + it.name} className="flex items-center gap-3 text-sm py-2 border-b border-[#f0f0ec] last:border-0">
                {it.image && <img src={it.image} alt="" loading="lazy" className="w-12 h-12 rounded-lg object-contain bg-white ring-1 ring-ink-100 shrink-0" onError={(e) => { e.currentTarget.style.display = 'none' }} />}
                <span className="text-ink-700 min-w-0 flex-1 pr-3">{it.name} · {it.size} × {it.qty}</span>
                <span className="font-semibold shrink-0">{inr(it.price * it.qty)}</span>
              </div>
            ))}
            {order.status === 'Delivered' && (
              <Link to="/account/reviews" className="mt-4 flex items-center gap-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 p-3 hover:bg-amber-100 transition">
                <span className="text-xl" aria-hidden="true">⭐</span>
                <span className="flex-1 text-sm"><b className="text-ink-900">Rate these products</b><span className="block text-ink-700">Your review helps other pet parents choose.</span></span>
                <span className="text-sm font-bold text-brand-700">Write review →</span>
              </Link>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="font-bold mb-3">Payment</h2>
            <Row k="Subtotal" v={inr(order.subtotal)} />
            {order.discount > 0 && <Row k={`Coupon ${order.coupon || ''}`} v={`− ${inr(order.discount)}`} />}
            <Row k="Shipping" v={order.shippingFee === 0 ? 'FREE' : inr(order.shippingFee)} />
            {order.codFee > 0 && <Row k="COD fee" v={inr(order.codFee)} />}
            <div className="border-t border-[#ecece7] my-2" />
            <Row k="Total" v={inr(order.total)} bold />
            <p className="text-xs text-ink-500 mt-3">
              {order.payment.method === 'COD' ? (order.payment.advance ? `Delivery ₹${order.payment.advance} paid by UPI (ref ${order.payment.utr}) · ₹${order.total - order.payment.advance} cash on delivery` : 'Cash on Delivery') : `UPI · ref ${order.payment.utr || 'None'}`}
            </p>
          </section>
          <section className="card p-5 text-sm">
            <h2 className="font-bold mb-2">Delivery address</h2>
            <p className="text-ink-700">{order.address.name}<br />{order.address.line1}<br />{order.address.city}, {order.address.state} {order.address.pincode}<br />📞 {order.address.phone}</p>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Row({ k, v, bold }) {
  return <div className={`flex justify-between ${bold ? 'font-extrabold text-base' : 'text-ink-700 py-0.5'}`}><span>{k}</span><span>{v}</span></div>
}

// Customers can cancel any time before delivery, and request a return within
// 7 days of delivery. The server enforces the same rules.
const CANCELLABLE = ['Pending Verification', 'Confirmed', 'Packed', 'Shipped', 'Out for Delivery']
const ON_THE_WAY = ['Shipped', 'Out for Delivery']
const RETURN_DAYS = 7
const CANCEL_REASONS = ['Ordered by mistake', 'Want to change items or address', 'Found a better price', 'Delivery is taking too long', 'Other']
const RETURN_REASONS = ['Damaged item', 'Wrong item', 'Expired item', 'No longer needed', 'Other']
const MAX_RETURN_PHOTOS = 3

// Shrinks a photo to a ≤1280px JPEG so uploads stay small on mobile data.
function compressPhoto(file, max = 1280, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this photo')) }
    img.src = url
  })
}

function OrderActions({ order }) {
  const qc = useQueryClient()
  const [mode, setMode] = useState(null) // 'cancel' | 'return'
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const reset = () => { setMode(null); setReason(''); setDetails(''); setPhotos([]); setPhotoError('') }
  const addPhotos = async (files) => {
    setPhotoError('')
    const room = MAX_RETURN_PHOTOS - photos.length
    const picked = [...files].filter((f) => f.type.startsWith('image/')).slice(0, room)
    if (files.length > room) setPhotoError(`You can add up to ${MAX_RETURN_PHOTOS} photos.`)
    try {
      const done = await Promise.all(picked.map((f) => compressPhoto(f)))
      setPhotos((p) => [...p, ...done].slice(0, MAX_RETURN_PHOTOS))
    } catch (e) { setPhotoError(e.message) }
  }
  const onSuccess = (data) => {
    qc.setQueryData(['my-order', order.orderNo], data)
    qc.invalidateQueries({ queryKey: ['my-orders'] })
    reset()
  }
  const path = `/orders/no/${encodeURIComponent(order.orderNo)}`
  const cancel = useMutation({
    mutationFn: () => api.post(`${path}/cancel`, { reason: details.trim() ? `${reason}: ${details.trim()}` : reason }),
    onSuccess,
  })
  const ret = useMutation({
    mutationFn: () => api.post(`${path}/return`, { reason, details: details.trim() || undefined, photos }),
    onSuccess,
  })

  const rr = order.returnRequest
  if (rr?.status && order.status === 'Delivered') {
    const declined = rr.status === 'Declined'
    return (
      <section className={`card p-5 ${declined ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
        <p className="font-bold text-ink-900">{declined ? 'Return request declined' : 'Return requested'}</p>
        <p className="text-sm text-ink-700 mt-1">
          {declined ? 'We could not accept this return.' : 'We have your request and will contact you to arrange the pickup. Please keep the product in its original packaging.'}
          {rr.note ? ` Note: ${rr.note}` : ''}
        </p>
        <p className="text-xs text-ink-500 mt-2">Reason: {rr.reason}{rr.details ? ` · ${rr.details}` : ''}</p>
        <Link to="/contact-us" className="inline-block text-sm font-bold text-brand-600 mt-2">Need help? Contact us →</Link>
      </section>
    )
  }

  const deliveredAt = [...(order.statusHistory || [])].reverse().find((h) => h.status === 'Delivered')?.at || order.updatedAt
  const daysLeft = order.status === 'Delivered' && deliveredAt ? RETURN_DAYS - Math.floor((Date.now() - new Date(deliveredAt)) / 864e5) : 0
  const canCancel = CANCELLABLE.includes(order.status)
  const canReturn = order.status === 'Delivered' && daysLeft > 0
  if (!canCancel && !canReturn) return null

  if (!mode) {
    return (
      <section className="card p-5 flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-[200px] text-sm text-ink-700">
          {canCancel
            ? ON_THE_WAY.includes(order.status)
              ? 'Your order is on its way. Changed your mind? You can still cancel it before delivery.'
              : 'Changed your mind? You can cancel this order any time before it is delivered.'
            : `Not happy with your order? You can request a return for ${daysLeft} more day${daysLeft === 1 ? '' : 's'}.`}
        </p>
        {canCancel && (
          <button onClick={() => setMode('cancel')} className="btn-ghost !py-2 !px-4 !text-sm whitespace-nowrap !text-red-600 !border-red-200">
            <XCircle size={16} /> Cancel order
          </button>
        )}
        {canReturn && (
          <button onClick={() => setMode('return')} className="btn-ghost !py-2 !px-4 !text-sm whitespace-nowrap">
            <RotateCcw size={16} /> Return items
          </button>
        )}
      </section>
    )
  }

  const isCancel = mode === 'cancel'
  const m = isCancel ? cancel : ret
  const paidUpi = order.payment?.method === 'UPI_MANUAL' && order.payment?.status === 'paid'
  return (
    <section className="card p-5">
      <form onSubmit={(e) => { e.preventDefault(); if (reason && (isCancel || photos.length)) m.mutate() }}>
        <h2 className="font-bold">{isCancel ? 'Cancel this order?' : 'Request a return'}</h2>
        <p className="text-sm text-ink-500 mt-1">
          {isCancel
            ? [
                ON_THE_WAY.includes(order.status) ? 'Your order is already on its way. If the courier still arrives, please refuse the parcel.' : '',
                paidUpi ? 'Your UPI payment will be refunded to the same account within 5 to 7 working days.' : 'You will not be charged anything.',
              ].filter(Boolean).join(' ')
            : 'Unused products in their original packaging can be returned. Opened medicines, food and vaccines can be returned only if they arrived damaged, wrong or expired. Please add photos of the product you received.'}
        </p>
        <fieldset className="mt-4 space-y-2">
          <legend className="text-sm font-semibold mb-2">Reason</legend>
          {(isCancel ? CANCEL_REASONS : RETURN_REASONS).map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-brand-500" />
              {r}
            </label>
          ))}
        </fieldset>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={2} maxLength={isCancel ? 200 : 500}
          placeholder={isCancel ? 'Anything else you want to tell us? (optional)' : 'Tell us more, e.g. what was damaged (optional)'}
          className="mt-3 w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400" />
        {!isCancel && (
          <div className="mt-4">
            <p className="text-sm font-semibold">Photos of the product <span className="text-red-600">*</span></p>
            <p className="text-xs text-ink-500 mt-0.5">Add 1 to {MAX_RETURN_PHOTOS} clear photos of the product you received{reason === 'Damaged item' ? ', including the damage and the outer box' : ''}.</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {photos.map((src, i) => (
                <span key={i} className="relative w-20 h-20 rounded-xl overflow-hidden ring-1 ring-ink-200 bg-white">
                  <img src={src} alt={`Return photo ${i + 1}`} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} aria-label="Remove photo"
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center"><X size={14} /></button>
                </span>
              ))}
              {photos.length < MAX_RETURN_PHOTOS && (
                <label className="w-20 h-20 rounded-xl border-2 border-dashed border-ink-200 hover:border-brand-400 text-ink-500 grid place-items-center cursor-pointer text-[11px] font-semibold text-center">
                  <span><ImagePlus size={20} className="mx-auto mb-0.5" />Add photo</span>
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
                </label>
              )}
            </div>
            {photoError && <p className="text-xs text-red-600 mt-1">{photoError}</p>}
          </div>
        )}
        {m.isError && <p role="alert" className="text-sm text-red-600 mt-2">{m.error.message}</p>}
        <div className="flex flex-wrap justify-end gap-2 mt-3">
          <button type="button" onClick={() => { reset(); m.reset() }} className="btn-ghost !py-2 !px-4 !text-sm whitespace-nowrap">
            {isCancel ? 'Keep order' : 'Back'}
          </button>
          <button type="submit" disabled={!reason || (!isCancel && !photos.length) || m.isPending}
            className={`btn-primary !py-2 !px-4 !text-sm whitespace-nowrap disabled:opacity-50 ${isCancel ? '!bg-red-600 hover:!bg-red-700' : ''}`}>
            {m.isPending ? 'Please wait…' : isCancel ? 'Cancel order' : 'Submit request'}
          </button>
        </div>
      </form>
    </section>
  )
}
