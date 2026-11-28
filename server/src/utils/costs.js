import { Product, ProductCost, OrderCost, Order } from '../models/index.js'
import { getRates, courierFor, parseWeight, DEFAULT_GRAMS } from './courier.js'

const num = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.round(Number(v) * 100) / 100 : 0)

// productId -> { dummy, bySku: { sku: costPrice }, weights: { sku: grams } }
export async function costMap(productIds) {
  const ids = [...new Set(productIds.filter(Boolean).map(String))]
  if (!ids.length) return new Map()
  const rows = await ProductCost.find({ product: { $in: ids } }).lean()
  return new Map(rows.map((r) => [String(r.product), {
    dummy: !!r.dummy,
    bySku: Object.fromEntries((r.variants || []).map((v) => [v.sku, v.costPrice || 0])),
    weights: Object.fromEntries((r.variants || []).filter((v) => v.weight > 0).map((v) => [v.sku, v.weight])),
  }]))
}

// Weight of one unit: entered by the admin, else read from the size label
export const unitWeight = (c, sku, size) => c?.weights?.[sku] || parseWeight(size) || null

// Cost of one order: stock for every unit + ONE courier charge for the parcel,
// looked up from the rate card by the parcel's total weight.
export function costOfItems(items = [], map, rates) {
  let goodsCost = 0, weight = 0, missing = false, weightGuessed = false
  const lines = items.map((it) => {
    const c = map.get(String(it.product))
    const costPrice = c?.bySku?.[it.variantSku]
    if (!c || !(costPrice > 0)) missing = true
    let w = unitWeight(c, it.variantSku, it.size)
    if (!w) { w = DEFAULT_GRAMS; weightGuessed = true }
    goodsCost += (costPrice || 0) * (it.qty || 0)
    weight += w * (it.qty || 0)
    return { product: it.product, sku: it.variantSku, qty: it.qty, costPrice: costPrice || 0, weight: w }
  })
  const courierCost = items.length ? courierFor(weight, rates) : 0
  return { goodsCost, courierCost, weight, weightGuessed, lines, missing, basis: 'order' }
}

// Snapshot what this order cost us. Never blocks or fails checkout.
// (courierActual, if the admin entered one, is left alone.)
export async function recordOrderCost(order) {
  try {
    const map = await costMap(order.items.map((i) => i.product))
    const c = costOfItems(order.items, map, await getRates())
    await OrderCost.updateOne(
      { order: order._id },
      { $set: { orderNo: order.orderNo, orderedAt: order.createdAt || new Date(), ...c } },
      { upsert: true }
    )
  } catch (e) {
    console.error('[costs] order', order?.orderNo, e.message)
  }
}

// Admin product payload -> cost doc fields (and the product fields without costs)
export function splitCosts(body = {}) {
  const { courierCharge: _old, costDummy, ...rest } = body
  const variants = Array.isArray(rest.variants) ? rest.variants : null
  const costs = variants ? variants.filter((v) => v?.sku).map((v) => {
    const w = Number(v.weight)
    return { sku: String(v.sku), costPrice: num(v.costPrice), ...(w > 0 && w <= 1e6 ? { weight: Math.round(w) } : {}) }
  }) : null
  if (variants) rest.variants = variants.map(({ costPrice, weight, detectedWeight, ...v }) => v)
  const hasCosts = variants && variants.some((v) => v && ((v.costPrice !== undefined && v.costPrice !== '') || Number(v.weight) > 0))
  return { product: rest, costs: hasCosts ? { variants: costs || [] } : null }
}

export async function saveCosts(productId, costs) {
  if (!costs) return
  await ProductCost.updateOne({ product: productId }, { $set: { ...costs, dummy: false } }, { upsert: true })
}

// Attach costs to products for the admin product list
export async function withCosts(products) {
  const map = await costMap(products.map((p) => p._id))
  return products.map((p) => {
    const c = map.get(String(p._id))
    return {
      ...p,
      costDummy: c?.dummy || false,
      variants: (p.variants || []).map((v) => ({ ...v, costPrice: c?.bySku?.[v.sku] ?? '', weight: c?.weights?.[v.sku] ?? '', detectedWeight: parseWeight(v.size) })),
    }
  })
}

// Sample cost prices for products that existed before costs were tracked, so
// the profit & loss page has numbers to show. Marked `dummy` so the admin can
// see which ones still need real figures. Runs once (only while no costs exist).
export async function seedDummyCosts() {
  try {
    if (await ProductCost.exists({})) return
    const products = await Product.find({}).select('variants').lean()
    if (!products.length) return
    const courierFor = (price) => (price < 300 ? 45 : price < 800 ? 60 : price < 1500 ? 80 : price < 3000 ? 110 : 150)
    const docs = products.map((p) => {
      const top = Math.max(0, ...(p.variants || []).map((v) => v.price || 0))
      return {
        product: p._id,
        courierCharge: courierFor(top),
        variants: (p.variants || []).map((v) => ({ sku: v.sku, costPrice: Math.round((v.price || 0) * 0.68) })),
        dummy: true,
      }
    })
    await ProductCost.insertMany(docs, { ordered: false })
    console.log(`✓ Added sample costs for ${docs.length} products`)
  } catch (e) {
    console.error('[costs] seed', e.message)
  }
}

// Older snapshots charged courier per unit. Re-work them as one charge per order
// from the parcel weight (stock cost is kept as it was). Runs at start-up and
// only touches snapshots not done yet. Admin-entered actual charges are kept.
export async function upgradeOrderCosts() {
  try {
    const old = await OrderCost.find({ basis: { $ne: 'order' } }).select('order lines').limit(5000).lean()
    if (!old.length) return
    const oldLines = new Map(old.map((c) => [String(c.order), c.lines || []]))
    const orders = await Order.find({ _id: { $in: old.map((c) => c.order) } }).select('items').lean()
    const map = await costMap(orders.flatMap((o) => o.items.map((i) => i.product)))
    const rates = await getRates()
    const ops = orders.map((o) => {
      const c = costOfItems(o.items, map, rates)
      // keep each line's cost price from the time of the order, add its weight
      const lines = (oldLines.get(String(o._id)) || []).map(({ courierCharge: _unit, ...l }) => {
        const n = c.lines.find((x) => x.sku === l.sku && String(x.product) === String(l.product))
        return { ...l, weight: n?.weight || DEFAULT_GRAMS }
      })
      return { updateOne: { filter: { order: o._id }, update: { $set: { courierCost: c.courierCost, weight: c.weight, weightGuessed: c.weightGuessed, basis: 'order', ...(lines.length ? { lines } : {}) } } } }
    })
    if (ops.length) await OrderCost.bulkWrite(ops, { ordered: false })
    console.log(`✓ Courier now one charge per order: updated ${ops.length} past orders`)
  } catch (e) {
    console.error('[costs] upgrade', e.message)
  }
}
