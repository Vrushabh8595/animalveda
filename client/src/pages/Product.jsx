import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Heart, Star, Truck, ShieldCheck, Minus, Plus, ChevronRight } from 'lucide-react'
import { getProduct, products, categories } from '@/data/products'
import { inr, discountPct } from '@/lib/format'
import { useCart, limitsFor, productQty } from '@/store/cart'
import { useDeliveryRules, isHeavy } from '@/lib/delivery'
import { cartFeedback } from '@/lib/feedback'
import { useWishlist } from '@/store/wishlist'
import ProductRail from '@/components/ProductRail'
import { useAddToCart } from '@/lib/useAddToCart'
import ProductReviews from '@/components/ProductReviews'
import Stars from '@/components/Stars'
import { useProductRating } from '@/lib/reviews'
import { cdnImg, cdnSrcSet } from '@/components/ProductCard'
import { useLivePrices } from '@/lib/livePrices'

// Tab names that fit what is being sold: medicines get Composition and Directions for use,
// accessories get Material and Care, foods and feeds keep Ingredients and Feeding guide.
const MEDICINE_CATS = ['health', 'livestock-medicines']
const ACCESSORY_CATS = ['collars-leashes', 'apparel', 'bedding']
const tabLabel = (cat, k) => (MEDICINE_CATS.includes(cat)
  ? (k === 'ingredients' ? 'Composition' : 'Directions for use')
  : ACCESSORY_CATS.includes(cat) ? (k === 'ingredients' ? 'Material' : 'Care') : (k === 'ingredients' ? 'Ingredients' : 'Feeding guide'))

