import { create } from 'zustand'
import { api } from '@/lib/api'

// Delivery rules (set by the admin; the server re-checks every order):
// - packs of `heavyPackKg`+ (20/50 kg feed bags) are sold `heavyMinQty`+ at a time
// - delivery is charged by weight above `lightMaxKg`, and on COD the delivery
//   charge is paid by UPI first above `codAdvanceAboveKg`
export const DEFAULT_DELIVERY_RULES = { lightMaxKg: 5, heavyPackKg: 20, heavyMinQty: 6, heavyMaxQty: 100, codAdvanceAboveKg: 5, freeShipAbove: 999, flatFee: 59 }
export const MAX_PER_PRODUCT = 7 // ordinary products, per order

export const useDeliveryRules = create((set, get) => ({
  rules: DEFAULT_DELIVERY_RULES,
  loaded: false,
  load: async () => {
    if (get().loaded) return
    set({ loaded: true })
    try { set({ rules: { ...DEFAULT_DELIVERY_RULES, ...(await api.get('/store/delivery-rules')) } }) } catch { set({ loaded: false }) }
  },
}))
const rules = () => useDeliveryRules.getState().rules

// Pack weight in kg from a size label ("50 kg" → 50, "12 x 150 g" → 1.8); null if unknown.
// Same reading as the server (utils/courier.js parseWeight).
const UNIT = '(kg|kgs|g|gm|gms|grams?|ml|l|ltr|litres?|liters?)'
const toG = (n, u) => (/^(k|l)/.test(u) ? n * 1000 : n)
export function packKg(size) {
  const s = String(size || '').toLowerCase().replace(/(\d),(\d)/g, '$1.$2').trim()
  let g
  let m = s.match(new RegExp(`^(\\d+)\\s*[x×]\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
  if (m) g = +m[1] * toG(+m[2], m[3])
  else {
    m = s.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
    if (!m) return null
    g = toG(+m[1], m[2])
  }
  const free = s.match(new RegExp(`\\+\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b`))
  if (free) g += toG(+free[1], free[2])
  return g > 0 ? g / 1000 : null
}

export const isHeavy = (variant, r = rules()) => (packKg(variant?.size) || 0) >= r.heavyPackKg
export const minQtyFor = (variant, r = rules()) => (isHeavy(variant, r) ? r.heavyMinQty : 1)
export const maxQtyFor = (variant, r = rules()) => (isHeavy(variant, r) ? r.heavyMaxQty : MAX_PER_PRODUCT)
