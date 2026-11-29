import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ShieldBan, ShieldCheck, Search, RefreshCw, Monitor, Smartphone } from 'lucide-react'
import { api } from '@/lib/api'
import { PageHead, Loading, ErrorBox, timeAgo, fmtDateTime } from './ui'

// Admin: block or unblock IP addresses. A blocked IP can't log in, order,
// send requests or reviews (the server refuses every API call from it).
export default function BlockedIps() {
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const [ip, setIp] = useState(params.get('ip') || '')
  const [reason, setReason] = useState('')
  const [search, setSearch] = useState('')
  const q = useQuery({ queryKey: ['blocked-ips'], queryFn: () => api.get('/admin/blocked-ips'), refetchInterval: 30_000 })
  const refresh = () => qc.invalidateQueries({ queryKey: ['blocked-ips'] })
  const block = useMutation({
    mutationFn: (body) => api.post('/admin/blocked-ips', body),
    onSuccess: () => { setIp(''); setReason(''); refresh() },
  })
  const unblock = useMutation({ mutationFn: (id) => api.del(`/admin/blocked-ips/${id}`), onSuccess: refresh })

  const data = q.data || { blocked: [], recent: [] }
  const blockedSet = useMemo(() => new Set(data.blocked.map((b) => b.ip)), [data.blocked])
  // One row per IP: latest visit, the signed-in user if any, how many visits
  const visitors = useMemo(() => {
    const by = new Map()
    for (const r of data.recent) {
      const cur = by.get(r.ip)
      if (!cur) by.set(r.ip, { ...r, sessions: 1, views: r.views || 0 })
      else { cur.sessions++; cur.views += r.views || 0; if (!cur.user && r.user) cur.user = r.user }
    }
    const s = search.trim().toLowerCase()
    return [...by.values()].filter((v) => !s || `${v.ip} ${v.user?.name || ''} ${v.user?.email || ''} ${v.path || ''}`.toLowerCase().includes(s))
  }, [data.recent, search])

  if (q.isLoading) return <Loading label="Loading blocked IPs…" />
  if (q.isError) return <ErrorBox error={q.error} />

  const doBlock = (target, why) => {
    if (!window.confirm(`Block ${target}? Anyone using this IP will be refused by the store (no login, orders, requests or reviews).`)) return
    block.mutate({ ip: target, reason: why || undefined })
  }

  return (
    <div>
      <PageHead title="Blocked IPs" sub="Stop a person or bot from using the store by blocking their IP address."
        right={<button onClick={() => q.refetch()} className="btn-ghost !py-2 !px-3 text-sm"><RefreshCw size={15} className={q.isFetching ? 'animate-spin' : ''} /> Refresh</button>} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-5 min-w-0">
          {/* Block form */}
          <section className="card p-4 sm:p-5">
            <p className="font-bold">Block an IP address</p>
            <p className="text-xs text-ink-500 mt-1">Your IP is <b className="font-mono text-ink-700">{data.yourIp || 'unknown'}</b>. You can't block yourself.</p>
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (ip.trim()) doBlock(ip.trim(), reason.trim()) }}>
              <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="e.g. 49.36.12.8" maxLength={64}
                className="w-full rounded-xl border border-ink-200 px-3 py-2.5 text-sm font-mono outline-none focus:border-brand-400" />
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional), e.g. fake orders" maxLength={200}
                className="w-full rounded-xl border border-ink-200 px-3 py-2.5 text-sm outline-none focus:border-brand-400" />
              {block.isError && <p className="text-sm text-red-600">{block.error.message}</p>}
              <button type="submit" disabled={!ip.trim() || block.isPending} className="btn-primary !py-2.5 w-full !bg-red-600 hover:!bg-red-700 disabled:opacity-50">
                <ShieldBan size={16} /> {block.isPending ? 'Blocking…' : 'Block IP'}
              </button>
            </form>
          </section>

          {/* Blocked list */}
          <section className="card p-4 sm:p-5">
            <p className="font-bold mb-3">Blocked ({data.blocked.length})</p>
            {data.blocked.length === 0 && <p className="text-sm text-ink-500">No IPs are blocked.</p>}
            <ul className="divide-y divide-ink-100">
              {data.blocked.map((b) => (
                <li key={b._id} className="py-2.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-red-50 text-red-600 grid place-items-center shrink-0"><ShieldBan size={17} /></span>
                  <span className="flex-1 min-w-0">
                    <b className="font-mono text-sm break-all">{b.ip}</b>
                    <span className="block text-xs text-ink-500 truncate">{b.reason || 'No reason given'} · {fmtDateTime(b.createdAt)}</span>
                  </span>
                  <button disabled={unblock.isPending} onClick={() => { if (window.confirm(`Unblock ${b.ip}?`)) unblock.mutate(b._id) }}
                    className="btn-ghost !py-1.5 !px-3 text-xs shrink-0"><ShieldCheck size={14} /> Unblock</button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Recent visitors */}
        <section className="card p-4 sm:p-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="font-bold">Visitors in the last 24 hours ({visitors.length})</p>
            <div className="flex items-center bg-white rounded-full px-3 ring-1 ring-ink-200 focus-within:ring-brand-400 min-w-[200px]">
              <Search size={15} className="text-ink-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="IP, name, email, page…" className="w-full bg-transparent py-1.5 px-2 text-sm outline-none" />
            </div>
          </div>
          {visitors.length === 0 && <p className="text-sm text-ink-500">No visitors with a recorded IP yet. New visits show up here.</p>}
          <ul className="divide-y divide-ink-100">
            {visitors.map((v) => {
              const isBlocked = blockedSet.has(v.ip)
              const isYou = v.ip === data.yourIp
              return (
                <li key={v.ip} className="py-2.5 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-sand-100 text-ink-700 grid place-items-center shrink-0">
                    {v.device === 'mobile' ? <Smartphone size={16} /> : <Monitor size={16} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2 flex-wrap">
                      <b className="font-mono text-sm break-all">{v.ip}</b>
                      {isYou && <span className="text-[10px] font-extrabold uppercase bg-green-100 text-green-800 rounded-full px-2 py-0.5">You</span>}
                      {isBlocked && <span className="text-[10px] font-extrabold uppercase bg-red-100 text-red-700 rounded-full px-2 py-0.5">Blocked</span>}
                    </span>
                    <span className="block text-xs text-ink-500 truncate">
                      {v.user ? `${v.user.name || 'User'} (${v.user.email || ''})` : 'Guest'} · {v.views} page{v.views === 1 ? '' : 's'} · {v.path || '/'} · {timeAgo(v.lastSeen)}
                    </span>
                  </span>
                  {!isBlocked && !isYou && (
                    <button disabled={block.isPending} onClick={() => doBlock(v.ip, v.user ? `Visitor ${v.user.email || v.user.name}` : '')}
                      className="btn-ghost !py-1.5 !px-3 text-xs shrink-0 !text-red-600 !border-red-200"><ShieldBan size={14} /> Block</button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
