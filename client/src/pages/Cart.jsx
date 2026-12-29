import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCart, detailCart, limitsFor, productQty } from '@/store/cart'
import { inr, SHIPPING_FEE, FREE_SHIP_ABOVE } from '@/lib/format'
import { useDeliveryRules, packKg, isHeavy } from '@/lib/delivery'
import OfferPicker from '@/components/OfferPicker'
import { useOffer } from '@/store/offer'
import { cartFeedback } from '@/lib/feedback'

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

  if (items.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <ShoppingBag size={48} className="mx-auto text-ink-500 mb-4" />
        <h1 className="text-2xl font-extrabold">Your cart is empty</h1>
        <p className="text-ink-500 mt-2">Add some tasty food for your pup.</p>
        <Link to="/products" className="btn-primary mt-6">Browse products</Link>
      </div>
    )

  // Light parcels: flat fee, free above the limit. Heavier orders are charged by
  // weight and distance, which needs the delivery PIN code (shown at checkout).
  const weightKg = items.reduce((n, it) => n + (packKg(it.variant.size) || 0.5) * it.qty, 0)
  const byWeight = weightKg > rules.lightMaxKg
  const shipping = byWeight ? 0 : subtotal >= FREE_SHIP_ABOVE ? 0 : SHIPPING_FEE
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
                {isHeavy(it.variant, rules) && (
                  <p className="text-[11px] font-semibold text-pine-800 mt-2">Bulk pack: sold in {rules.heavyMinQty}+ per order. Need fewer? Call 7620377278.</p>
                )}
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
          <Row label="Delivery" value={byWeight ? 'At checkout' : shipping === 0 ? 'FREE' : inr(shipping)} />
          {byWeight
            ? <p className="text-xs text-ink-500 mt-1">About {Math.round(weightKg)} kg: delivery is charged by weight and distance once you enter your PIN code.</p>
            : shipping > 0 && <p className="text-xs text-brand-600 mt-1">Add {inr(FREE_SHIP_ABOVE - subtotal)} more for free delivery</p>}
          <div className="border-t border-[#ecece7] my-3" />
          <Row label="Total" value={inr(total)} big />
          <Link to="/checkout" onClick={(e) => { if (offerBusy) e.preventDefault() }} aria-disabled={offerBusy || undefined}
            className={`btn-primary w-full mt-5 ${offerBusy ? 'opacity-60 pointer-events-none' : ''}`}>{offerBusy ? 'Checking your offer…' : <>Checkout <ArrowRight size={18} /></>}</Link>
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
