import type { CompanyProfile, Invoice, LineItem } from '@/types/billing'
import { formatVoucherNumber, todayISO } from './formatters'

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function createBlankLineItem(overrides: Partial<LineItem> = {}): LineItem {
  return {
    id: createId('li'),
    description: '',
    subtitle: '',
    hsn: '37011010',
    gstRate: 5,
    quantity: 1,
    rate: 0,
    unit: 'PKT',
    ...overrides
  }
}

export function createBlankInvoice(company: CompanyProfile): Invoice {
  const voucherNo = formatVoucherNumber(company.voucherPrefix, company.nextSequence)
  const nowIso = new Date().toISOString()

  return {
    id: createId('inv'),
    documentType: 'TAX INVOICE',
    status: 'draft',
    priceTier: 'wholesale',
    voucherNo,
    date: todayISO(),
    paymentTerms: '100% Against Invoice / Bank Transfer',
    buyerRefNo: voucherNo,
    otherReferences: '',
    dispatchedThrough: '',
    destination: '',
    termsOfDelivery: '',
    buyer: {
      name: '',
      facility: '',
      address: '',
      cityPin: '',
      stateName: company.stateName,
      stateCode: company.stateCode,
      gstin: '',
      idNumber: '',
      contactPerson: '',
      phone: ''
    },
    items: [createBlankLineItem()],
    taxMode: 'auto',
    enableRoundOff: false,
    notes: '',
    createdAt: nowIso,
    updatedAt: nowIso
  }
}

export function duplicateInvoice(source: Invoice, company: CompanyProfile): Invoice {
  const voucherNo = formatVoucherNumber(company.voucherPrefix, company.nextSequence)
  const nowIso = new Date().toISOString()

  return {
    ...JSON.parse(JSON.stringify(source)),
    id: createId('inv'),
    status: 'draft',
    voucherNo,
    buyerRefNo: voucherNo,
    date: todayISO(),
    items: source.items.map((item) => ({ ...item, id: createId('li') })),
    createdAt: nowIso,
    updatedAt: nowIso
  }
}
