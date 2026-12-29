import { useEffect, useMemo, useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Truck } from 'lucide-react'
import { api } from '@/lib/api'
import { useCart, detailCart, limitsFor, productQty } from '@/store/cart'
import { inr, SHIPPING_FEE, FREE_SHIP_ABOVE } from '@/lib/format'
import { useDeliveryRules, packKg, isHeavy } from '@/lib/delivery'
import OfferPicker from '@/components/OfferPicker'
import { useOffer } from '@/store/offer'
import { cartFeedback } from '@/lib/feedback'

const PIN_KEY = 'animalveda-pin'

export default function Cart() {
  const rawItems = useCart((s) => s.items)
  const rules = useDeliveryRules((s) => s.rules)
  useEffect(() => { useDeliveryRules.getState().load() }, [])
  const setQty = useCart((s) => s.setQty)
  const remove = useCart((s) => s.remove)
  const items = useMemo(() => detailCart(rawItems), [rawItems])
  const subtotal = useMemo(() => items.reduce((n, it) => n + it.lineTotal, 0), [items])
  const coupon = useOffer((s) => s.coupon)
  const offerBusy = useOffer((s) => s.busy)
  // Check an offer picked earlier (it may no longer apply) as soon as the cart opens
  useEffect(() => {
    const c = useOffer.getState().choice
    if (c && c !== 'everyday' && subtotal > 0) useOffer.getState().validate({ subtotal })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Delivery for heavier orders depends on weight and PIN code: ask for the PIN here
  // so the real charge shows in the cart total (remembered for checkout).
  const weightKg = items.reduce((n, it) => n + (packKg(it.variant.size) || 0.5) * it.qty, 0)
  const byWeight = weightKg > rules.lightMaxKg
  const [pin, setPinState] = useState(() => { try { return localStorage.getItem(PIN_KEY) || '' } catch { return '' } })
  const setPin = (v) => { setPinState(v); try { localStorage.setItem(PIN_KEY, v) } catch { /* ignore */ } }
  const pinOk = /^[1-9]\d{5}$/.test(pin)
  const itemsKey = items.map((it) => `${it.product.slug}:${it.sku}:${it.qty}`).join('|')
  const dq = useQuery({
    queryKey: ['delivery-quote', itemsKey, pin],
    queryFn: () => api.post('/store/delivery-quote', { items: items.map((it) => ({ slug: it.product.slug, sku: it.sku, qty: it.qty })), pincode: pin }),
    enabled: byWeight && pinOk && items.length > 0, staleTime: 60_000, retry: 1, placeholderData: keepPreviousData,
  })
  const q = byWeight && pinOk && dq.data?.pincodeKnown ? dq.data : null
  // Bulk packs below the minimum quantity can't be ordered online
  const tooFew = items.filter((it) => isHeavy(it.variant, rules) && it.qty < rules.heavyMinQty)

  if (items.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <ShoppingBag size={48} className="mx-auto text-ink-500 mb-4" />
        <h1 className="text-2xl font-extrabold">Your cart is empty</h1>
        <p className="text-ink-500 mt-2">Add some tasty food for your pup.</p>
        <Link to="/products" className="btn-primary mt-6">Browse products</Link>
      </div>
    )

  // Light parcels: flat fee, free above the limit. Heavier orders: charged by weight and PIN code
  const shipping = byWeight ? (q && !q.noDelivery ? q.shippingFee : 0) : subtotal >= FREE_SHIP_ABOVE ? 0 : SHIPPING_FEE
  const shippingKnown = !byWeight || (q && !q.noDelivery)
  // Only the offer the customer picked (server-checked for codes); none = no discount
  const percent = coupon?.percent || 0
  const discount = Math.round((subtotal * percent) / 100)
  const total = subtotal - discount + shipping

  return (
    <div className="container-x py-8">
      <h1 className="text-3xl font-extrabold mb-6">Your cart ({items.length})</h1>
      <div className="grid lg:grid-cols-[1fr_360px] gap-8">
        <div className="space-y-4">
          {items.map((it) => (
            <div key={it.id + it.sku} className="card p-4 flex gap-4">
              <Link to={`/product/${it.product.slug}`} className="shrink-0">
                <img src={it.product.images[0]} alt={it.product.name} className="w-24 h-24 rounded-xl object-cover" />
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-3">
                  <Link to={`/product/${it.product.slug}`} className="font-bold hover:text-brand-600 line-clamp-2">{it.product.name}</Link>
                  <button onClick={(e) => { cartFeedback('remove', { button: e.currentTarget }); remove(it.id, it.sku) }} aria-label="Remove item" className="text-ink-500 hover:text-red-500 shrink-0 active:scale-75 transition"><Trash2 size={18} /></button>
                </div>
                <p className="text-sm text-ink-500">{it.variant.size} · {it.variant.flavour}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center border border-[#e5e5e0] rounded-lg">
                    <button onClick={(e) => { if (it.qty <= limitsFor(it.id, it.sku).min) { cartFeedback('remove', { button: e.currentTarget }); remove(it.id, it.sku) } else { cartFeedback('dec', { button: e.currentTarget }); setQty(it.id, it.sku, it.qty - 1) } }} aria-label="Decrease" className="p-2 active:scale-75 transition"><Minus size={14} /></button>
                    <span key={it.qty} className="animate-pop w-8 text-center text-sm font-bold">{it.qty}</span>
                    <button onClick={(e) => { if (productQty(rawItems, it.id) >= limitsFor(it.id, it.sku).max) return cartFeedback('limit', { button: e.currentTarget }); cartFeedback('inc', { button: e.currentTarget }); setQty(it.id, it.sku, it.qty + 1) }} aria-label="Increase" className="p-2 active:scale-75 transition"><Plus size={14} /></button>
                  </div>
                  <span className="font-extrabold">{inr(it.lineTotal)}</span>
                </div>
                {isHeavy(it.variant, rules) && (it.qty < rules.heavyMinQty ? (
                  <div role="alert" className="mt-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex flex-wrap items-center gap-2">
                    <span className="flex-1 min-w-[12rem] font-semibold">Bulk pack: minimum {rules.heavyMinQty} per order. For fewer, call 7620377278.</span>
                    <button type="button" onClick={() => setQty(it.id, it.sku, rules.heavyMinQty)} className="rounded-full bg-red-600 text-white font-bold px-3 py-1">Make it {rules.heavyMinQty}</button>
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-pine-800 mt-2">Bulk pack: sold in {rules.heavyMinQty}+ per order. Need fewer? Call 7620377278.</p>
                ))}
                {productQty(rawItems, it.id) >= limitsFor(it.id, it.sku).max && (
                  <p className="text-[11px] font-semibold text-brand-700 mt-2">Max {limitsFor(it.id, it.sku).max} per order reached. Place this order to buy more.</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <aside className="card p-5 h-fit lg:sticky lg:top-24">
          <h2 className="font-extrabold text-lg mb-4">Order summary</h2>
          <OfferPicker id="offer-cart" ctx={{ subtotal }} discount={discount} className="mb-4 !shadow-none" />
          <Row label="Subtotal" value={inr(subtotal)} />
          {discount > 0 && <Row label={`Offer (${percent}% off)`} value={<span key={discount} className="nav-active-in inline-block text-green-700 font-semibold">− {inr(discount)}</span>} />}
          {byWeight ? (
            <div className="mt-1 rounded-xl bg-sand-100 p-3">
              <label className="flex items-center justify-between gap-2 text-sm text-ink-700">
                <span className="flex items-center gap-1.5 font-semibold"><Truck size={15} /> Delivery PIN code</span>
                <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="postal-code" placeholder="6 digits" aria-label="Delivery PIN code"
                  className="w-24 border border-ink-200 rounded-lg px-2 py-1 bg-white text-right font-semibold" />
              </label>
              <div className="flex justify-between text-sm mt-2">
                <span className="text-ink-700">Delivery ({Math.round(weightKg)} kg)</span>
                <span className="font-semibold">{!pinOk ? 'Enter PIN' : q?.noDelivery ? 'Call for quote' : q ? inr(q.shippingFee) : dq.isError ? 'At checkout' : 'Checking…'}</span>
              </div>
              <p className="text-[11px] text-ink-500 mt-1">{q?.noDelivery ? 'This PIN code is reached only by air. Call or WhatsApp 7620377278 for a delivery quote.' : q ? `${q.zoneName}. Charged by weight and distance from Ner (445102).` : 'Heavier orders are charged by weight and distance. Enter your PIN code to see it.'}</p>
            </div>
          ) : (
            <>
              <Row label="Delivery" value={shipping === 0 ? 'FREE' : inr(shipping)} />
              {shipping > 0 && <p className="text-xs text-brand-600 mt-1">Add {inr(FREE_SHIP_ABOVE - subtotal)} more for free delivery</p>}
            </>
          )}
          <div className="border-t border-[#ecece7] my-3" />
          <Row label="Total" value={shippingKnown ? inr(total) : `${inr(total)} + delivery`} big />
          {tooFew.length > 0 && <p className="text-xs font-semibold text-red-600 mt-2">Bulk packs are sold {rules.heavyMinQty} or more per order. Update the quantity to continue.</p>}
          <Link to="/checkout" onClick={(e) => { if (offerBusy || tooFew.length) e.preventDefault() }} aria-disabled={offerBusy || tooFew.length > 0 || undefined}
            className={`btn-primary w-full mt-5 ${offerBusy || tooFew.length ? 'opacity-60 pointer-events-none' : ''}`}>{offerBusy ? 'Checking your offer…' : <>Checkout <ArrowRight size={18} /></>}</Link>
          <Link to="/products" className="block text-center text-sm text-brand-600 font-semibold mt-3">Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}

function Row({ label, value, big }) {
  return (
    <div className={`flex justify-between ${big ? 'text-lg font-extrabold' : 'text-sm text-ink-700 py-0.5'}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  )
}
