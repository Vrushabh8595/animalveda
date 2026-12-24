// Lays the latest prices from the server over the shop's built-in product file,
// so price changes made in the admin show on the site without a redeploy.
import { create } from 'zustand'
import { products } from '@/data/products'
import { api } from '@/lib/api'

const KEY = 'animalveda-prices'
export const useLivePrices = create(() => ({ version: 0 }))

function apply(rows) {
  if (!Array.isArray(rows)) return false
  const bySlug = new Map(products.map((p) => [p.slug, p]))
  let changed = false
  for (const row of rows) {
    const p = bySlug.get(row && row.s)
    if (!p || !Array.isArray(row.v)) continue
    for (const [sku, price, mrp, stock] of row.v) {
      const v = p.variants.find((x) => x.sku === sku)
      if (!v) continue
      if (Number(price) > 0 && Number(mrp) >= Number(price)) {
        if (v.price !== price) { v.price = price; changed = true }
        if (v.mrp !== mrp) { v.mrp = mrp; changed = true }
      }
      if (Number.isInteger(stock) && stock >= 0 && v.stock !== stock) { v.stock = stock; changed = true }
    }
  }
  return changed
}

export function loadLivePrices() {
  // Last known prices first (instant for returning visitors), then a fresh copy.
  try { apply(JSON.parse(localStorage.getItem(KEY) || 'null')) } catch { /* ignore */ }
  api.get('/products/prices')
    .then((rows) => {
      try { localStorage.setItem(KEY, JSON.stringify(rows)) } catch { /* storage blocked */ }
      if (apply(rows)) useLivePrices.setState((s) => ({ version: s.version + 1 }))
    })
    .catch(() => { /* keep the built-in prices */ })
}
