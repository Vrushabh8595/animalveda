// Product search shared by the header suggestions and the /search page.
// Every word the shopper types must match the product's name, brand,
// description, category, life stage, diet or tags, so "puppy chicken" finds
// "Drools Chicken & Egg Puppy Dry Dog Food". On top of exact matching:
//  - Hindi and Marathi words, typed in Devanagari or in English letters
//    ("कुत्ता", "kutta", "म्हैस", "bhains dawa") are translated to the English
//    words the catalogue uses (data/searchWords.js).
//  - Spelling mistakes are forgiven ("pedigre", "calsium", "dewormar"): when
//    nothing matches exactly, each word may differ by a letter or two from a
//    word in the catalogue. `didYouMean` returns the corrected search.
import { products, categories } from '@/data/products'
import { LOCAL_WORDS, STOP_WORDS } from '@/data/searchWords'

const catName = Object.fromEntries(categories.map((c) => [c.slug, c.name]))
// Lower-case, strip accents, keep English letters, digits and Devanagari (Hindi/Marathi)
export const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim()
const rawWords = (q) => norm(q).split(' ').filter(Boolean)
export const words = (q) => rawWords(q).filter((w) => !STOP_WORDS.has(w))

const productText = (p) => norm([
  p.name, p.brand, p.short, catName[p.category], p.category, p.lifeStage, p.breedSize, p.foodType,
  ...(p.diet || []), ...(p.tags || []), ...(p.variants || []).map((v) => v.flavour),
].join(' '))
const index = new Map(products.map((p) => [p.id, productText(p)]))
// Every distinct catalogue word, for spelling correction
const VOCAB = [...new Set([...index.values(), ...categories.map((c) => norm(c.name + ' ' + c.slug))].join(' ').split(' '))].filter((t) => t.length > 2)

// A word matches if a word in the text starts with it ("pupp" → "puppy"),
// and plural/singular both work ("treats" → "treat").
const hit = (text, w) => {
  const stem = w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w
  return (' ' + text).includes(' ' + stem)
}

// Local-language dictionary: keys normalised the same way as queries
const LOCAL = new Map(Object.entries(LOCAL_WORDS).map(([k, v]) => [norm(k), v.map(norm)]))
const LOCAL_KEYS = [...LOCAL.keys()]

// Edit distance (insert, delete, change, swap two neighbours), stopping early past `max`
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1)
      cur[j] = d
      if (d < best) best = d
    }
    if (best > max) return max + 1
    prev2 = prev; prev = cur
  }
  return prev[b.length]
}
// How many mistakes we forgive: none for short words, 1 for 4–6 letters, 2 for longer
const allowed = (w) => (w.length < 4 ? 0 : w.length < 7 ? 1 : 2)
// Sound-alike spelling used in India: ph/f, w/v, z/j, ck/k, double letters, ee/i, oo/u, silent h
const sound = (w) => w.replace(/ph/g, 'f').replace(/ck|q|c(?=[aou])/g, 'k').replace(/w/g, 'v').replace(/z/g, 'j')
  .replace(/x/g, 'ks').replace(/ee|ea|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/([bcdgjkpt])h/g, '$1').replace(/(.)\1+/g, '$1')

// Catalogue words a (possibly misspelt) word could mean, best first
const VOCAB_SOUND = VOCAB.map(sound)
const fuzzyCache = new Map()
function closeWords(w) {
  if (fuzzyCache.has(w)) return fuzzyCache.get(w)
  const max = allowed(w)
  const sw = sound(w)
  const found = []
  if (max) {
    for (let i = 0; i < VOCAB.length; i++) {
      const t = VOCAB[i]
      // Compare with the whole word and with its start, so "pedigre" finds "pedigree"
      const d = Math.min(distance(w, t, max), t.length > w.length ? distance(w, t.slice(0, w.length), max) + 0.5 : 9)
      const ds = VOCAB_SOUND[i] === sw ? 0.5 : 9
      const best = Math.min(d, ds)
      if (best <= max) found.push([t, best])
    }
  }
  const out = found.sort((a, b) => a[1] - b[1]).slice(0, 8).map(([t]) => t)
  fuzzyCache.set(w, out)
  return out
}

// What a typed word can stand for: itself, plus English words for a Hindi/Marathi word
function meanings(w) {
  if (LOCAL.has(w)) return [w, ...LOCAL.get(w)]
  // A slightly different spelling of a local word ("kutte" / "kuttaa" / "बकरीयों")
  if (w.length >= 3) {
    for (const k of LOCAL_KEYS) if (Math.abs(k.length - w.length) <= 2 && distance(w, k, 1) <= 1) return [w, ...LOCAL.get(k)]
  }
  return [w]
}

const strictMatch = (text, w) => meanings(w).some((m) => m.split(' ').every((part) => hit(text, part)))
const fuzzyMatch = (text, w) => strictMatch(text, w) || closeWords(w).some((t) => hit(text, t))

export function matchProducts(q, list = products) {
  const ws = words(q)
  if (!ws.length) return list
  let found = list.filter((p) => ws.every((w) => strictMatch(index.get(p.id) || '', w)))
  if (!found.length) found = list.filter((p) => ws.every((w) => fuzzyMatch(index.get(p.id) || '', w)))
  return found.sort((a, b) => score(b, ws) - score(a, ws))
}
// Matches in the name rank first, then popular products
const score = (p, ws) => {
  const name = norm(p.name)
  return ws.filter((w) => meanings(w).some((m) => hit(name, m.split(' ')[0])) || closeWords(w).some((t) => hit(name, t))).length * 10
    + (p.tags?.includes('bestseller') ? 3 : 0) + (p.rating || 0) / 5
}

export function matchCategories(q) {
  const ws = words(q)
  if (!ws.length) return []
  const text = (c) => norm(c.name + ' ' + c.slug)
  const strict = categories.filter((c) => ws.every((w) => strictMatch(text(c), w)))
  return strict.length ? strict : categories.filter((c) => ws.every((w) => fuzzyMatch(text(c), w)))
}

// "Showing results for …": the search as we understood it, or null when it was already exact.
// Local-language words show their English meaning; misspelt words their closest catalogue word.
export function didYouMean(q) {
  const ws = words(q)
  if (!ws.length) return null
  const anyExact = products.some((p) => ws.every((w) => strictMatch(index.get(p.id) || '', w)))
  let changed = false
  const out = ws.map((w) => {
    const m = meanings(w)
    if (m.length > 1) { changed = true; return m[1] }
    if (anyExact) return w
    if ([...index.values()].some((t) => hit(t, w))) return w
    const c = closeWords(w)[0]
    if (c && c !== w) { changed = true; return c }
    return w
  })
  return changed ? out.join(' ') : null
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
