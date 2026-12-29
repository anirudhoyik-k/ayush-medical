const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

export function formatINR(amount: number, withSymbol = false): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe)
  return withSymbol ? `₹ ${formatted}` : formatted
}

export function formatQty(qty: number): string {
  const safe = Number.isFinite(qty) ? qty : 0
  return safe.toFixed(2)
}

/**
 * Formats ISO date (YYYY-MM-DD) as classic invoice date e.g. "29-Dec-26"
 */
export function formatInvoiceDate(isoDate: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = parts[0].slice(-2)
  const monthIdx = parseInt(parts[1], 10) - 1
  const day = parseInt(parts[2], 10)
  if (Number.isNaN(monthIdx) || Number.isNaN(day) || monthIdx < 0 || monthIdx > 11) {
    return isoDate
  }
  return `${day}-${MONTHS_SHORT[monthIdx]}-${year}`
}

export function formatVoucherNumber(prefix: string, seq: number): string {
  const cleanPrefix = prefix.trim() || 'MF/INV/'
  const padded = String(Math.max(1, Math.floor(seq))).padStart(4, '0')
  return `${cleanPrefix}${padded}`
}

export function todayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
