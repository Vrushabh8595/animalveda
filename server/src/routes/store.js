import { Router } from 'express'
import { z } from 'zod'
import { Product, Order, Settings, PageView, Presence, User } from '../models/index.js'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { asyncHandler, validate } from '../middleware/error.js'
import { notifyNewOrder } from '../utils/notify.js'
import { orderLimiter, trackLimiter, honeypot } from '../middleware/security.js'
import { recordOrderCost } from '../utils/costs.js'
import { normalizeIp } from '../utils/ipBlock.js'
import { evaluateCoupon, everydayOffer } from '../utils/coupons.js'
import { sendDueOrderReminders } from '../utils/orderReminders.js'
import { sendDuePetMails, checkUnsubToken } from '../utils/petMail.js'
import { textField, mobileField, pincodeField, NAME_RX, LINE_RX, PLACE_RX } from '../utils/profile.js'
import { getRules, lineWeights, quote } from '../utils/shipping.js'

export const BLOCKED_MSG = 'Your account has been blocked, so you can’t place orders right now. Please contact our support team to get unblocked and keep shopping with AnimalVeda.'

// Public storefront endpoints: checkout (guest or logged in) + visitor tracking.
const router = Router()
router.use(optionalAuth)

const MAX_PER_PRODUCT = 7
const genOrderNo = () => 'AV' + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10)

/* -------------------------------- Checkout -------------------------------- */
const orderSchema = z.object({
  items: z.array(z.object({ slug: z.string().max(160), sku: z.string().max(60), qty: z.number().int().min(1).max(1000) })).min(1).max(40),
  address: z.object({
    name: textField('Name', NAME_RX, 2, 80, 'Use letters only for the name'),
    phone: mobileField,
    line1: textField('Address', LINE_RX, 5, 250, 'Use letters, numbers and , . / # - only'),
    city: textField('City', PLACE_RX, 2, 80, 'Use letters only for the city'),
    state: textField('State', PLACE_RX, 2, 80, 'Use letters only for the state'),
    pincode: pincodeField,
  }).strict(),
  paymentMethod: z.enum(['UPI_MANUAL', 'COD']),
  utr: z.string().regex(/^\d{12}$/).optional(),
  email: z.string().trim().toLowerCase().email().max(120).optional(),
  coupon: z.string().trim().max(30).optional(),
  useReward: z.boolean().optional(), // use one referral reward (can't be combined with a code)
  everyday: z.boolean().optional(), // the customer picked the everyday 10%; false = no offer picked
})

