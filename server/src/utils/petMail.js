import crypto from 'node:crypto'
import { User, BlogPost } from '../models/index.js'
import { sendMail } from './mailer.js'

// "Pet care note": a short, friendly email twice a month (1st and 15th, IST).
// It opens with the pet's name from the customer's profile, or "Baby" when they
// haven't added one. Customers can switch it off from the email (one click) or
// from their profile. A GitHub Actions job calls POST /api/store/pet-mails each
// day around those dates; each customer gets at most one email per half-month,
// sent in small batches so the daily email quota is never used up.

const SITE = () => (process.env.SITE_URL || (process.env.CLIENT_ORIGIN || '').split(',')[0] || 'https://animalveda.com').trim().replace(/\/+$/, '')
const API = () => (process.env.API_PUBLIC_URL || 'https://pawstore-awtw.onrender.com').replace(/\/+$/, '')
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const BATCH = 40

// "2026-12-a" (1st–14th) or "2026-12-b" (15th–end), in Indian time
export function currentPeriod(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 3600_000)
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${ist.getUTCDate() <= 14 ? 'a' : 'b'}`
}

export const unsubToken = (id) => crypto.createHmac('sha256', process.env.JWT_SECRET || 'animalveda').update(`pet-mail:${id}`).digest('hex').slice(0, 32)
export const checkUnsubToken = (id, t) => {
  const want = Buffer.from(unsubToken(id)); const got = Buffer.from(String(t || ''))
  return want.length === got.length && crypto.timingSafeEqual(want, got)
}

// Two seasonal tips per month for India: [first half, second half]
const TIPS = [
  ['Cold mornings: keep a warm, dry bed off the floor and give short walks in the afternoon sun.', 'Winter skin gets dry. Brush often and avoid frequent baths; ask us about a gentle shampoo.'],
  ['Check the vaccination card: rabies and the yearly core vaccines are often due around this time.', 'Ticks start coming back as it warms up. Check ears, neck and between the toes after every walk.'],
  ['Spring is a good time to deworm. Ask your vet for the right dose for your pet’s weight.', 'Shedding season: a quick daily brush keeps the coat healthy and the house cleaner.'],
  ['Summer is here. Keep fresh water in two places and avoid walks on hot roads after 10 am.', 'Cattle and goats need shade and plenty of clean water in the afternoon heat.'],
  ['Heatstroke signs: heavy panting, drooling and weakness. Move to shade, cool with water, call a vet.', 'Never leave a pet in a parked vehicle, even for a few minutes.'],
  ['Monsoon is coming: dry paws and ears after walks to prevent fungal infections.', 'Store dry food in an airtight container; damp kibble can grow mould in the rains.'],
  ['Rainy days mean more ticks and fleas. Ask us about a tick and flea protection that suits your pet.', 'Watch for loose stools after drinking puddle water. Carry clean water on walks.'],
  ['Mid-monsoon check: look for redness between toes and itchy ears.', 'Livestock: keep sheds dry and drained to protect hooves and udders.'],
  ['Festival season is near: keep sweets, onion, garlic and chocolate away from pets.', 'Good time for a weight check. Adjust food so you can feel the ribs without seeing them.'],
  ['Firecrackers scare pets. Make a quiet, dark corner and keep doors and gates closed.', 'Diwali leftovers: no sweets, no bones, no fried snacks for pets.'],
  ['As it gets cooler, older pets feel joint pain more. Soft bedding and gentle walks help.', 'Lumpy skin and other diseases spread through insects: keep cattle areas clean and ask your vet about vaccines.'],
  ['Winter is here: a sweater helps short-haired and older dogs on cold mornings.', 'Year-end check: vaccination, deworming and tick control. Plan next year’s dates with your vet.'],
]

function petEmailHtml({ pet, tip, post, period, unsubUrl }) {
  const utm = `utm_source=email&utm_medium=pet-note&utm_campaign=${period}`
  const link = (path) => `${SITE()}${path}${path.includes('?') ? '&' : '?'}${utm}`
  return `<!doctype html><html><body style="margin:0;background:#faf6ef;font-family:Arial,Helvetica,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf6ef;padding:24px 12px"><tr><td align="center">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #f0e6d6">
    <tr><td style="background:#1a3450;padding:18px 24px"><img src="${SITE()}/email-logo.png" alt="AnimalVeda" height="30" style="display:block;height:30px;width:auto"></td></tr>
    <tr><td style="padding:26px 24px 8px">
      <h1 style="font-family:Georgia,serif;color:#1a3450;font-size:24px;margin:0 0 10px">Hi ${esc(pet)}! 🐾</h1>
      <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 18px">A little care note from all of us at AnimalVeda, just for you and your family.</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border-radius:12px"><tr><td style="padding:16px 18px">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#c2410c;text-transform:uppercase;letter-spacing:.5px">Care tip of the fortnight</p>
        <p style="margin:0;color:#1a3450;font-size:15px;line-height:1.55">${esc(tip)}</p>
      </td></tr></table>
      ${post ? `<p style="margin:22px 0 4px;font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.5px">New on our blog</p>
      <p style="margin:0 0 4px;font-size:16px;font-weight:700"><a href="${link(`/blog/${post.slug}`)}" style="color:#1a3450;text-decoration:none">${esc(post.title)}</a></p>
      ${post.excerpt ? `<p style="margin:0;color:#4b5563;font-size:14px;line-height:1.5">${esc(post.excerpt)}</p>` : ''}` : ''}
      <p style="margin:24px 0 6px"><a href="${link('/products')}" style="background:#f97316;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;display:inline-block">Shop for ${esc(pet)}</a></p>
      <p style="margin:12px 0 22px;font-size:14px;color:#4b5563">Can’t find a medicine? <a href="${link('/request-medicine')}" style="color:#c2410c;font-weight:700">Send us a photo</a> and we’ll source it.</p>
    </td></tr>
    <tr><td style="background:#fff7ed;padding:14px 24px;font-size:12px;line-height:1.6;color:#6b7280">
      With love, team AnimalVeda by Gulhane Medical · licensed medical store, Ner, Yavatmal, Maharashtra 445102 · Just reply to this email to talk to us.<br>
      We send this note twice a month. <a href="${unsubUrl}" style="color:#6b7280">Stop these emails</a> · <a href="${SITE()}/account/profile" style="color:#6b7280">Add your pet’s name</a>
    </td></tr>
  </table></td></tr></table></body></html>`
}

export function buildPetEmail(user, { post, period = currentPeriod() } = {}) {
  const pet = (user.petName || '').trim() || 'Baby'
  const [, mm, half] = period.split('-')
  const tip = TIPS[(Number(mm) - 1) % 12][half === 'a' ? 0 : 1]
  const unsubUrl = `${API()}/api/store/unsubscribe?u=${user._id}&t=${unsubToken(user._id)}`
  return {
    subject: `${pet}, a little care note from AnimalVeda 🐾`,
    html: petEmailHtml({ pet, tip, post, period, unsubUrl }),
  }
}

const latestPost = () => BlogPost.findOne({ status: 'published' }).sort({ publishedAt: -1 }).select('title slug excerpt').lean()

let running = false
export async function sendDuePetMails() {
  // Only in the first days of each half-month (1st–6th and 15th–20th, IST), so a
  // stray call on another day can't send early
  const day = new Date(Date.now() + 5.5 * 3600_000).getUTCDate()
  if (!((day >= 1 && day <= 6) || (day >= 15 && day <= 20))) return { sent: 0, skipped: 'not a sending day' }
  // First send: 15 Dec 2026 (gives time to check the preview at /api/admin/pet-mail-preview)
  if (Date.now() < Date.parse('2026-12-15T00:00:00+05:30')) return { sent: 0, skipped: 'starts on 15 Dec 2026' }
  if (running) return { sent: 0, skipped: 'busy' }
  running = true
  const period = currentPeriod()
  let sent = 0, failed = 0
  try {
    const due = { role: 'user', blocked: { $ne: true }, petMails: { $ne: false }, petMailPeriod: { $ne: period } }
    const [users, post] = await Promise.all([User.find(due).select('email petName').sort({ createdAt: 1 }).limit(BATCH).lean(), latestPost()])
    for (const u of users) {
      // Claim first so two calls can never email the same person twice
      const claimed = await User.updateOne({ _id: u._id, petMailPeriod: { $ne: period } }, { $set: { petMailPeriod: period, petMailAt: new Date() } })
      if (!claimed.modifiedCount) continue
      const r = await sendMail({ to: u.email, ...buildPetEmail(u, { post, period }) })
      if (r?.ok) {
        sent++
        // Keep at least 50 of the day's emails free for order updates (Gmail allows ~100/day)
        if (typeof r.remaining === 'number' && r.remaining < 50) break
      }
      else {
        failed++
        // Not sent (quota or mail error): release the claim so the next run retries
        await User.updateOne({ _id: u._id }, { $unset: { petMailPeriod: 1 } })
        if (r?.error && /limit|quota/i.test(r.error)) break
      }
    }
    const left = await User.countDocuments(due)
    return { period, sent, failed, left }
  } finally { running = false }
}

export { latestPost }
