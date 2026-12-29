import type { Invoice, InvoiceTotals, TaxBreakdownItem, TaxMode } from '@/types/billing'

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function resolveTaxType(
  taxMode: TaxMode,
  sellerStateCode: string,
  buyerStateCode: string
): 'igst' | 'cgst_sgst' | 'none' {
  if (taxMode === 'none') return 'none'
  if (taxMode === 'igst') return 'igst'
  if (taxMode === 'cgst_sgst') return 'cgst_sgst'

  const seller = sellerStateCode.trim()
  const buyer = buyerStateCode.trim()
  if (seller && buyer && seller === buyer) {
    return 'cgst_sgst'
  }
  return 'igst'
}

export function lineAmount(quantity: number, rate: number): number {
  const q = Number.isFinite(quantity) ? Math.max(0, quantity) : 0
  const r = Number.isFinite(rate) ? Math.max(0, rate) : 0
  return round2(q * r)
}

export function calculateInvoiceTotals(
  invoice: Pick<Invoice, 'items' | 'taxMode' | 'enableRoundOff' | 'buyer'>,
  sellerStateCode: string
): InvoiceTotals {
  const appliedTaxType = resolveTaxType(
    invoice.taxMode,
    sellerStateCode,
    invoice.buyer.stateCode
  )

  let subtotal = 0
  let totalQuantity = 0
  const units = new Set<string>()

  // Group taxable amounts by GST rate for clean Tally-style rows
  const rateBuckets = new Map<number, number>()

  for (const item of invoice.items) {
    const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0
    const amt = lineAmount(qty, item.rate)
    subtotal = round2(subtotal + amt)
    totalQuantity = round2(totalQuantity + qty)

    const unit = item.unit.trim().toUpperCase()
    if (unit) units.add(unit)

    const gstRate = Number.isFinite(item.gstRate) ? Math.max(0, item.gstRate) : 0
    if (gstRate > 0 && amt > 0) {
      rateBuckets.set(gstRate, round2((rateBuckets.get(gstRate) ?? 0) + amt))
    }
  }

  let igstTotal = 0
  let cgstTotal = 0
  let sgstTotal = 0
  const taxRows: TaxBreakdownItem[] = []

  const sortedRates = Array.from(rateBuckets.keys()).sort((a, b) => a - b)

  if (appliedTaxType === 'igst') {
    for (const rate of sortedRates) {
      const taxable = rateBuckets.get(rate) ?? 0
      const tax = round2((taxable * rate) / 100)
      igstTotal = round2(igstTotal + tax)
      taxRows.push({
        label: sortedRates.length > 1 ? `IGST @ ${rate}%` : 'IGST (TAX)',
        rate,
        amount: tax
      })
    }
  } else if (appliedTaxType === 'cgst_sgst') {
    for (const rate of sortedRates) {
      const taxable = rateBuckets.get(rate) ?? 0
      const halfRate = round2(rate / 2)
      const cgst = round2((taxable * halfRate) / 100)
      const sgst = round2((taxable * halfRate) / 100)
      cgstTotal = round2(cgstTotal + cgst)
      sgstTotal = round2(sgstTotal + sgst)
      taxRows.push({
        label: sortedRates.length > 1 ? `CGST @ ${halfRate}%` : 'CGST',
        rate: halfRate,
        amount: cgst
      })
      taxRows.push({
        label: sortedRates.length > 1 ? `SGST @ ${halfRate}%` : 'SGST',
        rate: halfRate,
        amount: sgst
      })
    }
  }

  const taxTotal = round2(igstTotal + cgstTotal + sgstTotal)
  const rawGrandTotal = round2(subtotal + taxTotal)
  const roundOff = invoice.enableRoundOff ? round2(Math.round(rawGrandTotal) - rawGrandTotal) : 0
  const grandTotal = round2(rawGrandTotal + roundOff)

  return {
    subtotal,
    appliedTaxType,
    igstTotal,
    cgstTotal,
    sgstTotal,
    taxTotal,
    taxRows,
    roundOff,
    grandTotal,
    totalQuantity,
    uniformUnit: units.size === 1 ? Array.from(units)[0] : null
  }
}
