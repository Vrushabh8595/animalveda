export const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

export const discountPct = (price, mrp) =>
  mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0

export const orderNo = () =>
  'ORD' + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10)

export const SHIPPING_FEE = 59
export const FREE_SHIP_ABOVE = 999
export const COD_FEE = 49

// Business UPI id — payments go to this UPI. The checkout QR encodes the exact
// order amount, so scanning it in any UPI app pre-fills the total.
// Offers: exactly ONE per order. A code or reward replaces the everyday offer,
// never adds to it. The server (server/src/utils/coupons.js) has the same numbers
// and is what really decides the discount.
export const OFFERS = { everyday: 10, firstOrder: 12, referral: 15, reward: 15 }

export const UPI = { id: '7620377278@jupiteraxis', payee: 'Vrushabh Yogesh Gulhane' }

export const upiParams = ({ amount, note }) =>
  `pa=${UPI.id}&pn=${encodeURIComponent(UPI.payee)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`

export const upiLink = ({ amount, note }) => `upi://pay?${upiParams({ amount, note })}`

export const STATUS_FLOW = [
  'Pending Verification',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
]
