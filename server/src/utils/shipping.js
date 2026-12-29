import { Settings } from '../models/index.js'
import { costMap, unitWeight } from './costs.js'
import { DEFAULT_GRAMS } from './courier.js'

// Delivery charge the CUSTOMER pays, by parcel weight and distance from our
// warehouse in Ner (PIN 445102).
//
// - Light orders (up to `lightMaxKg`) keep the simple rule: flat fee, free above
//   the free-delivery amount.
// - Heavier orders pay by weight and zone. Below `cargoFromKg` a courier
//   (B2C) rate applies; from `cargoFromKg` the cheaper of courier and cargo
//   (B2B freight) is used, as cargo is far cheaper per kg for big loads.
// - Packs of `heavyPackKg`+ (20/50 kg feed bags) must be ordered `heavyMinQty`+
//   at a time, so the freight per bag stays reasonable.
// - Cash on delivery above `codAdvanceAboveKg`: the delivery charge is paid by
//   UPI first, the rest in cash at the door.
//
// The default rates come from real Shiprocket quotes (Dec 2026) from 445102:
// 10 kg → Vijayawada ₹536, 20 kg → Chhattisgarh ₹916 (courier); cargo 50 kg →
// Chhattisgarh ₹1,146, 300 kg → Nagpur ₹3,516 / Chhattisgarh ₹5,755 / Vijayawada
// ₹6,078 / Chennai ₹7,028 / Delhi ₹5,213 / Kolkata ₹8,257 / Kanyakumari ₹7,730 /
// Guwahati ₹12,176; courier 10 kg → Delhi/Kanyakumari ₹570, Srinagar/Shimla ₹688.
// Rates are set so the charge covers these quotes. Leh, Andaman and Lakshadweep
// had no surface service, so those PIN codes get a phone quote. Hills (no cargo
// quote available) and the far North-East (calculator gave no price) are set
// above the nearest measured routes (Shimla/Srinagar courier, Guwahati cargo).
// Every state and union territory falls in one of these zones.
// The admin edits them in Settings → Delivery charges.

export const ZONES = {
  local: 'Vidarbha (PIN 440–445)',
  state: 'Rest of Maharashtra & Goa',
  national: 'North, West & Central India (Delhi, Gujarat, MP, UP, Rajasthan, Chhattisgarh…)',
  south: 'Telangana, Andhra Pradesh, Karnataka',
  southFar: 'Tamil Nadu, Kerala (to Kanyakumari)',
  east: 'East India (West Bengal, Odisha, Bihar, Jharkhand)',
  hills: 'Hills: Jammu & Kashmir, Himachal Pradesh, Uttarakhand',
  special: 'North-East: Assam, Meghalaya, Sikkim',
  northEastFar: 'Far North-East: Arunachal, Nagaland, Manipur, Mizoram, Tripura',
  quote: 'Ladakh, Andaman & Nicobar, Lakshadweep (delivery quote by phone)',
}

export const DEFAULT_RULES = {
  lightMaxKg: 5,
  heavyPackKg: 20,
  heavyMinQty: 6,
  heavyMaxQty: 100,
  cargoFromKg: 20,
  codAdvanceAboveKg: 5,
  zones: {
    // courier: base + perKg × kg; cargo (from cargoFromKg): max(cargoMin, cargoBase + cargoPerKg × kg)
    local: { base: 100, perKg: 30, cargoBase: 100, cargoPerKg: 11.5, cargoMin: 700 },
    state: { base: 130, perKg: 34, cargoBase: 120, cargoPerKg: 16, cargoMin: 950 },
    national: { base: 175, perKg: 40, cargoBase: 150, cargoPerKg: 20, cargoMin: 1150 },
    south: { base: 175, perKg: 40, cargoBase: 150, cargoPerKg: 21, cargoMin: 1250 },
    southFar: { base: 180, perKg: 40, cargoBase: 200, cargoPerKg: 25.5, cargoMin: 1400 },
    east: { base: 200, perKg: 45, cargoBase: 200, cargoPerKg: 27, cargoMin: 1500 },
    hills: { base: 200, perKg: 50, cargoBase: 250, cargoPerKg: 28, cargoMin: 1600 },
    special: { base: 200, perKg: 50, cargoBase: 300, cargoPerKg: 41, cargoMin: 2000 },
    northEastFar: { base: 250, perKg: 60, cargoBase: 400, cargoPerKg: 52, cargoMin: 2600 },
  },
}

const num = (v, d, min = 0, max = 1e6) => (Number.isFinite(+v) && +v >= min && +v <= max ? +v : d)
export function cleanRules(r = {}) {
  const d = DEFAULT_RULES
  const zones = {}
  for (const k of Object.keys(d.zones)) {
    const z = r.zones?.[k] || {}, dz = d.zones[k]
    zones[k] = Object.fromEntries(Object.keys(dz).map((f) => [f, num(z[f], dz[f], 0, 100000)]))
  }
  return {
    lightMaxKg: num(r.lightMaxKg, d.lightMaxKg, 0, 1000),
    heavyPackKg: num(r.heavyPackKg, d.heavyPackKg, 1, 1000),
    heavyMinQty: Math.round(num(r.heavyMinQty, d.heavyMinQty, 1, 100)),
    heavyMaxQty: Math.round(num(r.heavyMaxQty, d.heavyMaxQty, 1, 1000)),
    cargoFromKg: num(r.cargoFromKg, d.cargoFromKg, 0, 1000),
    codAdvanceAboveKg: num(r.codAdvanceAboveKg, d.codAdvanceAboveKg, 0, 1000),
    zones,
  }
}