export default function Product() {
  useLivePrices((s) => s.version) // re-render when live prices arrive
  const { slug } = useParams()
  const product = getProduct(slug)
  const nav = useNavigate()
  const add = useCart((s) => s.add)
  const addToCart = useAddToCart()
  const imgRef = useRef(null)
  const inCart = useCart((s) => (product ? productQty(s.items, product.id) : 0))
  const toggle = useWishlist((s) => s.toggle)
  const rating = useProductRating(slug)
  const wished = useWishlist((s) => product && s.ids.includes(product.id))
  const [variant, setVariant] = useState(product?.variants[0])
  const [qty, setQty] = useState(1)
  const rules = useDeliveryRules((s) => s.rules)
  useEffect(() => { useDeliveryRules.getState().load() }, [])
  const [img, setImg] = useState(0)
  const [tab, setTab] = useState('desc')
  // Photos saved in the admin panel (per product and per size) live in the database
  const live = useQuery({ queryKey: ['product-photos', slug], queryFn: () => api.get(`/products/${slug}`), enabled: !!product, staleTime: 5 * 60_000, retry: 1 })
  useEffect(() => { setImg(0) }, [variant?.sku])

  if (!product) return <div className="container-x py-20 text-center text-ink-500">Product not found. <Link to="/products" className="text-brand-600 font-semibold">Back to shop</Link></div>

  // Photos for the chosen size first, then the product's photos
  const liveVariant = live.data?.variants?.find((v) => v.sku === variant.sku)
  const clean = (a) => (Array.isArray(a) ? a.filter(Boolean) : [])
  const gallery = [clean(liveVariant?.images), clean(variant.images), clean(live.data?.images), clean(product.images)].find((a) => a.length) || []
  const shown = gallery[Math.min(img, gallery.length - 1)] || product.images[0]

  const off = discountPct(variant.price, variant.mrp)
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  // Heavy packs (20 kg+ feed bags) are sold in a minimum quantity, with a higher maximum
  const heavy = isHeavy(variant, rules)
  const { min: minQty, max: maxQty } = limitsFor(product.id, variant.sku)
  const room = maxQty - inCart
  const qtyNow = Math.max(qty, heavy && inCart === 0 ? minQty : 1)
  const buyNow = () => { if (room > 0) add(product.id, variant.sku, Math.min(qtyNow, room)); nav('/checkout') }
  const addClick = (e) => {
    const n = addToCart(product, variant, Math.min(qtyNow, Math.max(room, 1)), imgRef.current, e.currentTarget)
    if (n) setQty(1)
  }
  const lowest = heavy && inCart === 0 ? minQty : 1

  return (
    <div className="container-x py-5 sm:py-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-ink-500 mb-6 min-w-0">
        <Link to="/" className="hover:text-brand-600">Home</Link><ChevronRight size={14} />
        <Link to={`/category/${product.category}`} className="hover:text-brand-600 shrink-0">{categories.find((c) => c.slug === product.category)?.name || 'Shop'}</Link><ChevronRight size={14} className="shrink-0" />
        <span className="text-ink-900 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        {/* Gallery */}
        <div>
          <div className="card overflow-hidden">
            <img key={shown} ref={imgRef} src={cdnImg(shown, 800)} srcSet={cdnSrcSet(shown, [500, 800, 1000, 1200])} sizes="(max-width: 768px) 100vw, 560px" decoding="async" alt={`${product.name} ${variant.size || ''}, ${(product.category || '').replace(/-/g, ' ')}${product.brand ? ' by ' + product.brand : ''}, buy online in India`.replace(/ +/g, ' ')} className="w-full aspect-square object-cover animate-fade-in" />
          </div>
          {gallery.length > 1 && <div className="flex gap-3 mt-3 overflow-x-auto no-scrollbar">
            {gallery.map((src, i) => (
              <button key={i} onClick={() => setImg(i)}
                className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 ${i === img ? 'border-brand-500' : 'border-transparent'}`}>
                <img src={cdnImg(src, 240)} alt={`${product.name}${product.brand ? ' by ' + product.brand : ''}: photo ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-xs font-bold uppercase text-brand-600 tracking-wide">{product.brand}</span>
            <a href="#reviews" className="flex items-center gap-1.5 text-ink-500 hover:text-brand-600">
              {rating ? <><Stars value={rating.avg} size={14} /> <b className="text-ink-900">{rating.avg.toFixed(1)}</b> ({rating.count})</> : <><Star size={14} className="text-ink-300" /> Be the first to review</>}
            </a>
          </div>
          <h1 className="text-3xl font-extrabold mt-1">{product.name}</h1>
          <p className="text-ink-500 mt-2">{product.short}</p>

          <div className="flex items-end gap-3 mt-4">
            <span className="text-3xl font-extrabold">{inr(variant.price)}</span>
            {variant.mrp > variant.price && <span className="text-lg text-ink-500 line-through mb-0.5">{inr(variant.mrp)}</span>}
            {off > 0 && <span className="mb-1 bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded">Save {off}%</span>}
          </div>
          <p className="text-xs text-ink-500 mt-1">Inclusive of all taxes</p>

          {/* Variant picker */}
          <div className="mt-6">
            <p className="font-bold text-sm mb-2">Pack size</p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button key={v.sku} onClick={() => setVariant(v)}
                  className={`px-4 py-2 rounded-xl border text-sm font-semibold ${variant.sku === v.sku ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-[#e5e5e0] hover:border-brand-300'} ${v.stock === 0 ? 'opacity-40 line-through' : ''}`}
                  disabled={v.stock === 0}>
                  {v.size} · {inr(v.price)}
                </button>
              ))}
            </div>
            <p className={`text-sm mt-2 font-semibold ${variant.stock > 10 ? 'text-green-600' : variant.stock > 0 ? 'text-orange-500' : 'text-red-500'}`}>
              {variant.stock > 10 ? 'In stock' : variant.stock > 0 ? `Only ${variant.stock} left` : 'Out of stock'}
            </p>
          </div>

          {/* Qty + actions — phones: qty + wishlist row, then two full-width buttons */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
            <div className="flex items-center justify-between border border-ink-200 rounded-xl bg-white sm:justify-start">
              <button onClick={() => setQty(Math.max(lowest, qtyNow - 1))} className={`p-3 active:scale-75 transition ${qtyNow <= lowest ? 'opacity-40' : ''}`} aria-label="Decrease quantity"><Minus size={16} /></button>
              <span key={qtyNow} className="animate-pop w-10 text-center font-bold">{qtyNow}</span>
              <button onClick={(e) => (qtyNow >= Math.max(room, 1) ? cartFeedback('limit', { button: e.currentTarget }) : setQty(qtyNow + 1))}
                className={`p-3 active:scale-75 transition ${qtyNow >= Math.max(room, 1) ? 'opacity-40' : ''}`} aria-label="Increase quantity"><Plus size={16} /></button>
            </div>
            <button onClick={() => toggle(product.id)} className="btn-ghost !px-3 sm:order-last" aria-label="Wishlist">
              <Heart size={18} className={wished ? 'fill-brand-500 text-brand-500' : ''} /><span className="sm:hidden text-sm">Wishlist</span>
            </button>
            <button onClick={addClick} className="ripple btn-ghost whitespace-nowrap !px-3 text-sm sm:text-base sm:flex-1 active:scale-95">Add to cart</button>
            <button onClick={buyNow} className="btn-primary whitespace-nowrap !px-3 text-sm sm:text-base sm:flex-1 active:scale-95">Buy now</button>
          </div>
          <p className={`text-xs mt-2.5 font-semibold ${room <= 0 ? 'text-red-600' : 'text-ink-500'}`}>
            {room <= 0
              ? `You already have ${maxQty} of this in your cart, the most allowed per order. Place this order first to buy more.`
              : inCart > 0 ? `${inCart} in cart · you can add ${room} more (max ${maxQty} per order)` : heavy ? `Sold in ${minQty} or more per order` : `Max ${maxQty} per order`}
          </p>
          {heavy && (
            <p className="text-xs mt-2 text-ink-700 bg-sand-100 rounded-lg px-3 py-2 leading-relaxed">
              <b>Bulk pack ({variant.size}):</b> minimum {minQty} per order. Delivery is charged by weight and distance at checkout; with cash on delivery you pay the delivery charge first by UPI. Need fewer? Call <a href="tel:+917620377278" className="font-bold text-brand-600">7620377278</a>.
            </p>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-6 text-sm text-ink-500">
            <span className="flex items-center gap-2"><Truck size={18} className="text-brand-600" /> {heavy ? 'Delivery by weight' : `Free over ₹${rules.freeShipAbove} (up to ${rules.lightMaxKg} kg)`}</span>
            <span className="flex items-center gap-2"><ShieldCheck size={18} className="text-brand-600" /> UPI & COD</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-12 max-w-3xl">
        <div className="flex gap-1 border-b border-[#ecece7] overflow-x-auto no-scrollbar">
          {[['desc', 'Description'], ['ingredients', tabLabel(product.category, 'ingredients')], ['feeding', tabLabel(product.category, 'feeding')], ['nutrition', 'Nutrition']].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`shrink-0 whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 -mb-px ${tab === k ? 'border-brand-500 text-brand-600' : 'border-transparent text-ink-500'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="py-5 text-ink-700 leading-relaxed">
          {tab === 'desc' && <p>{product.description}</p>}
          {tab === 'ingredients' && <p>{product.ingredients}</p>}
          {tab === 'feeding' && <p>{product.feeding}</p>}
          {MEDICINE_CATS.includes(product.category) && (
            <p className="mt-4 text-sm text-ink-600">
              Checked by our registered pharmacist, <Link to="/licences-and-registrations" className="font-semibold text-ink-800 hover:underline">Aditya Atul Gulhane</Link> (D.Pharm, Reg. No. RP-285006). Prescription medicines are supplied only against a valid veterinarian’s prescription.
            </p>
          )}
          {tab === 'nutrition' && (
            <table className="w-full max-w-sm text-sm">
              <tbody>
                {Object.entries(product.nutrition).map(([k, v]) => (
                  <tr key={k} className="border-b border-[#f0f0ec]">
                    <td className="py-2 capitalize text-ink-500">{k}</td>
                    <td className="py-2 font-bold text-right">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ProductReviews key={product.slug} slug={product.slug} productName={product.name} />

      {related.length > 0 && (
        <div className="mt-10 sm:mt-14">
          <h2 className="text-xl sm:text-2xl font-extrabold mb-4 sm:mb-6">You may also like</h2>
          <ProductRail products={related} />
        </div>
      )}
    </div>
  )
}
