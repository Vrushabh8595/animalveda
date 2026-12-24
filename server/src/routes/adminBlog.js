import { Router } from 'express'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { BlogPost, BlogCategory, User, Notification } from '../models/index.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncHandler, validate } from '../middleware/error.js'
import { getAuthorKey, rotateAuthorKey } from '../utils/authorKey.js'
import { postSchema, readyErrors, applyFields, uniqueSlug, CARD, saveImage, ensureAuthorSlug, getCategories, addCategory, checkCategory, clearCategoryCache } from '../utils/blog.js'

// Admin: blog authors and post approval. Nothing goes live without this.
const router = Router()
router.use(authenticate, requireAdmin)
const oid = (id) => mongoose.isValidObjectId(id)

/* -------------------------------- Categories ------------------------------- */
// The private author sign-in link (admin only) and replacing it
router.get('/author-login', asyncHandler(async (req, res) => { res.json({ key: await getAuthorKey() }) }))
router.post('/author-login/rotate', asyncHandler(async (req, res) => { res.json({ key: await rotateAuthorKey() }) }))

router.get('/categories', asyncHandler(async (req, res) => {
  const [cats, counts] = await Promise.all([getCategories(), BlogPost.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }])])
  res.json({ categories: cats.map((c) => ({ ...c, posts: counts.find((x) => x._id === c.slug)?.n || 0 })) })
}))
router.post('/categories', validate(z.object({ name: z.string().max(60) }).strict()), asyncHandler(async (req, res) => {
  const r = await addCategory(req.body.name, req.user._id)
  if (r.error) return res.status(400).json({ message: r.error, errors: { name: r.error } })
  res.status(r.existed ? 200 : 201).json({ category: r.category })
}))
// Remove an added category (built-in ones stay); only when no post uses it
router.delete('/categories/:slug', asyncHandler(async (req, res) => {
  const slug = String(req.params.slug).slice(0, 40)
  const cat = await BlogCategory.findOne({ slug })
  if (!cat) return res.status(404).json({ message: 'Only categories added by authors can be removed.' })
  const used = await BlogPost.countDocuments({ category: slug })
  if (used) return res.status(409).json({ message: `${used} post(s) use this category. Move them to another category first.` })
  await cat.deleteOne()
  clearCategoryCache()
  res.json({ ok: true })
}))

/* --------------------------------- Authors --------------------------------- */
router.get('/authors', asyncHandler(async (req, res) => {
  const authors = await User.find({ role: 'author' }).select('name email bio authorSlug avatarThumb avatar createdAt').sort({ createdAt: -1 }).lean()
  const counts = await BlogPost.aggregate([{ $match: { author: { $in: authors.map((a) => a._id) } } }, { $group: { _id: { a: '$author', s: '$status' }, n: { $sum: 1 } } }])
  res.json({
    authors: authors.map((a) => ({
      id: String(a._id), name: a.name, email: a.email, bio: a.bio || '', slug: a.authorSlug, avatar: a.avatarThumb || a.avatar || '', createdAt: a.createdAt,
      posts: Object.fromEntries(counts.filter((c) => String(c._id.a) === String(a._id)).map((c) => [c._id.s, c.n])),
    })),
  })
}))

