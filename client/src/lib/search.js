// Product search shared by the header suggestions and the /search page.
// Every word the shopper types must appear somewhere in the product's name,
// brand, description, category, life stage or diet, so "puppy chicken" finds
// "Drools Chicken & Egg Puppy Dry Dog Food".
import { products, categories } from '@/data/products'

const catName = Object.fromEntries(categories.map((c) => [c.slug, c.name]))
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
export const words = (q) => norm(q).split(' ').filter(Boolean)

const index = new Map(products.map((p) => [p.id, norm([
  p.name, p.brand, p.short, catName[p.category], p.category, p.lifeStage, p.breedSize, p.foodType,
  ...(p.diet || []), ...(p.tags || []), ...(p.variants || []).map((v) => v.flavour),
].join(' '))]))

// A word matches if a word in the text starts with it ("pupp" → "puppy"),
// and plural/singular both work ("treats" → "treat").
const hit = (text, w) => {
  const stem = w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w
  return (' ' + text).includes(' ' + stem)
}

export function matchProducts(q, list = products) {
  const ws = words(q)
  if (!ws.length) return list
  return list
    .filter((p) => ws.every((w) => hit(index.get(p.id) || '', w)))
    .sort((a, b) => score(b, ws) - score(a, ws))
}
// Matches in the name rank first, then popular products
const score = (p, ws) => ws.filter((w) => hit(norm(p.name), w)).length * 10 + (p.tags?.includes('bestseller') ? 3 : 0) + (p.rating || 0) / 5

export function matchCategories(q) {
  const ws = words(q)
  if (!ws.length) return []
  return categories.filter((c) => ws.every((w) => hit(norm(c.name + ' ' + c.slug), w)))
}

export const POPULAR = ['Drools', 'Pedigree', 'Puppy food', 'Treats', 'Collar', 'Dog bed']

const RECENT_KEY = 'animalveda-recent-searches'
export function recentSearches() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 5) } catch { return [] }
}
export function saveSearch(q) {
  const t = String(q || '').trim().slice(0, 60)
  if (!t) return
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([t, ...recentSearches().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 5))) } catch { /* ignore */ }
}
export function clearSearches() { try { localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ } }
