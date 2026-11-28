// Same rules as the server (server/src/utils/courier.js): the courier charges
// once per order, by parcel weight, from the admin's rate card.
const UNIT = '(kg|kgs|g|gm|gms|grams?|ml|l|ltr|litres?|liters?)'
const grams = (n, u) => (/^(k|l)/.test(u) ? n * 1000 : n)

// "3 kg" → 3000, "12 x 150 g" → 1800, "3 kg (+1.2 kg free)" → 4200, "Small (0–5 kg)" → null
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

export function courierFor(g, rates) {
  const slabs = [...(rates?.slabs || [])].filter((s) => s.upToKg > 0).sort((a, b) => a.upToKg - b.upToKg)
  if (!slabs.length) return 0
  const kg = Math.max(0, g || 0) / 1000
  for (const s of slabs) if (kg <= s.upToKg) return s.charge
  const last = slabs[slabs.length - 1]
  return Math.round((last.charge + Math.ceil(kg - last.upToKg - 1e-9) * (rates.extraPerKg || 0)) * 100) / 100
}

export const fmtKg = (g) => (g >= 1000 ? `${+(g / 1000).toFixed(2)} kg` : `${Math.round(g || 0)} g`)
