import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Undo2, Truck, Package, Search, Save, AlertTriangle, Check, Plus, Trash2, Scale, ReceiptText, Pencil, X } from 'lucide-react'
import { api } from '@/lib/api'
import { inr } from '@/lib/format'
import { courierFor, fmtKg } from '@/lib/courier'
import { Stat, Panel, Loading, ErrorBox, fmtNum, fmtDate, ItemImg } from './ui'

const money = (v) => /^\d{0,6}(\.\d{0,2})?$/.test(v)
const cleanNum = (v) => v.replace(/[^\d.]/g, '')

/* ----------------------- Actual courier charge (one order) ----------------------- */
// Shows the order's courier charge; the admin can type what the courier really billed.
function OrderCharge({ id, estimate, actual, onSaved }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async (charge) => {
    setBusy(true); setErr('')
    try {
      await api.patch(`/admin/orders/${id}/courier`, { charge })
      setOpen(false)
      qc.invalidateQueries({ queryKey: ['admin-profit'] }); qc.invalidateQueries({ queryKey: ['courier-orders'] })
      onSaved?.()
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  if (!open) {
    return (
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <b>{inr(actual ?? estimate)}</b>
        <span className={`text-[10px] font-bold uppercase tracking-wide rounded px-1.5 py-0.5 ${actual != null ? 'bg-green-100 text-green-800' : 'bg-ink-100 text-ink-600'}`}>{actual != null ? 'actual' : 'rate card'}</span>
        <button onClick={() => { setV(actual != null ? String(actual) : ''); setOpen(true) }} className="p-1 rounded-md text-ink-500 hover:text-brand-700 hover:bg-brand-50" aria-label="Enter the actual courier charge"><Pencil size={14} /></button>
      </span>
    )
  }
  const bad = v === '' || !money(v)
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="text-sm">₹</span>
      <input autoFocus value={v} onChange={(e) => setV(cleanNum(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter' && !bad) save(Number(v)); if (e.key === 'Escape') setOpen(false) }}
        inputMode="decimal" placeholder={String(estimate)} aria-label="Actual courier charge" className="w-24 border border-ink-200 rounded-lg px-2 py-1 text-sm" />
      <button disabled={busy || bad} onClick={() => save(Number(v))} className="px-2.5 py-1 rounded-lg bg-ink-900 text-white text-xs font-bold disabled:opacity-40">{busy ? '…' : 'Save'}</button>
      {actual != null && <button disabled={busy} onClick={() => save(null)} className="px-2 py-1 rounded-lg text-xs font-semibold text-ink-600 hover:bg-ink-100">Use rate card</button>}
      <button onClick={() => setOpen(false)} className="p-1 rounded-md text-ink-500 hover:bg-ink-100" aria-label="Cancel"><X size={14} /></button>
      {err && <span role="alert" className="w-full text-xs text-red-600">{err}</span>}
    </span>
  )
}

/* ------------------------------- Return loss ------------------------------- */
// Only the money lost on returns. The courier charges once per order (by
// weight), so each returned order loses its one courier charge:
// 100 returned orders × ₹10 = ₹1,000.
export function ReturnLoss({ d, rangeText }) {
  const t = d.totals
  const list = d.returns || []
  const n = list.length
  const units = list.reduce((a, r) => a + (r.units || 0), 0)
  const avg = n ? t.returnsLoss / n : 0
  const same = n > 1 && list.every((r) => r.loss === list[0].loss)
  return (
    <div>
      <div className={`card p-5 sm:p-6 mb-4 flex flex-wrap items-center gap-4 ${t.returnsLoss ? 'ring-2 ring-red-200' : 'ring-2 ring-green-200'}`}>
        <span className={`w-12 h-12 rounded-2xl grid place-items-center ${t.returnsLoss ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}><Undo2 /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-500">Courier money lost on returns · {rangeText}</p>
          <p className={`text-3xl sm:text-4xl font-extrabold ${t.returnsLoss ? 'text-red-600' : 'text-green-700'}`}>{t.returnsLoss ? '−' + inr(t.returnsLoss) : inr(0)}</p>
        </div>
        <p className="text-sm text-ink-700 sm:ml-auto max-w-md">
          {n
            ? <>{fmtNum(n)} order{n === 1 ? ' was' : 's were'} returned. The courier charges <b>once per order</b> (by parcel weight), so each return loses that order’s one courier charge
              {same ? <>: {fmtNum(n)} × {inr(list[0].loss)} = <b className="text-red-600">{inr(t.returnsLoss)}</b>.</> : <>. Added together: <b className="text-red-600">{inr(t.returnsLoss)}</b>.</>}</>
            : <>No returns in this period, so nothing was lost on courier charges. 🎉</>}
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={Undo2} tone="red" label="Return loss" value={inr(t.returnsLoss)} hint="One courier charge per returned order" />
        <Stat icon={Package} tone="orange" label="Returned orders" value={fmtNum(n)} hint={`${fmtNum(units)} unit${units === 1 ? '' : 's'} in them`} />
        <Stat icon={Truck} tone="blue" label="Average loss per order" value={inr(Math.round(avg * 100) / 100)} hint="Courier charge per returned order" />
        <Stat icon={AlertTriangle} tone="amber" label="Share of gross profit" value={t.gross > 0 ? `${((t.returnsLoss / t.gross) * 100).toFixed(1)}%` : '–'} hint="Return loss ÷ gross profit" />
      </div>

      <Panel title={`Returned orders (${n})`} className="mt-4" right={<span className="text-xs text-ink-500">Click ✎ to enter what the courier actually charged</span>}>
        {n === 0 ? <p className="text-sm text-ink-500 py-6 text-center">No returns in this period. 🎉</p> : (
          <div className="overflow-x-auto -mx-4 sm:-mx-5">
            <table className="w-full text-sm min-w-[720px]">
              <thead className="text-left text-ink-500 bg-ink-50">
                <tr>{['Order', 'Items', 'Parcel weight', 'Courier charge (once)', 'Loss'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.orderNo} className="border-t border-ink-100 align-top">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <Link to={`/admin/orders?open=${r.orderNo}`} className="font-bold hover:text-brand-600">{r.orderNo}</Link>
                      <p className="text-xs text-ink-500">{[r.customer, fmtDate(r.createdAt)].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-700 max-w-[280px]">{r.items}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{fmtKg(r.weight)}{r.weightGuessed && <span title="Some items have no weight; 500 g assumed" className="ml-1 text-amber-700">*</span>}</td>
                    <td className="px-4 py-2.5">{r.id ? <OrderCharge id={r.id} estimate={r.estimate} actual={r.actual} /> : inr(r.loss)}</td>
                    <td className="px-4 py-2.5 font-extrabold text-red-600 whitespace-nowrap">−{inr(r.loss)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink-200 font-extrabold">
                  <td className="px-4 py-2.5">Total</td>
                  <td className="px-4 py-2.5 text-ink-500 font-semibold">{fmtNum(n)} order{n === 1 ? '' : 's'}</td>
                  <td className="px-4 py-2.5" colSpan={2} />
                  <td className="px-4 py-2.5 text-red-600">−{inr(t.returnsLoss)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {list.some((r) => r.weightGuessed) && <p className="mt-3 text-xs text-amber-800">* Some items have no shipping weight, so 500 g was assumed. Add weights in <b>Courier charges → Product weights</b>.</p>}
      </Panel>
    </div>
  )
}

/* ----------------------------- Courier charges ----------------------------- */
const SECTIONS = [['rates', 'Rate card', Scale], ['orders', 'Order charges', ReceiptText], ['weights', 'Product weights', Package]]

export function CourierCharges() {
  const [sec, setSec] = useState('rates')
  const q = useQuery({ queryKey: ['courier'], queryFn: () => api.get('/admin/courier') })
  if (q.isLoading) return <Loading label="Loading courier charges…" />
  if (q.isError) return <ErrorBox error={q.error} />
  return (
    <div>
      <div className="card p-4 sm:p-5 mb-4 text-sm text-ink-700">
        <p className="font-bold text-ink-900 flex items-center gap-2"><Truck size={16} /> The courier charges once per order, by weight</p>
        <p className="mt-1">Each order is one parcel. Its courier charge comes from the rate card below, using the parcel’s total weight (all items added up). If the courier bills a different amount, enter it on the order. If an order is returned, that one charge is the return loss. <b>Rate card changes apply to new orders</b>; placed orders keep their charge.</p>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4 bg-ink-100/70 p-1 rounded-xl w-fit" role="tablist" aria-label="Courier sections">
        {SECTIONS.map(([k, l, Icon]) => (
          <button key={k} role="tab" aria-selected={sec === k} onClick={() => setSec(k)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-bold transition ${sec === k ? 'bg-white shadow-sm text-ink-900' : 'text-ink-600 hover:text-ink-900'}`}>
            <Icon size={15} /> {l}
          </button>
        ))}
      </div>
      {sec === 'rates' && <RateCard data={q.data} refetch={q.refetch} />}
      {sec === 'orders' && <OrderCharges />}
      {sec === 'weights' && <Weights data={q.data} refetch={q.refetch} />}
    </div>
  )
}

function RateCard({ data, refetch }) {
  const qc = useQueryClient()
  const toRows = (r) => r.slabs.map((s) => ({ upToKg: String(s.upToKg), charge: String(s.charge) }))
  const [rows, setRows] = useState(() => toRows(data.rates))
  const [extra, setExtra] = useState(String(data.rates.extraPerKg ?? 0))
  const [tryKg, setTryKg] = useState('2.5')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const parsed = { slabs: rows.map((r) => ({ upToKg: Number(r.upToKg), charge: Number(r.charge) })), extraPerKg: Number(extra) || 0 }
  const rowErr = rows.map((r, i) => {
    if (r.upToKg === '' || !(Number(r.upToKg) > 0)) return 'Enter a weight above 0.'
    if (r.charge === '' || !(Number(r.charge) >= 0)) return 'Enter a charge (₹0 or more).'
    if (rows.some((x, j) => j !== i && Number(x.upToKg) === Number(r.upToKg))) return 'Same weight used twice.'
    return null
  })
  const invalid = !rows.length || rowErr.some(Boolean) || extra === '' || !(Number(extra) >= 0)
  const sorted = [...parsed.slabs].sort((a, b) => a.upToKg - b.upToKg)
  const dirty = JSON.stringify({ slabs: sorted, extraPerKg: parsed.extraPerKg }) !== JSON.stringify(data.rates)
  const setRow = (i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: cleanNum(v) } : r)))

  const save = async () => {
    if (invalid) return
    setBusy(true); setMsg(null)
    try {
      const r = await api.put('/admin/courier/rates', { slabs: sorted, extraPerKg: parsed.extraPerKg })
      setRows(toRows(r.rates)); setExtra(String(r.rates.extraPerKg))
      await refetch(); qc.invalidateQueries({ queryKey: ['courier-orders'] }); qc.invalidateQueries({ queryKey: ['admin-products'] })
      setMsg({ ok: true, text: 'Rate card saved. New orders will use it.' })
    } catch (e) { setMsg({ err: true, text: e.message }) } finally { setBusy(false) }
  }
  const tryG = Number(tryKg) * 1000

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4 items-start">
      <div className="card overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-ink-100 flex items-center justify-between gap-3">
          <p className="font-bold">Charge per order, by parcel weight</p>
          <button onClick={() => { setRows(toRows(data.defaults)); setExtra(String(data.defaults.extraPerKg)); setMsg({ text: 'Sample rates filled in. Change them to match your courier and save.' }) }} className="text-xs font-semibold text-ink-600 hover:text-brand-700">Fill sample rates</button>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-ink-500 bg-ink-50">
            <tr><th className="px-4 py-2.5 font-semibold">Parcel weight up to</th><th className="px-4 py-2.5 font-semibold">Courier charge</th><th className="w-12" /></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-ink-100 align-top">
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-1.5"><input value={r.upToKg} onChange={(e) => setRow(i, 'upToKg', e.target.value)} inputMode="decimal" aria-label={`Slab ${i + 1} weight in kg`} className={`w-24 border rounded-lg px-2.5 py-1.5 ${rowErr[i]?.includes('weight') || rowErr[i]?.includes('twice') ? 'border-red-400 bg-red-50' : 'border-ink-200'}`} /> kg</span>
                </td>
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-1.5">₹ <input value={r.charge} onChange={(e) => setRow(i, 'charge', e.target.value)} inputMode="decimal" aria-label={`Slab ${i + 1} charge`} className={`w-24 border rounded-lg px-2.5 py-1.5 ${rowErr[i]?.includes('charge') ? 'border-red-400 bg-red-50' : 'border-ink-200'}`} /></span>
                  {rowErr[i] && <p className="text-xs text-red-600 mt-1">{rowErr[i]}</p>}
                </td>
                <td className="px-2 py-2"><button onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} disabled={rows.length === 1} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30" aria-label="Remove slab"><Trash2 size={15} /></button></td>
              </tr>
            ))}
            <tr className="border-t border-ink-100">
              <td className="px-4 py-2.5 text-ink-700">Above the last slab, each extra kg</td>
              <td className="px-4 py-2.5"><span className="inline-flex items-center gap-1.5">+ ₹ <input value={extra} onChange={(e) => setExtra(cleanNum(e.target.value))} inputMode="decimal" aria-label="Charge per extra kg" className="w-24 border border-ink-200 rounded-lg px-2.5 py-1.5" /></span></td>
              <td />
            </tr>
          </tbody>
        </table>
        <div className="px-4 sm:px-5 py-3 border-t border-ink-100 flex flex-wrap items-center gap-3">
          <button onClick={() => setRows((rs) => [...rs, { upToKg: '', charge: '' }])} disabled={rows.length >= 20} className="btn-ghost !py-2 !px-3 text-sm"><Plus size={15} /> Add slab</button>
          <button onClick={save} disabled={busy || invalid || !dirty} className="btn-primary !py-2 text-sm disabled:opacity-50 sm:ml-auto"><Save size={15} /> {busy ? 'Saving…' : 'Save rate card'}</button>
        </div>
        {msg && <p role={msg.err ? 'alert' : 'status'} className={`mx-4 sm:mx-5 mb-4 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${msg.err ? 'bg-red-50 text-red-700' : msg.ok ? 'bg-green-50 text-green-800' : 'bg-sky-50 text-sky-900'}`}>{msg.ok && <Check size={16} />}{msg.text}</p>}
      </div>

      <div className="card p-4 sm:p-5">
        <p className="font-bold flex items-center gap-2"><Scale size={16} /> Try it</p>
        <label className="mt-3 flex items-center gap-2 text-sm">Parcel of
          <input value={tryKg} onChange={(e) => setTryKg(cleanNum(e.target.value))} inputMode="decimal" aria-label="Parcel weight in kg" className="w-20 border border-ink-200 rounded-lg px-2.5 py-1.5" /> kg
        </label>
        <p className="mt-2 text-2xl font-extrabold">{invalid || !(tryG > 0) ? '–' : inr(courierFor(tryG, { slabs: sorted, extraPerKg: parsed.extraPerKg }))}</p>
        <p className="text-xs text-ink-500">One charge for the whole order, however many items are in it.</p>
        {!invalid && (
          <ul className="mt-4 space-y-1.5 text-sm border-t border-ink-100 pt-3">
            {[400, 1200, 3000, 6000, 12000].map((g) => (
              <li key={g} className="flex justify-between"><span className="text-ink-500">{fmtKg(g)} parcel</span><b>{inr(courierFor(g, { slabs: sorted, extraPerKg: parsed.extraPerKg }))}</b></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function OrderCharges() {
  const [find, setFind] = useState('')
  const [term, setTerm] = useState('')
  const q = useQuery({ queryKey: ['courier-orders', term], queryFn: () => api.get('/admin/courier/orders' + (term ? `?q=${encodeURIComponent(term)}` : '')) })
  const items = q.data?.items || []
  const withActual = items.filter((o) => o.actual != null).length
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); setTerm(find.trim()) }} className="card p-3 sm:p-4 mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 flex-1 min-w-[200px] border border-ink-200 rounded-xl px-3">
          <Search size={16} className="text-ink-500" />
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find an order number, e.g. AV361685066" className="w-full py-2 outline-none text-sm bg-transparent" />
        </label>
        <button className="btn-ghost !py-2 !px-3.5 text-sm">Search</button>
        {term && <button type="button" onClick={() => { setFind(''); setTerm('') }} className="text-sm font-semibold text-ink-600">Show latest</button>}
        <span className="text-xs text-ink-500 sm:ml-auto">{term ? 'Matching orders' : 'Latest 100 orders'} · {fmtNum(withActual)} with an actual charge</span>
      </form>
      {q.isLoading ? <Loading label="Loading orders…" /> : q.isError ? <ErrorBox error={q.error} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead className="text-left text-ink-500 bg-ink-50">
                <tr>{['Order', 'Items', 'Parcel weight', 'Courier charge (once per order)'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((o) => (
                  <tr key={o.id} className="border-t border-ink-100 align-top">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <Link to={`/admin/orders?open=${o.orderNo}`} className="font-bold hover:text-brand-600">{o.orderNo}</Link>
                      <p className="text-xs text-ink-500">{fmtDate(o.createdAt)} · {o.status}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-700 max-w-[320px]">{o.items}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{fmtKg(o.weight)}{o.weightGuessed && <span title="Some items have no weight; 500 g assumed" className="ml-1 text-amber-700">*</span>}</td>
                    <td className="px-4 py-2.5"><OrderCharge id={o.id} estimate={o.estimate} actual={o.actual} /></td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-500">{term ? `No order matches “${term}”.` : 'No orders yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 border-t border-ink-100 text-xs text-ink-500">“Rate card” = worked out from the parcel weight when the order was placed. “Actual” = what you entered from the courier’s bill. Profit &amp; loss uses the actual charge when there is one.</p>
        </div>
      )}
    </div>
  )
}

function Weights({ data, refetch }) {
  const qc = useQueryClient()
  const [edits, setEdits] = useState({}) // `${id}|${sku}` -> text
  const [find, setFind] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const rows = useMemo(() => data.products.flatMap((p) => p.variants.map((v) => ({ ...v, id: p.id, name: p.name, image: p.image, key: `${p.id}|${v.sku}` }))), [data])
  const list = useMemo(() => {
    const f = find.trim().toLowerCase()
    return f ? rows.filter((r) => r.name.toLowerCase().includes(f) || r.size.toLowerCase().includes(f)) : rows
  }, [rows, find])
  const value = (r) => (r.key in edits ? edits[r.key] : r.weight ?? '')
  const bad = (v) => v !== '' && !(Number(v) >= 1 && Number(v) <= 1000000 && Number.isInteger(Number(v)))
  const changed = rows.filter((r) => r.key in edits && !bad(edits[r.key]) && (edits[r.key] === '' ? r.weight != null : Number(edits[r.key]) !== r.weight))
  const invalid = Object.values(edits).some(bad)
  const unknown = rows.filter((r) => r.weight == null && r.detected == null).length

  const save = async () => {
    if (!changed.length || invalid) return
    setBusy(true); setMsg(null)
    try {
      const r = await api.patch('/admin/courier/weights', { items: changed.map((x) => ({ id: x.id, sku: x.sku, weight: edits[x.key] === '' ? null : Number(edits[x.key]) })) })
      await refetch(); setEdits({})
      qc.invalidateQueries({ queryKey: ['admin-products'] })
      setMsg({ ok: true, text: `Saved ${r.updated} weight${r.updated === 1 ? '' : 's'}. New orders will use them.` })
    } catch (e) { setMsg({ err: true, text: e.message }) } finally { setBusy(false) }
  }

  return (
    <div>
      <div className="card p-3 sm:p-4 mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 flex-1 min-w-[200px] border border-ink-200 rounded-xl px-3">
          <Search size={16} className="text-ink-500" />
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a product or size" className="w-full py-2 outline-none text-sm bg-transparent" />
        </label>
        <button onClick={save} disabled={busy || !changed.length || invalid} className="btn-primary !py-2 text-sm disabled:opacity-50">
          <Save size={15} /> {busy ? 'Saving…' : `Save changes${changed.length ? ` (${changed.length})` : ''}`}
        </button>
      </div>
      <p className="mb-3 text-sm text-ink-700">Shipping weight of one unit, in grams (with packing). Leave it empty to use the weight in the size name{unknown > 0 && <> · <b className="text-amber-800">{unknown} size{unknown === 1 ? ' has' : 's have'} no weight, so {data.defaultGrams} g is assumed</b></>}.</p>
      {msg && <p role={msg.err ? 'alert' : 'status'} className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${msg.err ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>{msg.ok && <Check size={16} />}{msg.text}</p>}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="text-left text-ink-500 bg-ink-50">
              <tr>{['Product', 'Size', 'Weight per unit (g)', 'Used'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const v = value(r)
                const isBad = bad(v)
                const used = v !== '' && !isBad ? Number(v) : r.detected ?? data.defaultGrams
                const src = v !== '' && !isBad ? 'entered' : r.detected != null ? 'from size' : 'assumed'
                const edited = r.key in edits && edits[r.key] !== String(r.weight ?? '')
                return (
                  <tr key={r.key} className={`border-t border-ink-100 ${edited ? 'bg-amber-50/60' : ''}`}>
                    <td className="px-4 py-2"><span className="flex items-center gap-2.5 min-w-0"><ItemImg src={r.image} alt={r.name} className="w-9 h-9" /><span className="font-semibold truncate max-w-[260px]">{r.name}</span></span></td>
                    <td className="px-4 py-2 text-ink-700 whitespace-nowrap">{r.size || '–'}</td>
                    <td className="px-4 py-2">
                      <input value={v} onChange={(e) => setEdits((s) => ({ ...s, [r.key]: e.target.value.replace(/\D/g, '') }))} inputMode="numeric"
                        placeholder={r.detected != null ? String(r.detected) : `${data.defaultGrams}?`} aria-label={`Weight in grams for ${r.name} ${r.size}`} aria-invalid={isBad}
                        className={`w-28 border rounded-xl px-2.5 py-1.5 ${isBad ? 'border-red-400 bg-red-50' : src === 'assumed' ? 'border-amber-300 bg-amber-50' : 'border-ink-200'}`} />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <b>{fmtKg(used)}</b>{' '}
                      <span className={`text-[10px] font-bold uppercase tracking-wide rounded px-1.5 py-0.5 ${src === 'assumed' ? 'bg-amber-100 text-amber-800' : src === 'entered' ? 'bg-green-100 text-green-800' : 'bg-ink-100 text-ink-600'}`}>{src}</span>
                    </td>
                  </tr>
                )
              })}
              {list.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-500">Nothing matches “{find}”.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
