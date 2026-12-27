import crypto from 'node:crypto'

// Authenticator-app codes (TOTP, RFC 6238): the same 6-digit, 30-second codes
// that Google Authenticator, Microsoft Authenticator and Authy show.
// Built on Node's crypto only. The secret is stored ENCRYPTED in the database
// (AES-256-GCM with a key derived from TOTP_KEY or JWT_SECRET), so a database
// leak alone does not reveal it. Backup codes are stored only as hashes.

const STEP = 30 // seconds per code
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Encode(buf) {
  let bits = 0, value = 0, out = ''
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5 }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}
function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0, value = 0
  const out = []
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch); bits += 5
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8 }
  }
  return Buffer.from(out)
}

export const newSecret = () => base32Encode(crypto.randomBytes(20)) // 160-bit secret, 32 characters

// HOTP code for one 30-second step
function codeAt(secret, step) {
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(step))
  const h = crypto.createHmac('sha1', base32Decode(secret)).update(msg).digest()
  const off = h[h.length - 1] & 15
  const n = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]
  return String(n % 1_000_000).padStart(6, '0')
}

const sameText = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))

/**
 * Check a 6-digit code, allowing one step of clock drift either way.
 * Returns the step that matched (store it so the same code can't be used twice), or -1.
 */
export function checkCode(secret, code, lastStep = -1) {
  const c = String(code || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(c) || !secret) return -1
  const now = Math.floor(Date.now() / 1000 / STEP)
  for (const s of [now, now - 1, now + 1]) {
    if (s <= lastStep) continue // already used
    if (sameText(codeAt(secret, s), c)) return s
  }
  return -1
}

export const otpauthUrl = (secret, account, issuer = 'AnimalVeda Admin') =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${STEP}`

// ---- Encryption of the stored secret ----
const key = () => crypto.createHash('sha256').update('animalveda-totp:' + (process.env.TOTP_KEY || process.env.JWT_SECRET || '')).digest()
export function encrypt(text) {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv)
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64url')).join('.')
}
export function decrypt(blob) {
  try {
    const [iv, tag, enc] = String(blob).split('.').map((s) => Buffer.from(s, 'base64url'))
    const d = crypto.createDecipheriv('aes-256-gcm', key(), iv)
    d.setAuthTag(tag)
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8')
  } catch { return null }
}

// ---- Backup codes: 10 one-time codes like "4K7Q-9MXD", stored as SHA-256 hashes ----
const BACKUP_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O, 1/I
const hashBackup = (code) => crypto.createHash('sha256').update(String(code).toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex')
export function newBackupCodes(n = 10) {
  const codes = Array.from({ length: n }, () => {
    const b = crypto.randomBytes(8)
    const s = Array.from(b, (x) => BACKUP_CHARS[x % BACKUP_CHARS.length]).join('')
    return `${s.slice(0, 4)}-${s.slice(4)}`
  })
  return { codes, hashes: codes.map(hashBackup) }
}
/** Index of the matching backup code hash, or -1 */
export function findBackup(hashes = [], code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (c.length !== 8) return -1
  const h = hashBackup(c)
  return hashes.findIndex((x) => x.length === h.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h)))
}
