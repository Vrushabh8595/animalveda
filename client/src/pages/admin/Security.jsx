import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { ShieldCheck, ShieldAlert, Smartphone, Copy, Check, Download, KeyRound } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/store/auth'

// Two-step login for the admin panel with an authenticator app (Google Authenticator,
// Microsoft Authenticator, Authy…). The secret never leaves the server except once, here,
// as the QR code to scan; it is stored encrypted. Turning it on signs out every other device.
export default function Security() {
  const replaceSession = useAuth((s) => s.replaceSession)
  const status = useQuery({ queryKey: ['admin-2fa'], queryFn: () => api.get('/admin/2fa') })
  const [setup, setSetup] = useState(null) // { secret, otpauth }
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [codes, setCodes] = useState(null) // backup codes, shown once
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState('') // 'disable' | 'backup'
  const enabled = status.data?.enabled

  const run = async (fn) => {
    setErr(''); setBusy(true)
    try { await fn() } catch (e) { setErr(e.message || 'Something went wrong. Please try again.') } finally { setBusy(false) }
  }
  const start = () => run(async () => { setSetup(await api.post('/admin/2fa/setup')); setCode('') })
  const enable = (e) => { e.preventDefault(); run(async () => {
    const r = await api.post('/admin/2fa/enable', { code })
    replaceSession(r.user, r.token)
    setCodes(r.backupCodes); setSetup(null); setCode(''); status.refetch()
  }) }
  const newCodes = (e) => { e.preventDefault(); run(async () => {
    const r = await api.post('/admin/2fa/backup-codes', { code })
    setCodes(r.backupCodes); setMode(''); setCode(''); status.refetch()
  }) }
  const disable = (e) => { e.preventDefault(); run(async () => {
    const r = await api.post('/admin/2fa/disable', { password, code })
    replaceSession(r.user, r.token)
    setMode(''); setCode(''); setPassword(''); setCodes(null); status.refetch()
  }) }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-extrabold">Security</h1>
      <p className="text-sm text-ink-500 mt-1">Protect the admin panel with two-step login: after your password, you also enter a 6-digit code from an authenticator app on your phone.</p>

      <div className={`card p-5 mt-5 flex items-start gap-3 ${enabled ? 'ring-1 ring-pine-200' : 'ring-1 ring-amber-200'}`}>
        {enabled ? <ShieldCheck size={26} className="text-pine-600 shrink-0" /> : <ShieldAlert size={26} className="text-amber-500 shrink-0" />}
        <div className="flex-1">
          <p className="font-bold text-ink-900">{status.isLoading ? 'Checking…' : enabled ? 'Two-step login is on' : 'Two-step login is off'}</p>
          <p className="text-sm text-ink-600 mt-0.5">
            {enabled
              ? `Every admin login needs a code from your authenticator app. Backup codes left: ${status.data?.backupLeft ?? '…'}.`
              : 'Anyone with your password and admin link could log in. Turn it on to require your phone too.'}
          </p>
          {!enabled && !setup && !status.isLoading && <button onClick={start} disabled={busy} className="btn-primary !py-2 !px-4 text-sm mt-3"><Smartphone size={15} /> Turn on two-step login</button>}
          {enabled && !mode && (
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => { setMode('backup'); setCode(''); setErr('') }} className="btn-ghost !py-2 !px-4 text-sm"><KeyRound size={15} /> New backup codes</button>
              <button onClick={() => { setMode('disable'); setCode(''); setErr('') }} className="text-sm font-bold text-red-600 hover:underline px-2">Turn off</button>
            </div>
          )}
        </div>
      </div>

      {setup && (
        <form onSubmit={enable} className="card p-5 mt-4">
          <p className="font-bold">1. Scan this QR code with your authenticator app</p>
          <p className="text-sm text-ink-500 mt-1">Use Google Authenticator, Microsoft Authenticator or Authy: tap <b>+</b>, then <b>Scan a QR code</b>.</p>
          <div className="mt-4 flex flex-col sm:flex-row gap-5 items-start">
            <div className="bg-white p-3 rounded-2xl ring-1 ring-ink-100"><QRCodeSVG value={setup.otpauth} size={184} level="M" /></div>
            <div className="text-sm text-ink-600 min-w-0">
              <p>Can’t scan? On this phone, <a href={setup.otpauth} className="font-bold text-brand-600 underline">open it in your authenticator app</a>, or type this key in by hand:</p>
              <CopyText text={setup.secret.replace(/(.{4})/g, '$1 ').trim()} raw={setup.secret} />
            </div>
          </div>
          <p className="font-bold mt-5">2. Enter the 6-digit code the app shows</p>
          <div className="mt-2 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="123456"
              className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-300 w-40 text-center tracking-[.3em] font-mono text-lg" aria-label="6-digit code" />
            <button disabled={busy || code.length !== 6} className="btn-primary !py-2 !px-4 text-sm disabled:opacity-60">{busy ? 'Checking…' : 'Turn on'}</button>
          </div>
          {err && <p role="alert" className="text-sm font-semibold text-red-600 mt-2">{err}</p>}
        </form>
      )}

      {mode === 'backup' && (
        <form onSubmit={newCodes} className="card p-5 mt-4">
          <p className="font-bold">Make new backup codes</p>
          <p className="text-sm text-ink-500 mt-1">Your old backup codes stop working. Enter the current code from your authenticator app.</p>
          <CodeRow code={code} setCode={setCode} busy={busy} label="Make new codes" onCancel={() => setMode('')} />
          {err && <p role="alert" className="text-sm font-semibold text-red-600 mt-2">{err}</p>}
        </form>
      )}

      {mode === 'disable' && (
        <form onSubmit={disable} className="card p-5 mt-4">
          <p className="font-bold">Turn off two-step login</p>
          <p className="text-sm text-ink-500 mt-1">Enter your admin password and a code from your authenticator app (or a backup code).</p>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Admin password" className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-300 mt-3 w-full max-w-xs" aria-label="Admin password" />
          <CodeRow code={code} setCode={setCode} busy={busy} label="Turn off" danger allowBackup onCancel={() => setMode('')} />
          {err && <p role="alert" className="text-sm font-semibold text-red-600 mt-2">{err}</p>}
        </form>
      )}

      {codes && (
        <div className="card p-5 mt-4 ring-2 ring-brand-300">
          <p className="font-bold">Save your backup codes now</p>
          <p className="text-sm text-ink-600 mt-1">If you lose your phone, each code lets you log in once instead of an authenticator code. You won’t see them again, so download or write them down and keep them somewhere safe.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm bg-sand-100 rounded-xl p-4">{codes.map((c) => <span key={c}>{c}</span>)}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyText text="Copy codes" raw={codes.join('\n')} button />
            <button onClick={() => download(codes)} className="btn-ghost !py-2 !px-4 text-sm"><Download size={15} /> Download</button>
            <button onClick={() => setCodes(null)} className="btn-ghost !py-2 !px-4 text-sm">I’ve saved them</button>
          </div>
        </div>
      )}

      {err && !setup && !mode && <p role="alert" className="text-sm font-semibold text-red-600 mt-3">{err}</p>}
      <p className="text-xs text-ink-500 mt-6">Turning two-step login on or off logs out the admin panel on every other device.</p>
    </div>
  )
}

