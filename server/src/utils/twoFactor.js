import { User } from '../models/index.js'
import { checkCode, decrypt, findBackup } from './totp.js'

// Emergency switch: set ADMIN_2FA_OFF=true on the server (Render → Environment)
// only if every authenticator device AND every backup code is lost. Remove it again
// straight after signing in and setting up a new authenticator.
export const twoFactorSwitchedOff = () => process.env.ADMIN_2FA_OFF === 'true'

/**
 * Check a 6-digit authenticator code or a one-time backup code for this user.
 * A code that works is used up (the same code can't be used twice).
 * Returns 'code', 'backup' or null.
 */
export async function verifySecondFactor(userId, code) {
  const u = await User.findById(userId).select('+totpSecret +totpLastStep +totpBackup')
  if (!u?.totpEnabled) return null
  const secret = decrypt(u.totpSecret)
  if (secret) {
    const step = checkCode(secret, code, u.totpLastStep ?? -1)
    // Save the step only if no other request used it first
    if (step >= 0) {
      const r = await User.updateOne({ _id: u._id, $or: [{ totpLastStep: { $lt: step } }, { totpLastStep: { $exists: false } }] }, { $set: { totpLastStep: step } })
      if (r.modifiedCount === 1) return 'code'
      return null
    }
  }
  const i = findBackup(u.totpBackup || [], code)
  if (i >= 0) {
    const r = await User.updateOne({ _id: u._id, totpBackup: u.totpBackup[i] }, { $pull: { totpBackup: u.totpBackup[i] } })
    if (r.modifiedCount === 1) return 'backup'
  }
  return null
}
