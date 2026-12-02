import crypto from 'node:crypto'
import { User, Order, Notification } from '../models/index.js'
import { COUPONS, REWARD_PERCENT } from './coupons.js'
import { sendMail } from './mailer.js'

const SITE = () => (process.env.SITE_URL || (process.env.CLIENT_ORIGIN || '').split(',')[0] || 'https://animalveda.com').trim().replace(/\/+$/, '')
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O or 1/I mix-ups
const randomPart = (n) => Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join('')

// Each customer's own referral code, made the first time they look at it,
// e.g. PRIYA7K3Q: first letters of their name + random characters.
export async function ensureReferralCode(userId) {
  const user = await User.findById(userId).select('name referralCode')
  if (!user) return null
  if (user.referralCode) return user.referralCode
  const prefix = ((user.name || '').normalize('NFKD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5)) || 'AV'
  for (let i = 0; i < 8; i++) {
    const code = prefix + randomPart(4 + (i > 3 ? 2 : 0))
    if (COUPONS[code]) continue
    // Only set it if no other request set one first; unique index stops clashes
    try {
      const r = await User.updateOne({ _id: userId, $or: [{ referralCode: { $exists: false } }, { referralCode: null }] }, { $set: { referralCode: code } })
      if (r.modifiedCount) return code
      return (await User.findById(userId).select('referralCode').lean())?.referralCode || null
    } catch (e) {
      if (e?.code !== 11000) throw e // 11000 = code already taken: try another
    }
  }
  return null
}

// Called after any order status change. Never throws.
//  • Delivered + order used a friend's referral code → the friend (referrer)
//    gets one 10% reward, once per referred order.
//  • Cancelled / Payment Rejected + order used a reward → the reward goes back.
export async function onOrderStatus(order) {
  try {
    if (order.status === 'Delivered' && order.referral?.referrer && !order.referral.rewarded) {
      const claimed = await Order.updateOne({ _id: order._id, 'referral.rewarded': { $ne: true } }, { $set: { 'referral.rewarded': true } })
      if (!claimed.modifiedCount) return
      const referrer = await User.findByIdAndUpdate(order.referral.referrer, { $inc: { referralCredits: 1 } }, { new: true }).select('name email referralCredits').lean()
      if (!referrer) return
      const friend = (order.customerName || order.shippingAddress?.name || 'Your friend').split(' ')[0]
      const title = `You earned ${REWARD_PERCENT}% off your next order 🎉`
      const body = `${friend} used your referral code and their order was delivered. Your ${REWARD_PERCENT}% referral reward is ready to use at checkout.`
      await Notification.create({ audience: 'user', user: referrer._id, type: 'account', link: '/account/referrals', title, body })
      if (referrer.email) {
        await sendMail({
          to: referrer.email,
          subject: title,
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#1a3450">
            <h2 style="margin:0 0 12px">${title}</h2>
            <p style="line-height:1.6">Hi ${esc((referrer.name || '').split(' ')[0] || 'there')}, ${esc(body)}</p>
            <p style="line-height:1.6">You have <b>${referrer.referralCredits}</b> reward${referrer.referralCredits === 1 ? '' : 's'} waiting. At checkout, tap <b>Use my referral reward</b>. It can’t be combined with a coupon code.</p>
            <p style="margin:22px 0"><a href="${SITE()}/products" style="background:#f97316;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;display:inline-block">Shop now</a></p>
          </div>`,
        }).catch((e) => console.error('[referral] mail:', e.message))
      }
      return
    }
    if (['Cancelled', 'Payment Rejected'].includes(order.status) && order.discountKind === 'reward' && order.user && !order.rewardReturned) {
      const claimed = await Order.updateOne({ _id: order._id, rewardReturned: { $ne: true } }, { $set: { rewardReturned: true } })
      if (claimed.modifiedCount) await User.updateOne({ _id: order.user._id || order.user }, { $inc: { referralCredits: 1 } })
    }
  } catch (e) {
    console.error('[referral] status hook:', e.message)
  }
}
