import { BlockedIp } from '../models/index.js'

// Admin-managed IP blocklist. The list is kept in memory and refreshed every
// 30 seconds, and straight away whenever the admin blocks or unblocks an IP.
let blocked = new Set()
let loadedAt = 0
let loading = null

// "::ffff:1.2.3.4" (IPv4 written as IPv6) and "1.2.3.4" are the same address
export const normalizeIp = (ip = '') => String(ip).trim().replace(/^::ffff:/i, '').toLowerCase()

export function refreshBlockedIps() {
  if (loading) return loading
  loading = BlockedIp.find().select('ip').lean()
    .then((rows) => { blocked = new Set(rows.map((r) => normalizeIp(r.ip))); loadedAt = Date.now() })
    .catch((e) => { loadedAt = Date.now(); console.error('[ipBlock] could not load the blocklist', e.message) })
    .finally(() => { loading = null })
  return loading
}

// Refuse every API request from a blocked IP (the health check stays open).
export async function ipBlock(req, res, next) {
  try {
    if (req.path === '/health') return next()
    if (!loadedAt) await refreshBlockedIps()
    else if (Date.now() - loadedAt > 30_000) refreshBlockedIps()
    if (blocked.size && blocked.has(normalizeIp(req.ip))) {
      return res.status(403).json({
        code: 'IP_BLOCKED',
        message: 'Access from your network has been blocked. If you think this is a mistake, please call us.',
      })
    }
  } catch { /* never take the site down over the blocklist */ }
  next()
}
