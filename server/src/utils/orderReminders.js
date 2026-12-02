import { Order, Notification } from '../models/index.js'
import { sendMail } from './mailer.js'
import { emailLayout } from './notify.js'

// Orders still waiting for the admin to confirm them ("Pending Verification")
// get a reminder email + admin notification 7 hours after they were placed,
// then again every 7 hours, until the admin confirms (or rejects/cancels) them.
export const REMIND_EVERY_MS = 7 * 60 * 60 * 1000
const ADMIN_EMAIL = () => process.env.ADMIN_NOTIFY_EMAIL || 'gulhanev33@gmail.com'
const SITE = () => (process.env.SITE_URL || (process.env.CLIENT_ORIGIN || '').split(',')[0] || 'https://animalveda.com').trim().replace(/\/+$/, '')
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const hoursSince = (d) => Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 3_600_000))

let running = false
// Safe to call as often as you like: each order is reminded at most once per
// 7 hours (the "claim" update below makes sure of that, even with two servers).
export async function sendDueOrderReminders() {
  if (running) return { sent: 0, skipped: 'busy' }
  running = true
  let sent = 0
  try {
    const due = new Date(Date.now() - REMIND_EVERY_MS)
    const orders = await Order.find({
      status: 'Pending Verification',
      createdAt: { $lte: due },
      $or: [{ adminRemindedAt: { $exists: false } }, { adminRemindedAt: null }, { adminRemindedAt: { $lte: due } }],
    }).sort({ createdAt: 1 }).limit(25)
    for (const order of orders) {
      const claimed = await Order.updateOne(
        { _id: order._id, status: 'Pending Verification', $or: [{ adminRemindedAt: { $exists: false } }, { adminRemindedAt: null }, { adminRemindedAt: { $lte: due } }] },
        { $set: { adminRemindedAt: new Date() }, $inc: { adminReminders: 1 } }
      )
      if (!claimed.modifiedCount) continue
      const hrs = hoursSince(order.createdAt)
      const who = order.customerName || order.shippingAddress?.name || 'a customer'
      const title = `Reminder: order ${order.orderNo} is still not confirmed (${hrs}h)`
      const body = `${who} · ${inr(order.total)} · placed ${hrs} hours ago. Please verify the payment and confirm the order.`
      try {
        await Notification.create({
          audience: 'admin', type: 'status', orderNo: order.orderNo, amount: order.total, image: order.items?.[0]?.image, status: order.status, title, body,
        })
        await sendMail({
          to: ADMIN_EMAIL(),
          subject: title,
          html: emailLayout({ badge: 'Waiting for you', heading: `Order ${order.orderNo} still needs confirming`, intro: `${body} You’ll get this reminder every 7 hours until the order is confirmed.`, order, cta: 'Confirm in admin', ctaUrl: `${SITE()}/admin/orders?open=${encodeURIComponent(order.orderNo)}` }),
        })
        sent++
      } catch (e) {
        console.error('[reminders]', order.orderNo, e.message)
      }
    }
  } finally {
    running = false
  }
  return { sent }
}

// Checks every 15 minutes while the server is awake. The free Render server
// sleeps when idle, so a GitHub Actions job also calls
// POST /api/store/order-reminders every hour (see .github/workflows).
export function startOrderReminders() {
  const tick = () => sendDueOrderReminders().catch((e) => console.error('[reminders]', e.message))
  setTimeout(tick, 60_000)
  setInterval(tick, 15 * 60 * 1000).unref?.()
}