const password = z.string().min(8, 'Use at least 8 characters').max(72).regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number')
router.post('/authors', validate(z.object({
  name: z.string().trim().min(2).max(60).regex(/^[\p{L} .'-]+$/u, 'Use letters only for the name'),
  email: z.string().trim().toLowerCase().email().max(120),
  password,
  bio: z.string().trim().max(300).optional().default(''),
}).strict()), asyncHandler(async (req, res) => {
  const { name, email, bio } = req.body
  if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists. Use a different email for the author.' })
  const user = new User({ name, email, bio, role: 'author', passwordHash: await bcrypt.hash(req.body.password, 12) })
  await user.save()
  await ensureAuthorSlug(user)
  res.status(201).json({ author: { id: String(user._id), name, email, bio, slug: user.authorSlug, posts: {} } })
}))

router.patch('/authors/:id', validate(z.object({
  name: z.string().trim().min(2).max(60).regex(/^[\p{L} .'-]+$/u, 'Use letters only for the name').optional(),
  bio: z.string().trim().max(300).optional(),
  password: password.optional(),
}).strict()), asyncHandler(async (req, res) => {
  if (!oid(req.params.id)) return res.status(404).json({ message: 'Author not found' })
  const user = await User.findOne({ _id: req.params.id, role: 'author' })
  if (!user) return res.status(404).json({ message: 'Author not found' })
  if (req.body.name) user.name = req.body.name
  if (req.body.bio !== undefined) user.bio = req.body.bio
  if (req.body.password) user.passwordHash = await bcrypt.hash(req.body.password, 12)
  await user.save()
  if (req.body.name) await BlogPost.updateMany({ author: user._id }, { authorName: user.name })
  res.json({ ok: true })
}))

// Delete the author's login and profile. Unpublished posts go with it; published
// posts stay live under the author's name unless the admin removes them too.
router.delete('/authors/:id', asyncHandler(async (req, res) => {
  if (!oid(req.params.id)) return res.status(404).json({ message: 'Author not found' })
  const user = await User.findOne({ _id: req.params.id, role: 'author' })
  if (!user) return res.status(404).json({ message: 'Author not found' })
  const removePublished = req.query.posts === 'delete'
  const drafts = await BlogPost.deleteMany({ author: user._id, status: { $ne: 'published' } })
  const live = removePublished
    ? await BlogPost.deleteMany({ author: user._id, status: 'published' })
    : await BlogPost.updateMany({ author: user._id, status: 'published' }, { $unset: { author: 1 }, authorName: user.name })
  await Notification.deleteMany({ user: user._id }).catch(() => {})
  await user.deleteOne()
  res.json({ ok: true, removedDrafts: drafts.deletedCount, publishedPosts: removePublished ? `deleted ${live.deletedCount}` : `kept ${live.modifiedCount}` })
}))

/* ---------------------------------- Posts ---------------------------------- */
router.get('/posts', asyncHandler(async (req, res) => {
  const status = ['draft', 'pending', 'published', 'rejected'].includes(req.query.status) ? req.query.status : undefined
  const [posts, counts] = await Promise.all([
    BlogPost.find(status ? { status } : {}).select(CARD).sort({ status: 1, updatedAt: -1 }).limit(500).lean(),
    BlogPost.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ])
  res.json({ posts, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) })
}))
router.get('/posts/:id', asyncHandler(async (req, res) => {
  const post = oid(req.params.id) && await BlogPost.findById(req.params.id).lean()
  if (!post) return res.status(404).json({ message: 'Post not found' })
  res.json({ post })
}))

const publish = (post, admin) => { post.status = 'published'; post.publishedAt = post.publishedAt || new Date(); post.reviewedBy = admin._id; post.reviewNote = undefined }

router.post('/posts', validate(postSchema), checkCategory, asyncHandler(async (req, res) => {
  const b = req.body
  await ensureAuthorSlug(req.user)
  const post = new BlogPost({ author: req.user._id, authorName: req.user.name, status: 'draft' })
  applyFields(post, b)
  post.slug = await uniqueSlug(BlogPost, 'slug', b.slug || b.title)
  if (b.publish) {
    const errors = readyErrors(post)
    if (Object.keys(errors).length) return res.status(400).json({ message: 'A few things are needed before publishing.', errors })
    publish(post, req.user)
  }
  await post.save()
  res.status(201).json({ post })
}))

router.patch('/posts/:id', validate(postSchema), checkCategory, asyncHandler(async (req, res) => {
  const post = oid(req.params.id) && await BlogPost.findById(req.params.id)
  if (!post) return res.status(404).json({ message: 'Post not found' })
  const b = req.body
  applyFields(post, b)
  // The web address of a live post never changes (links and Google would break)
  if (b.slug && b.slug !== post.slug && post.status !== 'published') post.slug = await uniqueSlug(BlogPost, 'slug', b.slug, post._id)
  if (b.publish || post.status === 'published') {
    const errors = readyErrors(post)
    if (Object.keys(errors).length) return res.status(400).json({ message: 'A few things are needed before publishing.', errors })
    if (b.publish) publish(post, req.user)
  }
  await post.save()
  res.json({ post })
}))

router.patch('/posts/:id/review', validate(z.object({ action: z.enum(['approve', 'reject', 'unpublish']), note: z.string().trim().max(500).optional() }).strict()), asyncHandler(async (req, res) => {
  const post = oid(req.params.id) && await BlogPost.findById(req.params.id)
  if (!post) return res.status(404).json({ message: 'Post not found' })
  const { action, note } = req.body
  if (action === 'approve') {
    const errors = readyErrors(post)
    if (Object.keys(errors).length) return res.status(400).json({ message: 'This post isn’t complete yet: ' + Object.values(errors).join(' '), errors })
    publish(post, req.user)
  } else if (action === 'reject') {
    if (!note) return res.status(400).json({ message: 'Tell the author what to change.' })
    post.status = 'rejected'; post.reviewNote = note; post.reviewedBy = req.user._id
  } else {
    post.status = 'draft'; post.reviewNote = note || 'Taken offline by the admin.'
  }
  await post.save()
  if (post.author && String(post.author) !== String(req.user._id)) {
    Notification.create({
      audience: 'user', user: post.author, type: 'blog', link: `/author/posts/${post._id}`, image: post.cover, status: post.status,
      title: action === 'approve' ? 'Your post is live! 🎉' : action === 'reject' ? 'Your post needs changes' : 'Your post was taken offline',
      body: action === 'approve' ? `“${post.title}” is now published on the AnimalVeda blog.` : `“${post.title}”: ${post.reviewNote}`,
    }).catch(() => {})
  }
  res.json({ post })
}))

router.delete('/posts/:id', asyncHandler(async (req, res) => {
  if (!oid(req.params.id)) return res.status(404).json({ message: 'Post not found' })
  await BlogPost.findByIdAndDelete(req.params.id)
  res.json({ ok: true })
}))

router.post('/images', validate(z.object({ image: z.string().max(1_000_000) }).strict()), asyncHandler(async (req, res) => {
  const r = await saveImage(req.body.image, req.user._id)
  if (r.error) return res.status(400).json({ message: r.error })
  res.status(201).json({ url: `${req.protocol}://${req.get('host')}/api/blog/images/${r.id}` })
}))

// Copy a product photo from an approved manufacturer image host onto our own image store.
// Admin only (router-level guard). Strict host allowlist, https only, no redirects, size and type checked.
const IMPORT_HOSTS = /^(cpimg|tiimg)\.tistatic\.com$|^[0-9]\.imimg\.com$|^cdn\.shopify\.com$|^cdn\.sanity\.io$/
router.post('/images/import', validate(z.object({ url: z.string().url().max(500) }).strict()), asyncHandler(async (req, res) => {
  let u
  try { u = new URL(req.body.url) } catch { return res.status(400).json({ message: 'Invalid image link.' }) }
  if (u.protocol !== 'https:' || u.port || !IMPORT_HOSTS.test(u.hostname)) return res.status(400).json({ message: 'Images can only be copied from approved manufacturer hosts.' })
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15000)
  let r
  try { r = await fetch(u.href, { redirect: 'error', signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 AnimalVeda image import' } }) } catch { clearTimeout(timer); return res.status(502).json({ message: 'Could not download that image.' }) }
  clearTimeout(timer)
  const type = (r.headers.get('content-type') || '').split(';')[0].trim()
  if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return res.status(400).json({ message: 'That link is not a JPG, PNG or WebP picture.' })
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length > 700 * 1024) return res.status(400).json({ message: 'That picture is too big.' })
  const s = await saveImage(`data:${type};base64,${buf.toString('base64')}`, req.user._id)
  if (s.error) return res.status(400).json({ message: s.error })
  res.status(201).json({ url: `${req.protocol}://${req.get('host')}/api/blog/images/${s.id}` })
}))

export default router