router.post(
  '/orders',
  orderLimiter,
  honeypot(),
  validate(orderSchema),
  asyncHandler(async (req, res) => {
    const { items, address, paymentMethod, utr, email, coupon: couponCode, useReward, everyday } = req.body
    if (!req.user && !email) return res.status(400).json({ message: 'Enter your email so we can send your order updates.' })
    // Blocked customers can't order — also when they check out as a guest with the same email/phone
    const blockedUser = req.user?.blocked ? req.user : await User.findOne({ blocked: true, $or: [...(email ? [{ email }] : []), { phone: address.phone }] }).select('_id').lean()
    if (blockedUser) return res.status(403).json({ code: 'BLOCKED', message: BLOCKED_MSG })
    // Delivery is charged by weight and distance; check the order against the
    // delivery rules BEFORE touching stock (heavy packs: minimum quantity).
    const rules = await getRules()
    const found = []
    for (const it of items) {
      const product = await Product.findOne({ slug: it.slug, isActive: { $ne: false } }).select('_id name slug variants').lean()
      const variant = product?.variants.find((v) => v.sku === it.sku)
      if (!product || !variant) return res.status(400).json({ message: 'A product in your cart is no longer available. Please refresh your cart.' })
      found.push({ product: product._id, slug: product.slug, sku: it.sku, size: variant.size, qty: it.qty, name: product.name })
    }
    const weighed = await lineWeights(found)
    const perProduct = {}
    for (const l of weighed) {
      const p = perProduct[l.slug] || (perProduct[l.slug] = { n: 0, max: MAX_PER_PRODUCT, name: l.name })
      p.n += l.qty
      if (l.grams >= rules.heavyPackKg * 1000) p.max = rules.heavyMaxQty
    }
    const over = Object.values(perProduct).find((p) => p.n > p.max)
    if (over) return res.status(400).json({ message: `You can order at most ${over.max} of ${over.name} per order. For bigger quantities, call 7620377278.` })
    const preQuote = quote({ lines: weighed, subtotal: 0, pincode: address.pincode, rules })
    if (preQuote.noDelivery)
      return res.status(400).json({ code: 'NO_DELIVERY', message: 'We can’t send orders to this PIN code online yet, because couriers only reach it by air. Call or WhatsApp 7620377278 and we’ll quote the delivery for you.' })
    if (preQuote.tooFewHeavy.length)
      return res.status(400).json({ code: 'MIN_QTY', message: `${preQuote.tooFewHeavy.join(', ')}: heavy packs are sold in a minimum of ${rules.heavyMinQty} per order. For fewer, call 7620377278.` })
    // UPI orders pay everything now; COD orders above the weight limit pay the delivery charge now
    const needsUtr = paymentMethod === 'UPI_MANUAL' || (paymentMethod === 'COD' && preQuote.codAdvance)
    if (needsUtr) {
      if (!utr) return res.status(400).json({ code: 'UTR', message: paymentMethod === 'COD' ? 'Pay the delivery charge by UPI and enter the 12-digit UPI reference (UTR).' : 'Enter the 12-digit UPI reference (UTR).' })
      if (await Order.exists({ 'payment.utr': utr })) return res.status(409).json({ message: 'This UPI reference has already been used.' })
    }

    // Check the coupon before touching stock, so a bad code can't hold items
    // Only one discount per order: a coupon, a friend's referral code, or a referral reward
    let couponInfo = null
    if (couponCode || useReward) {
      const r = await evaluateCoupon({ code: couponCode, useReward, subtotal: 0, user: req.user, email, phone: address.phone })
      if (r.error) return res.status(400).json({ code: 'COUPON', message: r.error })
      couponInfo = r.coupon
    }
    // Take the reward now (atomically, so it can't be used twice at once); give it back if the order fails
    let rewardTaken = false
    if (couponInfo?.kind === 'reward') {
      const took = await User.updateOne({ _id: req.user._id, referralCredits: { $gt: 0 } }, { $inc: { referralCredits: -1 } })
      if (!took.modifiedCount) return res.status(400).json({ code: 'COUPON', message: 'You don’t have a referral reward to use right now.' })
      rewardTaken = true
    }
    const giveBack = () => (rewardTaken ? User.updateOne({ _id: req.user._id }, { $inc: { referralCredits: 1 } }) : null)
    const settings = (await Settings.findOne({ key: 'global' })) || {}
    // Prices always come from the database, never from the client.
    const lines = []
    let subtotal = 0
    for (const it of items) {
      const product = await Product.findOne({ slug: it.slug, isActive: { $ne: false } })
      const variant = product?.variants.find((v) => v.sku === it.sku)
      if (!product || !variant) { await giveBack(); return res.status(400).json({ message: 'A product in your cart is no longer available. Please refresh your cart.' }) }
      const dec = await Product.updateOne(
        { _id: product._id, variants: { $elemMatch: { sku: it.sku, stock: { $gte: it.qty } } } },
        { $inc: { 'variants.$.stock': -it.qty } }
      )
      if (dec.modifiedCount === 0) { await giveBack(); return res.status(409).json({ message: `Sorry, ${product.name} (${variant.size}) just went out of stock.` }) }
      subtotal += variant.price * it.qty
      lines.push({ product: product._id, name: product.name, slug: product.slug, image: product.images?.[0], variantSku: variant.sku, size: variant.size, price: variant.price, qty: it.qty })
    }
    const ship = quote({ lines: weighed, subtotal, pincode: address.pincode, rules })
    const shippingFee = ship.shippingFee
    const advance = paymentMethod === 'COD' && ship.codAdvance ? shippingFee : 0
    const codFee = paymentMethod === 'COD' ? (settings.codFee ?? 49) : 0
    // No code or reward: the everyday 10% if the customer picked it (older pages that
    // don't send `everyday` still get it). Still only one offer per order.
    if (!couponInfo && everyday !== false) couponInfo = everydayOffer()
    const discount = couponInfo ? Math.round((subtotal * couponInfo.percent) / 100) : 0
    const order = await Order.create({
      orderNo: genOrderNo(),
      ip: normalizeIp(req.ip),
      user: req.user?._id,
      guestEmail: req.user ? undefined : email,
      customerName: address.name,
      items: lines,
      shippingAddress: address,
      subtotal, shippingFee, codFee, total: subtotal - discount + shippingFee + codFee,
      ...(couponInfo ? { coupon: couponInfo.code, discount, discountKind: couponInfo.kind } : {}),
      ...(couponInfo?.kind === 'referral' ? { referral: { code: couponInfo.code, referrer: couponInfo.referrer } } : {}),
      shipping: { weightKg: ship.weightKg, chargedKg: ship.chargedKg, zone: ship.zone, byWeight: ship.byWeight, pickupPincode: '445102' },
      payment: {
        method: paymentMethod,
        // A COD order with a delivery advance waits for the advance to be verified
        status: paymentMethod === 'UPI_MANUAL' || advance ? 'pending_verification' : 'cod_pending',
        ...(needsUtr ? { utr } : {}),
        ...(advance ? { advance } : {}),
      },
      status: 'Pending Verification',
      statusHistory: [{ status: 'Pending Verification' }],
    })
    notifyNewOrder(order) // in-app alert + emails, in the background
    recordOrderCost(order) // admin-only cost snapshot for profit & loss
    res.status(201).json({ order })
  })
)

