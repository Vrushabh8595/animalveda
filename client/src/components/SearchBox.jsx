import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Clock, TrendingUp, X, ArrowUpRight, Camera, LayoutGrid } from 'lucide-react'
import { matchProducts, matchCategories, POPULAR, recentSearches, saveSearch, clearSearches } from '@/lib/search'
import { inr } from '@/lib/format'

// Search box with live suggestions: recent + popular searches while empty,
// matching categories and products while typing. Keyboard: ↑ ↓ Enter Esc.
export default function SearchBox({ placeholder, variant = 'desktop', onDone }) {
  const nav = useNavigate()
  const id = useId()
  const wrap = useRef(null)
  const input = useRef(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState(() => recentSearches())
  const term = q.trim()

  const cats = useMemo(() => (term ? matchCategories(term).slice(0, 3) : []), [term])
  const prods = useMemo(() => (term ? matchProducts(term).slice(0, 6) : []), [term])

  // Flat list of keyboard-selectable rows
  const rows = useMemo(() => {
    if (!term) return [...recent.map((t) => ({ kind: 'text', t })), ...POPULAR.map((t) => ({ kind: 'text', t }))]
    return [
      ...cats.map((c) => ({ kind: 'link', to: `/category/${c.slug}`, t: c.name })),
      ...prods.map((p) => ({ kind: 'link', to: `/product/${p.slug}`, t: p.name })),
      { kind: 'text', t: term },
    ]
  }, [term, recent, cats, prods])

  useEffect(() => { setActive(-1) }, [term, open])
  useEffect(() => {
    const out = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [])

  const finish = () => { setOpen(false); input.current?.blur(); onDone?.() }
  const go = (row) => {
    if (row.kind === 'link') { if (term) saveSearch(term); nav(row.to) }
    else { saveSearch(row.t); setQ(row.t); nav(`/search?q=${encodeURIComponent(row.t)}`) }
    setRecent(recentSearches()); finish()
  }
  const submit = (e) => {
    e.preventDefault()
    if (active >= 0 && rows[active]) return go(rows[active])
    if (!term) { input.current?.focus(); return }
    go({ kind: 'text', t: term })
  }
  const onKey = (e) => {
    if (e.key === 'Escape') { setOpen(false); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, rows.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)) }
  }
  const rowId = (i) => `${id}-opt-${i}`
  const isActive = (i) => (i === active ? 'bg-sand-100' : '')
  let i = -1 // running index across sections

  const desktop = variant === 'desktop'
  return (
    <div ref={wrap} className="relative w-full">
      <form onSubmit={submit} role="search"
        className={desktop
          ? 'flex items-center w-full bg-sand-100 rounded-full px-4 ring-1 ring-transparent focus-within:ring-brand-300 focus-within:bg-white transition'
          : 'flex items-center bg-sand-100 rounded-xl px-3 ring-1 ring-ink-100 focus-within:ring-brand-300 focus-within:bg-white transition'}>
        <Search size={desktop ? 19 : 18} className="text-ink-500 shrink-0" />
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => { setRecent(recentSearches()); setOpen(true) }} onKeyDown={onKey}
          placeholder={placeholder} enterKeyHint="search" autoComplete="off" spellCheck="false"
          role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? rowId(active) : undefined}
          className={`w-full min-w-0 bg-transparent outline-none ${desktop ? 'py-2.5 px-2.5 text-sm' : 'py-2.5 px-2'}`} />
        {q && <button type="button" onClick={() => { setQ(''); input.current?.focus() }} className="p-1 text-ink-500 hover:text-ink-900" aria-label="Clear search"><X size={16} /></button>}
        {desktop && <button type="submit" className="text-sm font-bold text-brand-600 shrink-0 pl-2">Search</button>}
      </form>

      {open && (
        <div id={`${id}-list`} role="listbox"
          className="absolute left-0 right-0 top-full mt-2 z-[60] bg-white rounded-2xl shadow-2xl ring-1 ring-ink-100 overflow-hidden max-h-[70vh] overflow-y-auto animate-fade-in">
          {!term ? (
            <div className="p-3">
              {recent.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between px-1 mb-1">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">Recent searches</p>
                    <button type="button" onClick={() => { clearSearches(); setRecent([]) }} className="text-xs font-semibold text-ink-500 hover:text-brand-700">Clear</button>
                  </div>
                  {recent.map((t) => { i += 1; const n = i; return (
                    <button key={t} id={rowId(n)} role="option" aria-selected={n === active} type="button" onClick={() => go({ kind: 'text', t })}
                      className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-xl text-sm text-left hover:bg-sand-100 ${isActive(n)}`}>
                      <Clock size={15} className="text-ink-400 shrink-0" /> <span className="truncate">{t}</span>
                    </button>
                  ) })}
                </div>
              )}
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500 px-1 mb-2">Popular right now</p>
              <div className="flex flex-wrap gap-2 px-1">
                {POPULAR.map((t) => { i += 1; const n = i; return (
                  <button key={t} id={rowId(n)} role="option" aria-selected={n === active} type="button" onClick={() => go({ kind: 'text', t })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-sand-100 text-ink-700 hover:bg-brand-50 hover:text-brand-700 ring-1 ${n === active ? 'ring-brand-400' : 'ring-transparent'}`}>
                    <TrendingUp size={13} /> {t}
                  </button>
                ) })}
              </div>
              <Link to="/request-medicine" onClick={finish} className="mt-3 flex items-center gap-2.5 rounded-xl bg-pine-50 px-3 py-2.5 text-sm text-pine-800 hover:bg-pine-100">
                <Camera size={16} className="shrink-0" /> <span>Looking for a medicine? <b>Send us a photo</b></span>
              </Link>
            </div>
          ) : (
            <div className="py-2">
              {cats.map((c) => { i += 1; const n = i; return (
                <button key={c.slug} id={rowId(n)} role="option" aria-selected={n === active} type="button" onClick={() => go({ kind: 'link', to: `/category/${c.slug}` })}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left hover:bg-sand-100 ${isActive(n)}`}>
                  <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 grid place-items-center shrink-0"><LayoutGrid size={16} /></span>
                  <span className="flex-1 min-w-0"><b>{c.name}</b><span className="block text-xs text-ink-500">Category</span></span>
                  <ArrowUpRight size={15} className="text-ink-400" />
                </button>
              ) })}
              {prods.length > 0 && <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500 px-4 pt-2 pb-1">Products</p>}
              {prods.map((p) => { i += 1; const n = i; const v = p.variants[0]; return (
                <button key={p.id} id={rowId(n)} role="option" aria-selected={n === active} type="button" onClick={() => go({ kind: 'link', to: `/product/${p.slug}` })}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-sand-100 ${isActive(n)}`}>
                  <span className="w-11 h-11 rounded-xl bg-sand-100 overflow-hidden shrink-0">{p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-contain" loading="lazy" />}</span>
                  <span className="flex-1 min-w-0">
                    <Highlight text={p.name} term={term} />
                    <span className="block text-xs text-ink-500">{p.brand}{v?.size ? ` · ${v.size}` : ''}</span>
                  </span>
                  {v && <span className="text-sm font-bold text-ink-900 shrink-0">{inr(v.price)}</span>}
                </button>
              ) })}
              {!cats.length && !prods.length && (
                <div className="px-4 py-3 text-sm text-ink-700">
                  No products match “<b>{term}</b>”.
                  <Link to="/request-medicine" onClick={finish} className="mt-2 flex items-center gap-2 rounded-xl bg-pine-50 px-3 py-2.5 text-pine-800 hover:bg-pine-100">
                    <Camera size={16} className="shrink-0" /> <span>Can’t find it? <b>Request it</b> and we’ll source it for you</span>
                  </Link>
                </div>
              )}
              {(() => { i += 1; const n = i; return (
                <button id={rowId(n)} role="option" aria-selected={n === active} type="button" onClick={() => go({ kind: 'text', t: term })}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 mt-1 border-t border-ink-100 text-sm font-bold text-brand-700 text-left hover:bg-sand-100 ${isActive(n)}`}>
                  <Search size={15} /> See all results for “{term}”
                </button>
              ) })()}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Bold the parts of the name that match what was typed
function Highlight({ text, term }) {
  const ws = term.toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!ws.length) return <span className="block text-sm text-ink-900 truncate">{text}</span>
  const parts = text.split(new RegExp(`(${ws.join('|')})`, 'ig'))
  return (
    <span className="block text-sm text-ink-700 truncate">
      {parts.map((s, k) => (ws.some((w) => new RegExp(`^${w}$`, 'i').test(s)) ? <b key={k} className="text-ink-900">{s}</b> : s))}
    </span>
  )
}