// Which zone a delivery PIN code is in, seen from Ner (445102)
export function zoneOf(pincode) {
  const p = String(pincode || '')
  if (!/^[1-9]\d{5}$/.test(p)) return 'national'
  const p2 = +p.slice(0, 2), p3 = +p.slice(0, 3), p5 = +p.slice(0, 5)
  if (p3 === 194 || p3 === 744 || p5 === 68255) return 'quote' // Ladakh, Andaman & Nicobar, Lakshadweep
  if (p3 >= 440 && p3 <= 445) return 'local'
  if (p2 >= 40 && p2 <= 44) return 'state' // Maharashtra (400–445) and Goa (403)
  // Hills: J&K (18–19), Himachal (17), Uttarakhand (246–249, 262–263)
  if (p2 === 17 || p2 === 18 || p2 === 19 || (p3 >= 246 && p3 <= 249) || p3 === 262 || p3 === 263) return 'hills'
  // Far North-East: Arunachal (790–792), Nagaland (797–798), Manipur (795), Mizoram (796), Tripura (799)
  if (p3 >= 790 && p3 <= 799 && p3 !== 793 && p3 !== 794) return 'northEastFar'
  // North-East: Assam (78), Meghalaya (793–794), Sikkim (737)
  if (p2 === 78 || p3 === 793 || p3 === 794 || p3 === 737) return 'special'
  if (p2 >= 50 && p2 <= 59) return 'south' // Telangana, Andhra Pradesh, Karnataka
  if (p2 >= 60 && p2 <= 69) return 'southFar' // Tamil Nadu, Kerala, Puducherry
  if ((p2 >= 70 && p2 <= 77) || (p2 >= 80 && p2 <= 85)) return 'east' // WB, Odisha, Bihar, Jharkhand
  return 'national'
}

// Charge for `kg` (already rounded up) in a zone, above the light-parcel limit
export function weightCharge(kg, zone, rules) {
  const z = rules.zones[zone] || rules.zones.national
  const courier = z.base + z.perKg * kg
  const cargo = Math.max(z.cargoMin, z.cargoBase + z.cargoPerKg * kg)
  return Math.ceil(kg >= rules.cargoFromKg ? Math.min(courier, cargo) : courier)
}

let cache = null, cachedAt = 0
export async function getRules() {
  if (cache && Date.now() - cachedAt < 30_000) return cache
  const s = await Settings.findOne({ key: 'global' }).select('shippingRules shippingFee freeShipAbove').lean()
  cache = { ...cleanRules(s?.shippingRules), shippingFee: s?.shippingFee ?? 59, freeShipAbove: s?.freeShipAbove ?? 999 }
  cachedAt = Date.now()
  return cache
}
export async function saveRules(r) {
  const rules = cleanRules(r)
  await Settings.updateOne({ key: 'global' }, { $set: { shippingRules: rules } }, { upsert: true })
  cache = null
  return rules
}

// Weight of each line (grams per pack) for items { product, sku, size, qty }
export async function lineWeights(items) {
  const map = await costMap(items.map((i) => i.product))
  return items.map((it) => {
    const g = unitWeight(map[String(it.product)], it.sku, it.size)
    return { ...it, grams: g || DEFAULT_GRAMS, guessed: !g }
  })
}

// Full delivery quote for an order. Items need { product, sku, size, qty, name }.
export function quote({ lines, subtotal, pincode, rules }) {
  const grams = lines.reduce((n, l) => n + l.grams * l.qty, 0)
  const kg = Math.ceil(grams / 1000 - 1e-9) || 0
  const zone = zoneOf(pincode)
  const heavyLines = lines.filter((l) => l.grams >= rules.heavyPackKg * 1000)
  const light = grams <= rules.lightMaxKg * 1000
  // No regular surface delivery from Ner (only air at many times the cost):
  // we quote these by phone instead of charging a wrong amount
  const noDelivery = zone === 'quote'
  const shippingFee = noDelivery ? 0 : light
    ? (subtotal >= rules.freeShipAbove ? 0 : rules.shippingFee)
    : weightCharge(kg, zone, rules)
  return {
    weightKg: Math.round(grams / 100) / 10,
    chargedKg: kg,
    zone,
    zoneName: ZONES[zone],
    byWeight: !light,
    noDelivery,
    shippingFee,
    codAdvance: grams > rules.codAdvanceAboveKg * 1000, // COD: delivery paid by UPI first
    heavy: heavyLines.map((l) => ({ name: l.name, size: l.size, qty: l.qty })),
    tooFewHeavy: heavyLines.filter((l) => l.qty < rules.heavyMinQty).map((l) => `${l.name}${l.size ? ` (${l.size})` : ''}`),
  }
}