// Public delivery rules the shop needs before checkout (heavy packs, limits)
router.get('/delivery-rules', asyncHandler(async (req, res) => {
  const r = await getRules()
  res.set('Cache-Control', 'public, max-age=300')
  res.json({ lightMaxKg: r.lightMaxKg, heavyPackKg: r.heavyPackKg, heavyMinQty: r.heavyMinQty, heavyMaxQty: r.heavyMaxQty, codAdvanceAboveKg: r.codAdvanceAboveKg, freeShipAbove: r.freeShipAbove, flatFee: r.shippingFee })
}))

// Delivery estimate for any PIN code and weight (public "Delivery across India" page)
router.get('/delivery-estimate', trackLimiter, asyncHandler(async (req, res) => {
  const pincode = String(req.query.pincode || '')
  const kg = Number(req.query.kg)
  if (!/^[1-9]\d{5}$/.test(pincode)) return res.status(400).json({ message: 'Enter a valid 6-digit PIN code.' })
  if (!(kg >= 0.1 && kg <= 2000)) return res.status(400).json({ message: 'Enter a weight between 0.1 and 2000 kg.' })
  const rules = await getRules()
  const q = quote({ lines: [{ grams: kg * 1000, qty: 1, name: 'Parcel', size: '' }], subtotal: 0, pincode, rules })
  res.set('Cache-Control', 'public, max-age=300')
  res.json({ zone: q.zone, zoneName: q.zoneName, noDelivery: q.noDelivery, byWeight: q.byWeight, chargedKg: q.chargedKg, fee: q.byWeight ? q.shippingFee : rules.shippingFee, flatFee: rules.shippingFee, freeShipAbove: rules.freeShipAbove, lightMaxKg: rules.lightMaxKg, codAdvance: q.codAdvance })
}))

// Delivery charge preview for the cart / checkout (the order itself re-checks it).
// Prices and weights come from the database, never from the client.
router.post(
  '/delivery-quote',
  trackLimiter, // checked often while typing a PIN code; must not use up the order limit
  validate(z.object({
    items: z.array(z.object({ slug: z.string().max(160), sku: z.string().max(60), qty: z.number().int().min(1).max(1000) })).min(1).max(40),
    pincode: z.string().regex(/^[1-9]\d{5}$/).optional(),
  })),
  asyncHandler(async (req, res) => {
    const rules = await getRules()
    const found = []
    let subtotal = 0
    for (const it of req.body.items) {
      const product = await Product.findOne({ slug: it.slug, isActive: { $ne: false } }).select('_id name slug variants').lean()
      const variant = product?.variants.find((v) => v.sku === it.sku)
      if (!product || !variant) continue
      subtotal += variant.price * it.qty
      found.push({ product: product._id, slug: product.slug, sku: it.sku, size: variant.size, qty: it.qty, name: product.name })
    }
    const lines = await lineWeights(found)
    const q = quote({ lines, subtotal, pincode: req.body.pincode, rules })
    res.json({
      ...q,
      pincodeKnown: !!req.body.pincode,
      lightMaxKg: rules.lightMaxKg, heavyPackKg: rules.heavyPackKg, heavyMinQty: rules.heavyMinQty, heavyMaxQty: rules.heavyMaxQty,
      freeShipAbove: rules.freeShipAbove, flatFee: rules.shippingFee,
    })
  })
)

