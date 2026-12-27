import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ShieldCheck, Smartphone, ArrowLeft } from 'lucide-react'
import Logo from '@/components/Logo'
import { useAuth, warmUpApi } from '@/store/auth'
import { Field, useFieldErrors, errorFeedback, isEmail } from '@/components/FormField'

// /admin/access/<key>: the private admin sign-in link. The server refuses admin
// sign-ins without the key, so the public /login page can't be used for admin.
export const ADMIN_LINK_KEY = 'animalveda-admin-link'

export default function AdminLogin() {
  const login = useAuth((s) => s.login)
  const logout = useAuth((s) => s.logout)
  const signedIn = useAuth((s) => s.user)
  const nav = useNavigate()
  const { key = '' } = useParams()
  useEffect(() => { warmUpApi() }, [])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  // Two-step login: after email + password, the 6-digit code from the authenticator app
  const [needCode, setNeedCode] = useState(false)
  const [code, setCode] = useState('')
  const fe = useFieldErrors()

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!fe.validate({
      email: !email.trim() ? 'Enter your email.' : !isEmail(email) ? 'This email doesn’t look right.' : null,
      password: !password ? 'Enter your password.' : null,
      ...(needCode ? { code: code.replace(/[\s-]/g, '').length < 6 ? 'Enter the 6-digit code from your authenticator app.' : null } : {}),
    })) return
    setBusy(true)
    try {
      const user = await login({ email, password, adminKey: key, ...(needCode ? { code } : {}) })
      if (user?.twoFactorRequired) { setNeedCode(true); setCode(''); return }
      if (user?.role !== 'admin') {
        await logout()
        fe.setError('password', 'Email or password is incorrect.')
        errorFeedback()
        return
      }
      try { localStorage.setItem(ADMIN_LINK_KEY, `/admin/access/${key}`) } catch { /* ignore */ } // so logging out returns here
      nav('/admin', { replace: true })
    } catch (e2) {
      const m = e2.message || ''
      if (e2.data?.twoFactorRequired) { setNeedCode(true); fe.setError('code', m || 'That code isn’t right.'); errorFeedback() }
      else if (/invalid|incorrect|wrong|credentials/i.test(m)) fe.setError('password', 'Email or password is incorrect.')
      else { setErr(m || 'Login failed. Please try again.'); errorFeedback() }
    } finally {
      setBusy(false)
    }
  }

  if (signedIn?.role === 'admin' && !busy) return <Navigate to="/admin" replace />
  return (
    <div className="min-h-screen bg-sand-50 grid place-items-center px-4 py-12">
      <meta name="robots" content="noindex, nofollow" />
      <div className="card p-8 w-full max-w-md">
        <div className="flex justify-center mb-5"><Logo className="h-11" /></div>
        <p className="flex justify-center"><span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[.16em] text-brand-700 bg-brand-50 rounded-full px-3 py-1"><ShieldCheck size={13} /> Admin</span></p>
        <h1 className="text-2xl text-center mt-3">Admin login</h1>
        <form onSubmit={submit} noValidate className="space-y-3 mt-6">
          {!needCode ? (
            <>
              <Field name="email" required error={fe.errors.email} label="Email" type="email" inputMode="email" autoComplete="username" value={email} onChange={(v) => { setEmail(v); fe.clear('email') }} />
              <Field name="password" required error={fe.errors.password} label="Password" type="password" autoComplete="current-password" value={password} onChange={(v) => { setPassword(v); fe.clear('password') }} />
            </>
          ) : (
            <>
              <p className="flex items-start gap-2 text-sm text-ink-700 bg-sand-100 rounded-xl p-3"><Smartphone size={18} className="shrink-0 text-brand-600" />Open your authenticator app and enter the 6-digit code for AnimalVeda Admin. Lost your phone? Enter one of your backup codes instead.</p>
              <Field name="code" required error={fe.errors.code} label="Authenticator code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={10} value={code}
                onChange={(v) => { setCode(v.replace(/[^0-9A-Za-z-]/g, '').toUpperCase()); fe.clear('code') }} />
              <button type="button" onClick={() => { setNeedCode(false); setCode(''); setPassword('') }} className="inline-flex items-center gap-1 text-xs font-bold text-ink-500 hover:text-ink-900"><ArrowLeft size={13} /> Use a different account</button>
            </>
          )}
          {err && <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold text-red-600 bg-red-50 rounded-xl p-3"><AlertCircle size={16} className="shrink-0 mt-px" />{err}</p>}
          <button disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? (needCode ? 'Checking…' : 'Logging in…') : needCode ? 'Verify and log in' : 'Login'}</button>
        </form>
      </div>
    </div>
  )
}
