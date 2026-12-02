// A friend's referral code from a share link (animalveda.com/?ref=CODE),
// remembered on this device so checkout can offer it.
const KEY = 'animalveda-ref'
const VALID = /^[A-Z0-9]{4,16}$/

export function captureReferral(search) {
  try {
    const code = new URLSearchParams(search).get('ref')?.trim().toUpperCase()
    if (code && VALID.test(code)) localStorage.setItem(KEY, code)
  } catch { /* ignore */ }
}
export function savedReferral() {
  try { const c = localStorage.getItem(KEY) || ''; return VALID.test(c) ? c : '' } catch { return '' }
}
export function forgetReferral() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