// Preview a coupon at checkout (the order itself re-checks it)
router.post(
  '/coupon',
  orderLimiter,
  validate(z.object({ code: z.string().trim().min(1).max(30).optional(), useReward: z.boolean().optional(), subtotal: z.number().min(0).max(10_000_000), email: z.string().trim().toLowerCase().email().max(120).optional(), phone: z.string().regex(/^\d{10}$/).optional() })),
  asyncHandler(async (req, res) => {
    if (!req.body.code && !req.body.useReward) return res.status(400).json({ message: 'Enter a code.' })
    const r = await evaluateCoupon({ ...req.body, user: req.user })
    if (r.error) return res.status(400).json({ message: r.error })
    const { referrer, ...coupon } = r.coupon // never send the referrer's id to the browser
    res.json({ coupon })
  })
)

// Reminds the admin about orders not confirmed for 7+ hours. Called hourly by
// a GitHub Actions job (the free server sleeps when idle). Safe to call any
// time: each order gets at most one reminder per 7 hours, sent only to the admin.
router.post('/order-reminders', trackLimiter, asyncHandler(async (req, res) => {
  res.json(await sendDueOrderReminders())
}))

// Twice-monthly pet care note, called daily around the 1st and 15th by a GitHub
// Actions job. Each customer gets at most one per half-month (see utils/petMail.js).
router.post('/pet-mails', trackLimiter, asyncHandler(async (req, res) => {
  res.json(await sendDuePetMails())
}))

// One-click "stop these emails" link from the pet care note
router.get('/unsubscribe', trackLimiter, asyncHandler(async (req, res) => {
  const id = String(req.query.u || '')
  const ok = /^[a-f0-9]{24}$/.test(id) && checkUnsubToken(id, req.query.t)
  if (ok) await User.updateOne({ _id: id }, { $set: { petMails: false } })
  const site = (process.env.SITE_URL || 'https://animalveda.com').replace(/\/+$/, '')
  res.set('Content-Type', 'text/html; charset=utf-8').status(ok ? 200 : 400).send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>AnimalVeda</title>
<body style="font-family:Arial,sans-serif;background:#faf6ef;margin:0;padding:40px 16px;text-align:center;color:#1a3450">
<div style="max-width:440px;margin:auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #f0e6d6">
<h1 style="font-family:Georgia,serif;font-size:22px">${ok ? 'You won’t get pet care notes any more' : 'This link is not valid'}</h1>
<p style="color:#4b5563;line-height:1.5">${ok ? 'Order updates still reach you as usual. You can turn the notes back on any time in your profile.' : 'Please manage your emails from your profile.'}</p>
<p><a href="${site}/account/profile" style="color:#c2410c;font-weight:bold">Open my profile</a> · <a href="${site}" style="color:#c2410c;font-weight:bold">Visit AnimalVeda</a></p></div></body>`)
}))

/* --------------------------------- Tracking -------------------------------- */
const trackSchema = z.object({
  sid: z.string().regex(/^[a-z0-9-]{8,64}$/i),
  type: z.enum(['view', 'ping']),
  path: z.string().max(200).optional().default('/'),
  ref: z.string().max(300).optional().default(''),
})
const deviceOf = (ua = '') => (/ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop')
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview/i

router.post(
  '/track',
  trackLimiter,
  validate(trackSchema),
  asyncHandler(async (req, res) => {
    const ua = req.get('user-agent') || ''
    if (BOT.test(ua)) return res.status(204).end()
    const { sid, type, ref } = req.body
    const path = req.body.path.split('?')[0].slice(0, 200)
    if (path.startsWith('/admin')) return res.status(204).end() // don't count admin browsing
    const device = deviceOf(ua)
    let refHost = ''
    try { refHost = ref ? new URL(ref).hostname.replace(/^www\./, '') : '' } catch { /* ignore */ }
    const set = { lastSeen: new Date(), path, device, ip: normalizeIp(req.ip), ...(req.user ? { user: req.user._id } : {}) }
    await Presence.updateOne({ sid }, { $set: set, $setOnInsert: { firstSeen: new Date() }, ...(type === 'view' ? { $inc: { views: 1 } } : {}) }, { upsert: true })
    if (type === 'view') await PageView.create({ sid, path, device, ref: refHost, user: req.user?._id })
    res.status(204).end()
  })
)

export default router
