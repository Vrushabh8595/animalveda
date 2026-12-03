import { Order, User } from '../models/index.js'

// Store discounts. Exactly ONE offer per order, never two together:
//  • the everyday offer (10% off), applied automatically when nothing else is used
//  • a coupon code (NewAnimalVeda, 12% off): first order only
//  • a friend's referral code (15% off): first order only, not your own code
//  • a referral reward (15% off one order), earned when a friend you referred
//    gets their first order delivered
// A code or reward REPLACES the everyday 10%; it is never added on top.
// Coupon and referral codes go in the same "code" box; a reward is used with
// `useReward`. Codes are matched without caring about upper/lower case.
export const EVERYDAY_PERCENT = 10
export const FIRST_ORDER_PERCENT = 12
export const COUPONS = {
  NEWANIMALVEDA: { code: 'NewAnimalVeda', percent: FIRST_ORDER_PERCENT, firstOrderOnly: true, label: `${FIRST_ORDER_PERCENT}% off your first order` },
}
export const REFERRAL_PERCENT = 15
export const REWARD_PERCENT = 15

// The automatic offer used when the customer applies no code or reward
export const everydayOffer = () => ({ code: 'Everyday offer', percent: EVERYDAY_PERCENT, label: `${EVERYDAY_PERCENT}% off every order`, kind: 'everyday' })

const NOT_COUNTED = ['Cancelled', 'Payment Rejected'] // these don't use up a "first order"
export const cleanCode = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, '')
const discountOf = (subtotal, percent) => Math.round((Math.max(0, Number(subtotal) || 0) * percent) / 100)

// Is this a first order? Checks the account, the email and the delivery phone,
// so the same person can't reuse a first-order code as a guest.
export async function hasOrdered({ user, email, phone }) {
  const or = []
  if (user?._id) or.push({ user: user._id })
  const mail = (email || user?.email || '').toLowerCase()
  if (mail) or.push({ guestEmail: mail })
  if (phone) or.push({ 'shippingAddress.phone': phone })
  if (user?.phone) or.push({ 'shippingAddress.phone': user.phone })
  if (!or.length) return false
  return !!(await Order.exists({ $or: or, status: { $nin: NOT_COUNTED } }))
}

// → { coupon: { code, percent, discount, label, kind, referrer? } } or { error }
// kind: 'coupon' | 'referral' | 'reward'
export async function evaluateCoupon({ code, useReward, subtotal, user, email, phone }) {
  if (code && useReward) return { error: 'You can use only one discount per order: a code or your referral reward, not both.' }

  if (useReward) {
    if (!user?._id) return { error: 'Log in to use your referral reward.' }
    const me = await User.findById(user._id).select('referralCredits').lean()
    if (!(me?.referralCredits > 0)) return { error: 'You don’t have a referral reward to use right now.' }
    return { coupon: { code: 'Referral reward', percent: REWARD_PERCENT, discount: discountOf(subtotal, REWARD_PERCENT), label: `${REWARD_PERCENT}% referral reward`, kind: 'reward' } }
  }

  const key = cleanCode(code)
  const c = COUPONS[key]
  if (c) {
    if (c.firstOrderOnly && (await hasOrdered({ user, email, phone })))
      return { error: `${c.code} works only on a customer’s first order. This account, email or phone number already has an order with us, so the code can’t be used again.` }
    return { coupon: { code: c.code, percent: c.percent, discount: discountOf(subtotal, c.percent), label: c.label, kind: 'coupon' } }
  }

  // A friend's referral code
  const referrer = key ? await User.findOne({ referralCode: key }).select('_id email phone name blocked').lean() : null
  if (!referrer) return { error: 'This code isn’t valid.' }
  const mail = (email || user?.email || '').toLowerCase()
  const own = (user?._id && String(user._id) === String(referrer._id)) || (mail && mail === referrer.email) ||
    (referrer.phone && (phone === referrer.phone || user?.phone === referrer.phone))
  if (own) return { error: `You can’t use your own referral code. Share it with friends instead: when their first order is delivered, you get ${REWARD_PERCENT}% off a later order.` }
  if (await hasOrdered({ user, email, phone }))
    return { error: 'Referral codes work only on a customer’s first order. This account, email or phone number already has an order with us.' }
  const first = (referrer.name || '').split(' ')[0]
  return {
    coupon: {
      code: key, percent: REFERRAL_PERCENT, discount: discountOf(subtotal, REFERRAL_PERCENT),
      label: `${REFERRAL_PERCENT}% off with ${first ? `${first}’s` : 'a friend’s'} referral`, kind: 'referral', referrer: referrer._id,
    },
  }
}
