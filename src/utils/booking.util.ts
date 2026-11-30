const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const SUFFIX_LENGTH = 5

/**
 * Generate a unique booking reference number.
 *
 * Format: GAD-YYYYMMDD-XXXXX
 *  - GAD   : GlobeAdmit prefix
 *  - YYYYMMDD : UTC date the number was generated
 *  - XXXXX : 5 random uppercase alphanumeric characters
 *
 * Example: GAD-20260529-K3T9Z
 */
export const generateBookingNumber = (): string => {
  const now = new Date()

  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  const datePart = `${year}${month}${day}`

  let suffix = ''
  for (let i = 0; i < SUFFIX_LENGTH; i++) {
    suffix += ALPHANUMERIC.charAt(Math.floor(Math.random() * ALPHANUMERIC.length))
  }

  return `GAD-${datePart}-${suffix}`
}