function CodeRow({ code, setCode, busy, label, danger, allowBackup, onCancel }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <input value={code} onChange={(e) => setCode(allowBackup ? e.target.value.replace(/[^0-9A-Za-z-]/g, '').toUpperCase().slice(0, 9) : e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode={allowBackup ? 'text' : 'numeric'} autoComplete="one-time-code" placeholder={allowBackup ? 'Code or backup code' : '123456'}
        className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-300 w-48 text-center tracking-[.2em] font-mono" aria-label="Authenticator code" />
      <button disabled={busy || code.length < 6} className={`${danger ? 'bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold' : 'btn-primary'} !py-2 !px-4 text-sm disabled:opacity-60`}>{busy ? 'Checking…' : label}</button>
      <button type="button" onClick={onCancel} className="btn-ghost !py-2 !px-4 text-sm">Cancel</button>
    </div>
  )
}

function CopyText({ text, raw, button }) {
  const [done, setDone] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(raw); setDone(true); setTimeout(() => setDone(false), 1500) } catch { /* ignore */ } }
  if (button) return <button type="button" onClick={copy} className="btn-ghost !py-2 !px-4 text-sm">{done ? <Check size={15} /> : <Copy size={15} />} {done ? 'Copied' : text}</button>
  return (
    <button type="button" onClick={copy} className="mt-2 flex items-center gap-2 rounded-xl bg-sand-100 px-3 py-2 font-mono text-sm text-ink-900 break-all text-left">
      {text} {done ? <Check size={14} className="shrink-0 text-pine-600" /> : <Copy size={14} className="shrink-0 text-ink-500" />}
    </button>
  )
}

function download(codes) {
  const blob = new Blob([`AnimalVeda admin backup codes\nEach code works once.\n\n${codes.join('\n')}\n`], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'animalveda-admin-backup-codes.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
