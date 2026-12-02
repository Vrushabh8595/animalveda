import crypto from 'node:crypto'
import { Settings } from '../models/index.js'

// Secret part of the admin sign-in link (/admin/access/<key>). Admins can only
// sign in when their login carries this key: the public /login page refuses
// admin accounts, so knowing the admin email and password is not enough and
// the admin login page can't be found by guessing a URL. The key lives only in
// the database (never in the code), and an admin can replace it at any time.
let cache = null // { key, at }
const newKey = () => crypto.randomBytes(32).toString('base64url') // 43 random characters

export async function getAdminKey() {
  if (cache && Date.now() - cache.at < 60_000) return cache.key
  const read = async () => (await Settings.findOne({ key: 'global' }).select('+adminLoginKey').lean())?.adminLoginKey
  let key = await read()
  if (!key) {
    // First use: create one (only if no other server instance just did)
    try {
      await Settings.updateOne({ key: 'global', $or: [{ adminLoginKey: { $exists: false } }, { adminLoginKey: null }, { adminLoginKey: '' }] },
        { $set: { adminLoginKey: newKey() } }, { upsert: true })
    } catch { /* another instance set it first */ }
    key = await read()
  }
  cache = { key, at: Date.now() }
  return key
}

export async function rotateAdminKey() {
  const key = newKey()
  await Settings.updateOne({ key: 'global' }, { $set: { adminLoginKey: key } }, { upsert: true })
  cache = { key, at: Date.now() }
  return key
}

export async function checkAdminKey(given) {
  if (typeof given !== 'string' || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(await getAdminKey())
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
