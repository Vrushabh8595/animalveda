import { create } from 'zustand'
import { api } from '@/lib/api'
import { OFFERS } from '@/lib/format'

// The ONE offer the customer picked for this order, shared by the cart and
// checkout (kept for this browser tab). Nothing is applied until the customer
// picks an offer, so they see what they save. Choices:
//   '':       nothing picked yet (no discount)
//   everyday: 10% off every order (no code needed)
//   first:    NewAnimalVeda, 12% off the first order
//   reward:   my referral reward, 15% off
//   friend:   a friend's referral code from a share link, 15% off the first order
//   code:     a code the customer typed
// The server checks the choice (validate) and again when the order is placed.
export const FIRST_ORDER_CODE = 'NewAnimalVeda'
const KEY = 'animalveda-offer'
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') || {} } catch { return {} } }
const save = (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)) } catch { /* ignore */ } }
let seq = 0
export const EVERYDAY_OFFER = { code: 'Everyday offer', percent: OFFERS.everyday, label: `${OFFERS.everyday}% off every order`, kind: 'everyday' }
const start = load()

export const useOffer = create((set, get) => ({
  choice: start.choice || '',
  code: start.code || '',
  coupon: start.choice === 'everyday' ? EVERYDAY_OFFER : null, // the applied offer (null = none yet)
  error: '',
  busy: false,
  pick: (choice, code = '') => { save({ choice, code }); seq++; set({ choice, code, coupon: choice === 'everyday' ? EVERYDAY_OFFER : null, error: '', busy: false }) },
  reset: () => { save({ choice: '', code: '' }); seq++; set({ choice: '', code: '', coupon: null, error: '', busy: false }) },
  // Ask the server whether the picked offer works for this customer
  validate: async ({ subtotal, email, phone } = {}) => {
    const { choice, code } = get()
    if (!choice) { set({ coupon: null, error: '', busy: false }); return true }
    if (choice === 'everyday') { set({ coupon: EVERYDAY_OFFER, error: '', busy: false }); return true }
    const body = choice === 'reward' ? { useReward: true } : { code: choice === 'first' ? FIRST_ORDER_CODE : code }
    const mine = ++seq
    set({ busy: true, error: '' })
    try {
      const r = await api.post('/store/coupon', { ...body, subtotal, ...(email ? { email } : {}), ...(phone ? { phone } : {}) })
      if (mine === seq) set({ coupon: r.coupon, busy: false })
      return true
    } catch (e) {
      if (mine === seq) {
        save({ choice: '', code: '' })
        set({ choice: '', code: '', coupon: null, busy: false, error: `${e.message || 'This offer can’t be used.'} Please pick another offer, like ${OFFERS.everyday}% off every order.` })
      }
      return false
    }
  },
}))

// The options the dropdown lists for this customer
export function offerOptions({ credits = 0, friendCode = '', typed = '' } = {}) {
  return [
    { value: '', label: 'Select an offer to save', percent: 0 },
    { value: 'everyday', label: `${OFFERS.everyday}% off · every order`, percent: OFFERS.everyday },
    { value: 'first', label: `${OFFERS.firstOrder}% off · ${FIRST_ORDER_CODE}`, percent: OFFERS.firstOrder },
    ...(credits > 0 ? [{ value: 'reward', label: `${OFFERS.reward}% off · my reward (${credits})`, percent: OFFERS.reward }] : []),
    ...(friendCode ? [{ value: 'friend', label: `${OFFERS.referral}% off · ${friendCode}`, percent: OFFERS.referral }] : []),
    ...(typed ? [{ value: 'code', label: `Code ${typed}`, percent: null }] : []),
    { value: 'enter', label: 'Enter another code…', percent: null },
  ]
}
