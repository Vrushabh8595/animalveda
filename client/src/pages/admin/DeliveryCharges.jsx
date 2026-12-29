import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Truck, Calculator, Save, RotateCcw } from 'lucide-react'
import { api } from '@/lib/api'
import { inr } from '@/lib/format'
import { Loading, ErrorBox } from './ui'

// What CUSTOMERS pay for delivery (the courier rate card next door is what we pay).
// Server: utils/shipping.js. Every order is re-checked on the server.
const RULE_FIELDS = [
  ['lightMaxKg', 'Light order limit (kg)', 'Up to this total weight: flat ₹59, free over ₹999 (set in store settings).'],
  ['codAdvanceAboveKg', 'COD: delivery paid first above (kg)', 'Cash-on-delivery orders heavier than this pay the delivery charge by UPI first.'],
  ['heavyPackKg', 'Bulk pack from (kg per pack)', 'Packs this heavy or more (e.g. 20/50 kg feed) have a minimum quantity.'],
  ['heavyMinQty', 'Bulk pack minimum per order', 'Customers wanting fewer are asked to call.'],
  ['heavyMaxQty', 'Bulk pack maximum per order', 'Other products stay at 7 per order.'],
  ['cargoFromKg', 'Use cargo rates from (kg)', 'From this weight, the cheaper of courier and cargo is charged.'],
]
const ZONE_FIELDS = [
  ['base', 'Courier base ₹'], ['perKg', 'Courier ₹/kg'],
  ['cargoBase', 'Cargo base ₹'], ['cargoPerKg', 'Cargo ₹/kg'], ['cargoMin', 'Cargo minimum ₹'],
]
const toStr = (r) => JSON.parse(JSON.stringify(r), (k, v) => (typeof v === 'number' ? String(v) : v))
const toNum = (r) => JSON.parse(JSON.stringify(r), (k, v) => (typeof v === 'string' && v !== '' && !isNaN(+v) ? +v : v))
const cleanNum = (v) => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1')

export default function DeliveryCharges() {
  const q = useQuery({ queryKey: ['shipping-rules'], queryFn: () => api.get('/admin/shipping-rules') })
  if (q.isLoading) return <Loading label="Loading delivery charges…" />
  if (q.isError) return <ErrorBox error={q.error} />
  return <Editor data={q.data} refetch={q.refetch} />
}

