import crypto from 'node:crypto'
import { Settings } from '../models/index.js'

// Secret part of the author sign-in link (/author/access/<key>). Authors can
// only sign in when their login carries this key, so knowing an author's email
// and password is not enough, and the page can't be found by guessing a URL.
// The admin sees the link in Blog → Authors and can replace it at any time.
let cache = null // { key, at }
const newKey = () => crypto.randomBytes(18).toString('base64url') // 24 random characters

export async function getAuthorKey() {
  if (cache && Date.now() - cache.at < 60_000) return cache.key
  const read = async () => (await Settings.findOne({ key: 'global' }).select('+authorLoginKey').lean())?.authorLoginKey
  let key = await read()
  if (!key) {
    // First use: create one (only if no other server instance just did)
    try {
      await Settings.updateOne({ key: 'global', $or: [{ authorLoginKey: { $exists: false } }, { authorLoginKey: null }, { authorLoginKey: '' }] },
        { $set: { authorLoginKey: newKey() } }, { upsert: true })
    } catch { /* another instance set it first */ }
    key = await read()
  }
  cache = { key, at: Date.now() }
  return key
}

export async function rotateAuthorKey() {
  const key = newKey()
  await Settings.updateOne({ key: 'global' }, { $set: { authorLoginKey: key } }, { upsert: true })
  cache = { key, at: Date.now() }
  return key
}

export async function checkAuthorKey(given) {
  if (typeof given !== 'string' || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(await getAuthorKey())
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
