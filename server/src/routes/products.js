import { Router } from 'express'
import { Product, Category } from '../models/index.js'
import { asyncHandler } from '../middleware/error.js'

const router = Router()

// GET /products?cat=&q=&lifeStage=&breedSize=&foodType=&diet=&sort=&page=&limit=
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { cat, q, lifeStage, breedSize, foodType, diet, sort = 'popular', page = 1, limit = 12 } = req.query
    const filter = { isActive: true }
    if (cat) filter.category = cat
    if (lifeStage) filter.lifeStage = { $in: [].concat(lifeStage) }
    if (breedSize) filter.breedSize = { $in: [].concat(breedSize) }
    if (foodType) filter.foodType = { $in: [].concat(foodType) }
    if (diet) filter.diet = { $in: [].concat(diet) }
    if (q) filter.$text = { $search: q }

    const sortMap = {
      popular: { reviews: -1 },
      rating: { rating: -1 },
      'price-asc': { 'variants.0.price': 1 },
      'price-desc': { 'variants.0.price': -1 },
    }

    const skip = (Number(page) - 1) * Number(limit)
    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortMap[sort] || sortMap.popular).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ])
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) })
  })
)

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    res.json(await Category.find().sort('name'))
  })
)

// Live prices for the shop. The shop's product file is built at deploy time, so price
// changes made in the admin are laid over it from here. Public fields only, cached briefly.
let priceCache = { at: 0, data: null }
router.get(
  '/prices',
  asyncHandler(async (req, res) => {
    if (!priceCache.data || Date.now() - priceCache.at > 30_000) {
      const rows = await Product.find({ isActive: true }, { slug: 1, 'variants.sku': 1, 'variants.price': 1, 'variants.mrp': 1, 'variants.stock': 1 }).lean()
      priceCache = {
        at: Date.now(),
        data: rows.map((p) => ({ s: p.slug, v: (p.variants || []).map((v) => [v.sku, v.price, v.mrp, v.stock]) })),
      }
    }
    res.set('Cache-Control', 'public, max-age=30')
    res.json(priceCache.data)
  })
)

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json(product)
  })
)

export default router