function Editor({ data, refetch }) {
  const [r, setR] = useState(() => toStr(data.rules))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [tryKg, setTryKg] = useState('300')
  const [tryPin, setTryPin] = useState('491995')
  const [tried, setTried] = useState(null)
  const dirty = JSON.stringify(toNum(r)) !== JSON.stringify(data.rules)
  const setRule = (k, v) => setR((x) => ({ ...x, [k]: cleanNum(v) }))
  const setZone = (z, k, v) => setR((x) => ({ ...x, zones: { ...x.zones, [z]: { ...x.zones[z], [k]: cleanNum(v) } } }))

  const save = async () => {
    setBusy(true); setMsg(null)
    try {
      const res = await api.put('/admin/shipping-rules', { rules: toNum(r) })
      setR(toStr(res.rules)); await refetch()
      setMsg({ ok: true, text: 'Saved. New orders use these delivery charges.' })
    } catch (e) { setMsg({ err: true, text: e.message }) } finally { setBusy(false) }
  }
  const tryIt = async () => {
    setTried(null)
    try { setTried(await api.post('/admin/shipping-rules/preview', { kg: Number(tryKg), pincode: tryPin })) } catch (e) { setTried({ error: e.message }) }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 sm:p-5 text-sm text-ink-700">
        <p className="font-bold text-ink-900 flex items-center gap-2"><Truck size={16} /> What customers pay for delivery</p>
        <p className="mt-1">Orders up to the light limit keep the flat fee (free over the free-delivery amount). Heavier orders are charged by <b>weight</b> and <b>zone</b> (distance from Ner, 445102): courier rate = base + ₹/kg × kg; from the cargo weight, the cheaper of courier and cargo. The starting rates were set from real Shiprocket quotes (Dec 2026) so they cover what you pay. <b>Check them against your own Shiprocket account rates</b> and adjust here.</p>
      </div>

      <div className="card p-4 sm:p-5">
        <p className="font-bold mb-3">Rules</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {RULE_FIELDS.map(([k, label, hint]) => (
            <label key={k} className="block text-sm">
              <span className="font-semibold text-ink-800">{label}</span>
              <input value={r[k]} onChange={(e) => setRule(k, e.target.value)} inputMode="decimal" className="mt-1 w-full border border-ink-200 rounded-lg px-2.5 py-1.5 bg-white" />
              <span className="block text-[11px] text-ink-500 mt-1">{hint}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <p className="font-bold px-4 sm:px-5 pt-4">Rates by zone</p>
        <table className="w-full text-sm mt-3 min-w-[720px]">
          <thead className="text-left text-ink-500 bg-ink-50">
            <tr><th className="px-4 py-2.5 font-semibold">Zone</th>{ZONE_FIELDS.map(([k, l]) => <th key={k} className="px-2 py-2.5 font-semibold">{l}</th>)}</tr>
          </thead>
          <tbody>
            {Object.entries(data.zones).filter(([z]) => r.zones?.[z]).map(([z, name]) => (
              <tr key={z} className="border-t border-ink-100">
                <td className="px-4 py-2 font-semibold text-ink-800">{name}</td>
                {ZONE_FIELDS.map(([k]) => (
                  <td key={k} className="px-2 py-2"><input value={r.zones?.[z]?.[k] ?? ''} onChange={(e) => setZone(z, k, e.target.value)} inputMode="decimal" className="w-24 border border-ink-200 rounded-lg px-2.5 py-1.5 bg-white" aria-label={`${name} ${k}`} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center gap-2 px-4 sm:px-5 py-4 border-t border-ink-100">
          <button disabled={!dirty || busy} onClick={save} className="btn-primary !py-2 disabled:opacity-50"><Save size={16} /> Save delivery charges</button>
          <button onClick={() => { setR(toStr(data.defaults)); setMsg({ text: 'Starting rates filled in. Save to use them.' }) }} className="btn-ghost !py-2"><RotateCcw size={16} /> Starting rates</button>
          {msg && <p className={`text-sm ${msg.err ? 'text-red-600' : msg.ok ? 'text-green-700' : 'text-ink-600'}`}>{msg.text}</p>}
        </div>
      </div>

      <div className="card p-4 sm:p-5">
        <p className="font-bold flex items-center gap-2 mb-3"><Calculator size={16} /> Try a delivery charge (saved rates)</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm"><span className="font-semibold">Weight (kg)</span><input value={tryKg} onChange={(e) => setTryKg(cleanNum(e.target.value))} inputMode="decimal" className="mt-1 w-28 block border border-ink-200 rounded-lg px-2.5 py-1.5 bg-white" /></label>
          <label className="text-sm"><span className="font-semibold">Delivery PIN code</span><input value={tryPin} onChange={(e) => setTryPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" className="mt-1 w-32 block border border-ink-200 rounded-lg px-2.5 py-1.5 bg-white" /></label>
          <button onClick={tryIt} disabled={!(Number(tryKg) > 0) || tryPin.length !== 6} className="btn-ghost !py-2 disabled:opacity-50">Calculate</button>
        </div>
        {tried && (tried.error
          ? <p className="text-sm text-red-600 mt-3">{tried.error}</p>
          : tried.zone === 'quote'
            ? <p className="text-sm mt-3">{tried.zoneName}: no online orders; the customer is asked to call for a delivery quote.</p>
            : <p className="text-sm mt-3">{tried.zoneName}: customer pays <b>{tried.shippingFee ? inr(tried.shippingFee) : 'free / flat rule'}</b>{tried.byWeight ? ` for ${tried.chargedKg} kg` : ' (light order rule)'}.</p>)}
        <p className="text-[11px] text-ink-500 mt-3">Ladakh (194…), Andaman &amp; Nicobar (744…) and Lakshadweep (68255…) have no surface courier from Ner, so customers there are asked to call 7620377278.</p>
      </div>
    </div>
  )
}
