import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck, MapPin, Search, Phone, Languages } from 'lucide-react'
import { api } from '@/lib/api'
import { inr } from '@/lib/format'
import { REGIONS, STATES } from '@/data/indiaStates'

// "Delivery across India": every state and union territory, its delivery region and
// usual delivery time, plus a live delivery-charge check for any PIN code and weight.
export default function DeliveryIndia() {
  const [pin, setPin] = useState('')
  const [kg, setKg] = useState('1')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)

  const check = async (e) => {
    e.preventDefault()
    setRes(null)
    if (!/^[1-9]\d{5}$/.test(pin)) return setRes({ error: 'Enter your 6-digit PIN code.' })
    const w = Number(kg)
    if (!(w >= 0.1 && w <= 2000)) return setRes({ error: 'Enter a weight between 0.1 and 2000 kg.' })
    setBusy(true)
    try { setRes(await api.get(`/store/delivery-estimate?pincode=${pin}&kg=${w}`)) } catch (err) { setRes({ error: err.message || 'Couldn’t check right now. Please try again.' }) } finally { setBusy(false) }
  }
  const days = (zone) => (REGIONS.find(([k]) => k === zone) || [])[2]

  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-500 mb-3"><Link to="/" className="hover:text-brand-600">Home</Link> › Delivery across India</nav>
      <header className="max-w-3xl">
        <p className="eyebrow mb-1">Kashmir to Kanyakumari</p>
        <h1 className="text-2xl sm:text-4xl font-semibold leading-tight">Pet &amp; veterinary medicine delivery across India</h1>
        <p className="mt-3 text-ink-700 sm:text-lg">AnimalVeda ships from our licensed medical store in Ner, Yavatmal (Maharashtra, PIN 445102) to all 28 states and 8 union territories. Orders up to 5 kg get free delivery over ₹999 (₹59 below that). Heavier orders, such as 20–50 kg feed bags, are charged by weight and distance, and you see the exact amount at checkout before you pay.</p>
      </header>

      {/* Live check */}
      <section aria-labelledby="check" className="mt-6 card p-4 sm:p-6 max-w-3xl">
        <h2 id="check" className="font-bold text-lg flex items-center gap-2"><Truck size={18} className="text-brand-600" /> Check delivery to your PIN code</h2>
        <form onSubmit={check} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="font-semibold">PIN code</span>
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="postal-code" placeholder="e.g. 411001"
              className="mt-1 block w-36 border border-ink-200 rounded-lg px-3 py-2 bg-white" />
          </label>
          <label className="text-sm"><span className="font-semibold">Total weight (kg)</span>
            <input value={kg} onChange={(e) => setKg(e.target.value.replace(/[^\d.]/g, '').slice(0, 7))} inputMode="decimal"
              className="mt-1 block w-32 border border-ink-200 rounded-lg px-3 py-2 bg-white" />
          </label>
          <button disabled={busy} className="btn-primary !py-2.5 disabled:opacity-60"><Search size={16} /> {busy ? 'Checking…' : 'Check'}</button>
        </form>
        {res && (
          <div role="status" className="mt-4 text-sm">
            {res.error ? <p className="text-red-600">{res.error}</p>
              : res.noDelivery ? <p className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">Couriers reach PIN code {pin} only by air, so we quote delivery by phone. Call or WhatsApp <a href="tel:+917620377278" className="font-bold underline">7620377278</a>.</p>
                : (
                  <div className="rounded-xl bg-pine-50 p-3 sm:p-4 space-y-1">
                    <p><b>{res.zoneName}</b> · usually delivered in <b>{days(res.zone)}</b> after dispatch</p>
                    {res.byWeight
                      ? <p>Delivery for {res.chargedKg} kg: <b className="text-lg">{inr(res.fee)}</b>{res.codAdvance ? '. With cash on delivery, pay this delivery charge first by UPI and the rest at your door.' : ''}</p>
                      : <p>Delivery: <b>{inr(res.flatFee)}</b>, or <b>free</b> on orders over {inr(res.freeShipAbove)} (orders up to {res.lightMaxKg} kg).</p>}
                    <p className="text-ink-500 text-xs">The exact charge for your cart is shown at checkout. Bulk packs of 20 kg or more are sold 6 or more per order.</p>
                  </div>
                )}
          </div>
        )}
      </section>

      {/* Every state and UT */}
      <section aria-labelledby="states" className="mt-8 sm:mt-10">
        <h2 id="states" className="text-xl sm:text-2xl font-semibold flex items-center gap-2"><MapPin size={20} className="text-brand-600" /> All states and union territories we deliver to</h2>
        <p className="text-sm text-ink-600 mt-1 flex items-center gap-1.5"><Languages size={15} /> Use the language button at the top of the page to read the website in your state’s language.</p>
        <ul className="mt-4 sm:hidden space-y-2">
          {STATES.map(([name, type, zone, langs, capital]) => {
            const r = REGIONS.find(([k]) => k === zone)
            return (
              <li key={name} className="card p-3 text-sm">
                <p className="flex items-baseline justify-between gap-2"><b className="text-ink-900">{name}{type === 'UT' && <span className="ml-1.5 text-[10px] font-bold text-pine-700 bg-pine-50 rounded px-1.5 py-0.5">UT</span>}</b>
                  {zone === 'quote' ? <a href="tel:+917620377278" className="text-xs font-semibold text-brand-600 shrink-0">Call for quote</a> : <span className="text-xs font-semibold text-pine-700 shrink-0">{r[2]}</span>}</p>
                <p className="text-xs text-ink-600 mt-0.5">{r[1]} · {langs}</p>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 card overflow-x-auto hidden sm:block">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="text-left text-ink-500 bg-ink-50">
              <tr><th className="px-4 py-2.5 font-semibold">State / UT</th><th className="px-3 py-2.5 font-semibold">Delivery region</th><th className="px-3 py-2.5 font-semibold">Usual delivery time</th><th className="px-3 py-2.5 font-semibold">Languages</th></tr>
            </thead>
            <tbody>
              {STATES.map(([name, type, zone, langs, capital]) => {
                const r = REGIONS.find(([k]) => k === zone)
                return (
                  <tr key={name} className="border-t border-ink-100">
                    <td className="px-4 py-2"><b className="text-ink-900">{name}</b>{type === 'UT' && <span className="ml-1.5 text-[10px] font-bold text-pine-700 bg-pine-50 rounded px-1.5 py-0.5">UT</span>}<span className="block text-[11px] text-ink-500">{capital}</span></td>
                    <td className="px-3 py-2 text-ink-700">{r[1]}</td>
                    <td className="px-3 py-2 text-ink-700">{zone === 'quote' ? <a href="tel:+917620377278" className="font-semibold text-brand-600">Call 7620377278</a> : r[2]}</td>
                    <td className="px-3 py-2 text-ink-600">{langs}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-500 mt-2">Delivery times are usual times after dispatch and can be longer for remote PIN codes, bad weather or festivals.</p>
      </section>

      <section className="mt-8 grid sm:grid-cols-3 gap-3 text-sm">
        <Link to="/farm-supplies" className="card p-4 hover:ring-brand-300"><b>Farm &amp; wholesale</b><span className="block text-ink-600 mt-1">Feed, mineral mixture and vet medicines for dairy, poultry and goat farms.</span></Link>
        <Link to="/request-medicine" className="card p-4 hover:ring-brand-300"><b>Request any medicine</b><span className="block text-ink-600 mt-1">Send a photo of the label and we’ll source it for you.</span></Link>
        <a href="tel:+917620377278" className="card p-4 hover:ring-brand-300"><b className="flex items-center gap-1.5"><Phone size={15} /> Bulk orders: 7620377278</b><span className="block text-ink-600 mt-1">Call or WhatsApp for the best price on large orders, all 7 days.</span></a>
      </section>
      <p className="mt-6 text-sm"><Link to="/shipping-policy" className="text-brand-600 font-semibold">Read our full shipping policy →</Link></p>
    </div>
  )
}
