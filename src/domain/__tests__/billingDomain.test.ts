import { describe, it, expect } from 'vitest'
import { amountToIndianWords } from '../amountInWords'
import { calculateInvoiceTotals, resolveTaxType } from '../taxEngine'
import { formatINR, formatInvoiceDate, formatVoucherNumber } from '../formatters'

describe('amountToIndianWords', () => {
  it('converts zero accurately', () => {
    expect(amountToIndianWords(0)).toBe('Indian Rupees Zero Only')
  })

  it('converts thousands and hundreds in Indian format', () => {
    expect(amountToIndianWords(12180)).toBe(
      'Indian Rupees Twelve Thousand One Hundred Eighty Only'
    )
  })

  it('converts lakhs and crores accurately', () => {
    expect(amountToIndianWords(1254300)).toBe(
      'Indian Rupees Twelve Lakh Fifty Four Thousand Three Hundred Only'
    )
    expect(amountToIndianWords(20500000)).toBe(
      'Indian Rupees Two Crore Five Lakh Only'
    )
  })

  it('includes paise when present', () => {
    expect(amountToIndianWords(450.75)).toBe(
      'Indian Rupees Four Hundred Fifty and Seventy Five Paise Only'
    )
  })
})

describe('taxEngine', () => {
  const baseBuyer = {
    name: 'City Diagnostic Centre',
    facility: 'Radiology Dept',
    address: 'MG Road',
    cityPin: '400001',
    stateName: 'Maharashtra',
    stateCode: '27',
    gstin: '',
    idNumber: '',
    contactPerson: 'Dr. Mehta',
    phone: '9000000000'
  }

  it('auto-selects IGST when seller and buyer state codes differ', () => {
    expect(resolveTaxType('auto', '23', '27')).toBe('igst')
  })

  it('auto-selects CGST + SGST when seller and buyer state codes match', () => {
    expect(resolveTaxType('auto', '27', '27')).toBe('cgst_sgst')
  })

  it('calculates IGST totals accurately', () => {
    const totals = calculateInvoiceTotals(
      {
        taxMode: 'auto',
        enableRoundOff: false,
        buyer: baseBuyer,
        items: [
          {
            id: '1',
            description: 'Medical X-Ray Film 8x10',
            subtitle: '',
            hsn: '37011010',
            gstRate: 5,
            quantity: 10,
            rate: 600,
            unit: 'PKT'
          }
        ]
      },
      '23'
    )
    expect(totals.appliedTaxType).toBe('igst')
    expect(totals.subtotal).toBe(6000)
    expect(totals.igstTotal).toBe(300)
    expect(totals.grandTotal).toBe(6300)
    expect(totals.uniformUnit).toBe('PKT')
  })

  it('splits GST evenly into CGST and SGST for intra-state orders', () => {
    const totals = calculateInvoiceTotals(
      {
        taxMode: 'auto',
        enableRoundOff: false,
        buyer: baseBuyer,
        items: [
          {
            id: '1',
            description: 'Developer Chemical',
            subtitle: '',
            hsn: '37079010',
            gstRate: 12,
            quantity: 2,
            rate: 1000,
            unit: 'CAN'
          }
        ]
      },
      '27'
    )
    expect(totals.appliedTaxType).toBe('cgst_sgst')
    expect(totals.cgstTotal).toBe(120)
    expect(totals.sgstTotal).toBe(120)
    expect(totals.taxTotal).toBe(240)
    expect(totals.grandTotal).toBe(2240)
  })

  it('applies round off when enabled', () => {
    const totals = calculateInvoiceTotals(
      {
        taxMode: 'igst',
        enableRoundOff: true,
        buyer: baseBuyer,
        items: [
          {
            id: '1',
            description: 'Test Film',
            subtitle: '',
            hsn: '37011010',
            gstRate: 5,
            quantity: 1,
            rate: 105.5,
            unit: 'PKT'
          }
        ]
      },
      '23'
    )
    expect(totals.subtotal).toBe(105.5)
    expect(totals.igstTotal).toBe(5.28)
    expect(totals.roundOff).toBe(0.22)
    expect(totals.grandTotal).toBe(111)
  })
})

describe('formatters', () => {
  it('formats INR amounts with Indian grouping', () => {
    expect(formatINR(1254300.5, true)).toBe('₹ 12,54,300.50')
  })

  it('formats ISO dates as D-MMM-YY', () => {
    expect(formatInvoiceDate('2026-12-29')).toBe('29-Dec-26')
  })

  it('pads voucher numbers cleanly', () => {
    expect(formatVoucherNumber('MF/INV/', 7)).toBe('MF/INV/0007')
  })
})
