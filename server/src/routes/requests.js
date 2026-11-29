import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import mongoose from 'mongoose'
import { ProductRequest, Notification } from '../models/index.js'
import { authenticate } from '../middleware/auth.js'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { normalizeIp } from '../utils/ipBlock.js'
import { asyncHandler, validate } from '../middleware/error.js'
import { honeypot } from '../middleware/security.js'
import { textField, mobileField, pincodeField, NAME_RX, LINE_RX, PLACE_RX } from '../utils/profile.js'

const router = Router()

// Public endpoint — throttle to stop spam.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false })

const photo = z.string().regex(/^data:image\/(jpeg|png|webp);base64,/, 'Invalid image').max(700_000, 'Image too large')
// Free text: trimmed, length-capped, invisible control characters removed
const str = (max) => z.string().trim().max(max).transform((v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')).optional().default('')

const schema = z
  .object({
    need: str(40),
    animal: str(40),
    animalOther: str(60),
    product: str(160),
    brand: str(120),
    strength: str(120),
    quantity: str(60),
    details: str(2000),
    urgency: z.enum(['Normal', 'Urgent']).default('Normal'),
    photos: z.array(photo).max(3).default([]),
    name: textField('Name', NAME_RX, 2, 80, 'Use letters only for your name'),
    phone: mobileField,
    // Address is optional; city, state and pincode are required
    address: z.string().trim().max(300).optional().default('')
      .pipe(z.union([z.literal(''), textField('Address', LINE_RX, 5, 300, 'Use letters, numbers and , . / # - only')])),
    city: textField('City', PLACE_RX, 2, 80, 'Use letters only for the city'),
    state: textField('State', PLACE_RX, 2, 60, 'Use letters only for the state'),
    pincode: pincodeField,
    // "Use current location": GPS pin, shown to admins only (as a map link for delivery)
    locationSource: z.enum(['', 'saved', 'current', 'typed']).optional().default(''),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
    accuracy: z.number().int().min(0).max(100000).optional(),
    contactVia: z.enum(['WhatsApp', 'Call']).default('WhatsApp'),
  })
  .refine((d) => d.product || d.photos.length, { message: 'Add a product name or a photo', path: ['product'] })

const makeRef = () => 'AV' + Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 36).toString(36).toUpperCase()

router.post(
  '/',
  limiter,
  honeypot(() => ({ request: { ref: makeRef(), status: 'New' } })),
  optionalAuth,
  validate(schema),
  asyncHandler(async (req, res) => {
    const doc = await ProductRequest.create({ ...req.body, ref: makeRef(), user: req.user?._id, ip: normalizeIp(req.ip) })
    res.status(201).json({ request: { ref: doc.ref, status: doc.status } })
  })
)

/* --------------------------- Customer: own requests --------------------------- */
const OPEN = ['New', 'Contacted', 'Sourcing', 'Quoted'] // can still be cancelled
const actionLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false })
const MINE_FIELDS = 'ref need animal animalOther product brand strength quantity urgency status cancelledBy cancelReason createdAt'

// The signed-in customer's requests (no photos or GPS, to keep it light)
router.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    // Photos are loaded per request (below); here we only send how many there are
    const project = Object.fromEntries(MINE_FIELDS.split(' ').map((f) => [f, 1]))
    const requests = await ProductRequest.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(String(req.user._id)) } },
      { $sort: { createdAt: -1 } },
      { $limit: 100 },
      { $project: { ...project, _id: 0, photoCount: { $size: { $ifNull: ['$photos', []] } } } },
    ])
    res.json({ requests })
  })
)

// Photos the customer attached to one of their own requests
router.get(
  '/:ref/photos',
  authenticate,
  asyncHandler(async (req, res) => {
    const doc = await ProductRequest.findOne({ ref: String(req.params.ref).slice(0, 20), user: req.user._id }).select('photos').lean()
    if (!doc) return res.status(404).json({ message: 'Request not found' })
    res.json({ photos: doc.photos || [] })
  })
)

// Link requests this browser sent before signing in (ref + phone as proof)
router.post(
  '/claim',
  authenticate,
  actionLimiter,
  validate(z.object({ items: z.array(z.object({ ref: z.string().max(20), phone: z.string().regex(/^\d{10}$/) })).min(1).max(20) })),
  asyncHandler(async (req, res) => {
    let linked = 0
    for (const { ref, phone } of req.body.items) {
      const r = await ProductRequest.updateOne({ ref, phone, user: { $exists: false } }, { $set: { user: req.user._id } })
      linked += r.modifiedCount
    }
    res.json({ linked })
  })
)

// Cancel a request. Signed-in owner, or a guest proving ownership with the phone number.
router.post(
  '/:ref/cancel',
  actionLimiter,
  optionalAuth,
  validate(z.object({ phone: z.string().regex(/^\d{10}$/).optional(), reason: z.string().trim().min(2, 'Please tell us why you are cancelling').max(200) })),
  asyncHandler(async (req, res) => {
    const doc = await ProductRequest.findOne({ ref: String(req.params.ref).slice(0, 20) })
    const owner = doc && ((req.user && doc.user && String(doc.user) === String(req.user._id)) || (req.body.phone && doc.phone === req.body.phone))
    if (!owner) return res.status(404).json({ message: 'Request not found' })
    if (doc.status === 'Cancelled') return res.status(409).json({ message: 'This request is already cancelled.' })
    if (!OPEN.includes(doc.status)) return res.status(409).json({ message: `This request is already ${doc.status.toLowerCase()}, so it can no longer be cancelled. Please contact us.` })
    doc.status = 'Cancelled'
    doc.cancelledBy = 'customer'
    doc.cancelReason = req.body.reason
    await doc.save()
    Notification.create({
      audience: 'admin', type: 'status', link: '/admin/requests', status: 'Cancelled',
      title: `Request ${doc.ref} cancelled by customer`,
      body: `${doc.name || 'The customer'} cancelled their request for ${doc.product || 'a product (photo request)'}${doc.cancelReason ? `. Reason: ${doc.cancelReason}` : ''}.`,
    }).catch(() => {})
    res.json({ request: { ref: doc.ref, status: doc.status } })
  })
)

export default router
