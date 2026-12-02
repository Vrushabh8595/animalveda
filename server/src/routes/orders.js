import { Router } from 'express'
import { z } from 'zod'
import { Product, Order } from '../models/index.js'
import { authenticate } from '../middleware/auth.js'
import { asyncHandler, validate } from '../middleware/error.js'
import { withImages } from '../utils/orderImages.js'
import { claimLimiter } from '../middleware/security.js'
import { notifyStatus, notifyAdminOrderEvent } from '../utils/notify.js'
import { onOrderStatus } from '../utils/referrals.js'

const router = Router()
router.use(authenticate)

// Orders are placed through /api/store/orders (rate-limited, blocked-account and
// coupon checks). This router only serves the signed-in customer's own orders.

router.get('/my', asyncHandler(async (req, res) => res.json(await withImages(await Order.find({ user: req.user._id }).select('-returnRequest.photos').sort('-createdAt').lean()))))
// Link guest orders to the signed-in account. The customer proves ownership
// with the order number + the delivery phone number from their own receipt.
router.post(
  '/claim',
  claimLimiter,
  validate(z.object({ orders: z.array(z.object({ orderNo: z.string().max(40), phone: z.string().regex(/^\d{10}$/) })).min(1).max(30) })),
  asyncHandler(async (req, res) => {
    let linked = 0
    for (const { orderNo, phone } of req.body.orders) {
      const r = await Order.updateOne(
        { orderNo, user: { $exists: false }, 'shippingAddress.phone': phone },
        { $set: { user: req.user._id } }
      )
      const r2 = r.modifiedCount ? r : await Order.updateOne({ orderNo, user: null, 'shippingAddress.phone': phone }, { $set: { user: req.user._id } })
      linked += r2.modifiedCount
    }
    res.json({ linked })
  })
)

// A customer's own order by its order number (used by the account pages)
router.get(
  '/no/:orderNo',
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ orderNo: req.params.orderNo, user: req.user._id }).lean()
    if (!order) return res.status(404).json({ message: 'Order not found' })
    res.json((await withImages([order]))[0])
  })
)

// Customers can cancel any time before delivery, and ask for a return within
// 7 days of delivery (see the Refund & Return Policy).
const CANCELLABLE = ['Pending Verification', 'Confirmed', 'Packed', 'Shipped', 'Out for Delivery']
const RETURN_DAYS = 7
const RETURN_REASONS = ['Damaged item', 'Wrong item', 'Expired item', 'No longer needed', 'Other']
const returnPhoto = z.string().regex(/^data:image\/(jpeg|png|webp);base64,/, 'Invalid image').max(700_000, 'Photo is too large')
const deliveredAt = (o) => [...(o.statusHistory || [])].reverse().find((h) => h.status === 'Delivered')?.at || o.updatedAt

router.post(
  '/no/:orderNo/cancel',
  validate(z.object({ reason: z.string().trim().min(2).max(300) })),
  asyncHandler(async (req, res) => {
    const note = `Cancelled by customer: ${req.body.reason}`
    // Conditional update, so a cancel can't slip through after delivery
    const order = await Order.findOneAndUpdate(
      { orderNo: req.params.orderNo, user: req.user._id, status: { $in: CANCELLABLE } },
      { $set: { status: 'Cancelled' }, $push: { statusHistory: { status: 'Cancelled', note } } },
      { new: true }
    )
    if (!order) {
      const mine = await Order.findOne({ orderNo: req.params.orderNo, user: req.user._id }).select('status').lean()
      if (!mine) return res.status(404).json({ message: 'Order not found' })
      if (mine.status === 'Cancelled') return res.status(409).json({ message: 'This order is already cancelled.' })
      return res.status(409).json({ message: mine.status === 'Delivered' ? 'This order is already delivered. You can request a return instead.' : 'This order can no longer be cancelled.' })
    }
    // Put the stock back
    await Promise.all(order.items.map((it) =>
      Product.updateOne({ _id: it.product, 'variants.sku': it.variantSku }, { $inc: { 'variants.$.stock': it.qty } })))
    const paid = order.payment.status === 'paid'
    const wasShipped = order.statusHistory.some((h) => h.status === 'Shipped' || h.status === 'Out for Delivery')
    notifyStatus(order, note)
    onOrderStatus(order) // gives back a used referral reward
    notifyAdminOrderEvent(order, {
      badge: 'Order cancelled',
      title: `Order ${order.orderNo} cancelled by customer`,
      body: `${order.shippingAddress?.name || 'The customer'} cancelled this order. Reason: ${req.body.reason}.${wasShipped ? ' It was already shipped: stop the delivery with the courier.' : ''}${paid ? ' The UPI payment was verified, so a refund is due.' : ''}`,
    })
    res.json((await withImages([order.toObject()]))[0])
  })
)

router.post(
  '/no/:orderNo/return',
  validate(z.object({
    reason: z.enum(RETURN_REASONS),
    details: z.string().trim().max(500).optional(),
    photos: z.array(returnPhoto).min(1, 'Please add at least one photo of the product').max(3, 'You can add up to 3 photos'),
  })),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ orderNo: req.params.orderNo, user: req.user._id })
    if (!order) return res.status(404).json({ message: 'Order not found' })
    if (order.status !== 'Delivered') return res.status(409).json({ message: 'You can request a return only after the order is delivered.' })
    if (order.returnRequest?.status) return res.status(409).json({ message: 'A return has already been requested for this order. Please contact us if you need help.' })
    if (Date.now() - new Date(deliveredAt(order)) > RETURN_DAYS * 24 * 60 * 60 * 1000)
      return res.status(409).json({ message: `Returns can be requested within ${RETURN_DAYS} days of delivery. Please contact us if you need help.` })
    const { reason, details, photos } = req.body
    order.returnRequest = { status: 'Requested', reason, details: details || undefined, photos, requestedAt: new Date() }
    order.statusHistory.push({ status: 'Return requested', note: details ? `${reason}: ${details}` : reason })
    await order.save()
    notifyAdminOrderEvent(order, {
      badge: 'Return requested',
      title: `Return requested for ${order.orderNo}`,
      body: `${order.shippingAddress?.name || 'The customer'} wants to return this order. Reason: ${reason}${details ? ` (${details})` : ''}. ${photos.length} photo${photos.length === 1 ? '' : 's'} attached, see the order in admin.`,
    })
    res.json((await withImages([order.toObject()]))[0])
  })
)

export default router
