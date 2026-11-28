import { Settings } from '../models/index.js'

// The courier partner charges once per parcel (one order), based on its weight.
// Rate card: weight slabs ("up to 0.5 kg → ₹45") plus a charge for each extra
// kg above the last slab. The admin edits it in Profit & loss → Courier charges.
export const DEFAULT_RATES = {
  slabs: [
    { upToKg: 0.5, charge: 45 },
    { upToKg: 1, charge: 60 },
    { upToKg: 2, charge: 80 },
    { upToKg: 5, charge: 120 },
    { upToKg: 10, charge: 180 },
  ],
  extraPerKg: 15,
}
export const DEFAULT_GRAMS = 500 // used when a size has no readable weight and none was entered

const round2 = (n) => Math.round(n * 100) / 100
const UNIT = '(kg|kgs|g|gm|gms|grams?|ml|l|ltr|litres?|liters?)'
const grams = (n, u) => (/^(k|l)/.test(u) ? n * 1000 : n) // kg and litres → ×1000; g and ml as is

// Pack weight from a size label: "3 kg" → 3000, "70 g pouch" → 70, "12 x 150 g" → 1800,
// "3 kg (+1.2 kg free)" → 4200. Labels that don't start with a weight
// ("Small (0–5 kg)", "5 ft", "Adjustable") → null.
export function parseWeight(size) {
  const s = String(size || '').toLowerCase().replace(/(\d),(\d)/g, '$1.$2').trim()
  let g
  let m = s.match(new RegExp(`^(\\d+)\\s*[x×]\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
  if (m) g = +m[1] * grams(+m[2], m[3])
  else {
    m = s.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
    if (!m) return null
    g = grams(+m[1], m[2])
  }
  const free = s.match(new RegExp(`\\+\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
  if (free) g += grams(+free[1], free[2])
  return g > 0 ? Math.round(g) : null
}

export function cleanRates(r) {
  const slabs = (r?.slabs || [])
    .filter((s) => s && s.upToKg > 0 && s.charge >= 0)
    .map((s) => ({ upToKg: round2(+s.upToKg), charge: round2(+s.charge) }))
    .sort((a, b) => a.upToKg - b.upToKg)
    .filter((s, i, a) => i === 0 || s.upToKg !== a[i - 1].upToKg)
  return slabs.length ? { slabs, extraPerKg: round2(+r.extraPerKg || 0) } : DEFAULT_RATES
}

// Charge for one parcel of this many grams
export function courierFor(g, rates = DEFAULT_RATES) {
  const { slabs, extraPerKg } = cleanRates(rates)
  const kg = Math.max(0, g || 0) / 1000
  for (const s of slabs) if (kg <= s.upToKg) return s.charge
  const last = slabs[slabs.length - 1]
  return round2(last.charge + Math.ceil(kg - last.upToKg - 1e-9) * extraPerKg)
}

let cache = null, cachedAt = 0
export async function getRates() {
  if (cache && Date.now() - cachedAt < 30_000) return cache
  const s = await Settings.findOne({ key: 'global' }).select('courierRates').lean()
  cache = s?.courierRates?.slabs?.length ? cleanRates(s.courierRates) : DEFAULT_RATES
  cachedAt = Date.now()
  return cache
}
export async function saveRates(r) {
  const rates = cleanRates(r)
  await Settings.updateOne({ key: 'global' }, { $set: { courierRates: rates } }, { upsert: true })
  cache = rates; cachedAt = Date.now()
  return rates
}
