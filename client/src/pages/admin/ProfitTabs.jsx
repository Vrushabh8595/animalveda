import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Undo2, Truck, Package, Search, Save, AlertTriangle, Check } from 'lucide-react'
import { api } from '@/lib/api'
import { inr } from '@/lib/format'
import { Stat, Panel, Loading, ErrorBox, fmtNum, fmtDate, ItemImg } from './ui'

/* ------------------------------- Return loss ------------------------------- */
// Only the money lost on returns: for every returned unit we lose the courier
// charge we paid to send it (product ₹100, courier ₹10 → ₹10 lost; 100 such
// returns → 100 × ₹10 = ₹1,000).
export function ReturnLoss({ d, rangeText }) {
  const t = d.totals
  const rows = d.products.filter((p) => p.returned > 0).sort((a, b) => b.returnsLoss - a.returnsLoss)
  const units = rows.reduce((n, p) => n + p.returned, 0)
  const perUnit = units ? t.returnsLoss / units : 0
  return (
    <div>
      <div className={`card p-5 sm:p-6 mb-4 flex flex-wrap items-center gap-4 ${t.returnsLoss ? 'ring-2 ring-red-200' : 'ring-2 ring-green-200'}`}>
        <span className={`w-12 h-12 rounded-2xl grid place-items-center ${t.returnsLoss ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}><Undo2 /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-500">Courier money lost on returns · {rangeText}</p>
          <p className={`text-3xl sm:text-4xl font-extrabold ${t.returnsLoss ? 'text-red-600' : 'text-green-700'}`}>{t.returnsLoss ? '−' + inr(t.returnsLoss) : inr(0)}</p>
        </div>
        <p className="text-sm text-ink-700 sm:ml-auto max-w-md">
          {units
            ? <>{fmtNum(units)} unit{units === 1 ? ' was' : 's were'} returned in {fmtNum(t.returns)} order{t.returns === 1 ? '' : 's'}. You paid the courier to deliver {units === 1 ? 'it' : 'them'}, so that charge is lost: {fmtNum(units)} × courier charge = <b className="text-red-600">{inr(t.returnsLoss)}</b>.</>
            : <>No returns in this period, so nothing was lost on courier charges. 🎉</>}
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={Undo2} tone="red" label="Return loss" value={inr(t.returnsLoss)} hint="Courier charge × units returned" />
        <Stat icon={Package} tone="orange" label="Units returned" value={fmtNum(units)} hint={`${fmtNum(t.returns)} returned order${t.returns === 1 ? '' : 's'}`} />
        <Stat icon={Truck} tone="blue" label="Average loss per unit" value={inr(Math.round(perUnit * 100) / 100)} hint="Courier charge paid per unit" />
        <Stat icon={AlertTriangle} tone="amber" label="Share of gross profit" value={t.gross > 0 ? `${((t.returnsLoss / t.gross) * 100).toFixed(1)}%` : '–'} hint="Return loss ÷ gross profit" />
      </div>

      <Panel title="Return loss by product" className="mt-4" right={<span className="text-xs text-ink-500">Biggest loss first</span>}>
        {rows.length === 0 ? <p className="text-sm text-ink-500 py-6 text-center">No products were returned in this period.</p> : (
          <div className="overflow-x-auto -mx-4 sm:-mx-5">
            <table className="w-full text-sm min-w-[600px]">
              <thead className="text-left text-ink-500 bg-ink-50">
                <tr>{['Product', 'Units returned', 'Courier charge / unit', 'Calculation', 'Loss'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const each = p.returned ? p.returnsLoss / p.returned : 0
                  return (
                    <tr key={p.name} className="border-t border-ink-100">
                      <td className="px-4 py-2.5"><span className="flex items-center gap-2.5 min-w-0"><ItemImg src={p.image} alt={p.name} className="w-9 h-9" /><span className="font-semibold truncate max-w-[240px]">{p.name}</span></span></td>
                      <td className="px-4 py-2.5">{fmtNum(p.returned)}</td>
                      <td className="px-4 py-2.5">{each ? inr(Math.round(each * 100) / 100) : <span className="text-amber-700 font-semibold">Not set</span>}</td>
                      <td className="px-4 py-2.5 text-ink-500 whitespace-nowrap">{fmtNum(p.returned)} × {inr(Math.round(each * 100) / 100)}</td>
                      <td className="px-4 py-2.5 font-extrabold text-red-600">−{inr(p.returnsLoss)}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink-200 font-extrabold">
                  <td className="px-4 py-2.5">Total</td>
                  <td className="px-4 py-2.5">{fmtNum(units)}</td>
                  <td className="px-4 py-2.5" colSpan={2} />
                  <td className="px-4 py-2.5 text-red-600">−{inr(t.returnsLoss)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {rows.some((p) => !p.returnsLoss) && <p className="mt-3 text-xs text-amber-800">Some returned products have no courier charge, so their loss shows as ₹0. Set it in the <b>Courier charges</b> tab.</p>}
      </Panel>

      <Panel title={`Returned orders (${d.returns.length})`} className="mt-4">
        {d.returns.length === 0 ? <p className="text-sm text-ink-500 py-6 text-center">No returns in this period. 🎉</p> : (
          <ul className="divide-y divide-ink-100 -my-1">
            {d.returns.map((r) => (
              <li key={r.orderNo} className="py-3">
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-red-50 text-red-600 grid place-items-center shrink-0"><Undo2 size={16} /></span>
                  <div className="flex-1 min-w-0">
                    <Link to={`/admin/orders?open=${r.orderNo}`} className="font-bold hover:text-brand-600">{r.orderNo}</Link>
                    <span className="text-xs text-ink-500"> · {[r.customer, fmtDate(r.createdAt)].filter(Boolean).join(' · ')} · order {inr(r.total)}</span>
                    <ul className="mt-1 space-y-0.5">
                      {(r.lines || []).map((l, i) => (
                        <li key={i} className="text-xs text-ink-700 flex flex-wrap gap-x-2">
                          <span className="truncate max-w-[260px]">{l.name}</span>
                          <span className="text-ink-500">{fmtNum(l.qty)} × {inr(l.charge)} = <b className="text-red-600">{inr(l.loss)}</b></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <b className="text-red-600 shrink-0">−{inr(r.loss)}</b>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

/* ----------------------------- Courier charges ----------------------------- */
// Every product's courier partner charge (per unit) in one list, editable here.
export function CourierCharges() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['courier-charges'], queryFn: () => api.get('/admin/courier-charges') })
  const [edits, setEdits] = useState({}) // id -> text typed
  const [find, setFind] = useState('')
  const [all, setAll] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const items = q.data?.items || []
  const list = useMemo(() => {
    const f = find.trim().toLowerCase()
    return f ? items.filter((p) => p.name.toLowerCase().includes(f)) : items
  }, [items, find])

  const value = (p) => (p.id in edits ? edits[p.id] : p.courierCharge ?? '')
  const bad = (v) => v !== '' && !(Number(v) >= 0 && Number(v) <= 100000)
  const changed = items.filter((p) => p.id in edits && edits[p.id] !== '' && Number(edits[p.id]) !== p.courierCharge)
  const invalid = Object.values(edits).some(bad)
  const missing = items.filter((p) => p.courierCharge == null).length

  const setForAll = () => {
    if (bad(all) || all === '') return
    setEdits(Object.fromEntries(list.map((p) => [p.id, all])))
    setMsg({ text: `${list.length} product${list.length === 1 ? '' : 's'} set to ${inr(Number(all))}. Press Save changes to keep it.` })
  }
  const save = async () => {
    if (!changed.length || invalid) return
    setBusy(true); setMsg(null)
    try {
      const r = await api.patch('/admin/courier-charges', { items: changed.map((p) => ({ id: p.id, courierCharge: Number(edits[p.id]) })) })
      await q.refetch(); setEdits({})
      qc.invalidateQueries({ queryKey: ['admin-profit'] }); qc.invalidateQueries({ queryKey: ['admin-products'] })
      setMsg({ ok: true, text: `Saved ${r.updated} courier charge${r.updated === 1 ? '' : 's'}.` })
    } catch (e) { setMsg({ err: true, text: e.message }) } finally { setBusy(false) }
  }

  if (q.isLoading) return <Loading label="Loading courier charges…" />
  if (q.isError) return <ErrorBox error={q.error} />
  return (
    <div>
      <div className="card p-4 sm:p-5 mb-4 text-sm text-ink-700">
        <p className="font-bold text-ink-900 flex items-center gap-2"><Truck size={16} /> Courier partner charge per unit</p>
        <p className="mt-1">What you pay the courier to deliver one unit of each product. It’s used for profit, and if an order is returned, this charge per unit is the return loss. <b>New orders use the new charge</b>; orders already placed keep the charge from when they were placed.</p>
        {missing > 0 && <p className="mt-2 text-amber-800 font-semibold">{missing} product{missing === 1 ? ' has' : 's have'} no courier charge yet.</p>}
      </div>

      <div className="card p-3 sm:p-4 mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 flex-1 min-w-[200px] border border-ink-200 rounded-xl px-3">
          <Search size={16} className="text-ink-500" />
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a product" className="w-full py-2 outline-none text-sm bg-transparent" />
        </label>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink-700 whitespace-nowrap">Set {find ? 'these' : 'all'} to ₹</span>
          <input value={all} onChange={(e) => setAll(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder="0" aria-label="Courier charge for all listed products"
            className="w-20 border border-ink-200 rounded-xl px-2.5 py-2 text-sm" />
          <button onClick={setForAll} disabled={all === '' || bad(all)} className="btn-ghost !py-2 !px-3 text-sm">Apply</button>
        </div>
        <button onClick={save} disabled={busy || !changed.length || invalid} className="btn-primary !py-2 text-sm disabled:opacity-50">
          <Save size={15} /> {busy ? 'Saving…' : `Save changes${changed.length ? ` (${changed.length})` : ''}`}
        </button>
      </div>
      {msg && <p role={msg.err ? 'alert' : 'status'} className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 ${msg.err ? 'bg-red-50 text-red-700' : msg.ok ? 'bg-green-50 text-green-800' : 'bg-sky-50 text-sky-900'}`}>{msg.ok && <Check size={16} />}{msg.text}</p>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead className="text-left text-ink-500 bg-ink-50">
              <tr>{['Product', 'Price', 'Courier charge / unit (₹)', 'If 100 units are returned'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const v = value(p)
                const isBad = bad(v)
                const edited = p.id in edits && Number(edits[p.id]) !== p.courierCharge
                return (
                  <tr key={p.id} className={`border-t border-ink-100 ${edited ? 'bg-amber-50/60' : ''}`}>
                    <td className="px-4 py-2"><span className="flex items-center gap-2.5 min-w-0"><ItemImg src={p.image} alt={p.name} className="w-9 h-9" /><span className="font-semibold truncate max-w-[280px]">{p.name}</span></span></td>
                    <td className="px-4 py-2 whitespace-nowrap">{p.price != null ? inr(p.price) : '–'}</td>
                    <td className="px-4 py-2">
                      <input value={v} onChange={(e) => setEdits((s) => ({ ...s, [p.id]: e.target.value.replace(/[^\d.]/g, '') }))} inputMode="decimal" placeholder="Not set"
                        aria-label={`Courier charge for ${p.name}`} aria-invalid={isBad}
                        className={`w-28 border rounded-xl px-2.5 py-1.5 ${isBad ? 'border-red-400 bg-red-50' : p.courierCharge == null && !edited ? 'border-amber-300 bg-amber-50' : 'border-ink-200'}`} />
                      {p.sample && !edited && <span className="ml-2 text-[11px] font-bold text-amber-700">sample</span>}
                    </td>
                    <td className="px-4 py-2 text-ink-500 whitespace-nowrap">{v !== '' && !isBad ? <>100 × {inr(Number(v))} = <b className="text-red-600">{inr(100 * Number(v))}</b></> : '–'}</td>
                  </tr>
                )
              })}
              {list.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-500">No products match “{find}”.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
