export type DocumentType =
  | 'TAX INVOICE'
  | 'SALES ORDER'
  | 'PROFORMA INVOICE'
  | 'QUOTATION'

export type PriceTier = 'wholesale' | 'retail'

export type TaxMode = 'auto' | 'igst' | 'cgst_sgst' | 'none'

export type InvoiceStatus = 'draft' | 'issued' | 'paid'

export type ActiveTab =
  | 'dashboard'
  | 'editor'
  | 'invoices'
  | 'catalog'
  | 'buyers'
  | 'settings'

export interface IndianState {
  code: string
  name: string
}

export interface CompanyProfile {
  name: string
  tagline: string
  subTagline: string
  addressLine1: string
  addressLine2: string
  branchLine: string
  gstin: string
  pan: string
  stateName: string
  stateCode: string
  email: string
  phone: string
  bankAccountHolder: string
  bankName: string
  bankAccountNo: string
  bankBranchAndIfsc: string
  declaration: string
  voucherPrefix: string
  nextSequence: number
  logoDataUrl: string | null
  signatureDataUrl: string | null
}

export interface Buyer {
  id: string
  name: string
  facility: string
  address: string
  cityPin: string
  stateName: string
  stateCode: string
  gstin: string
  idNumber: string
  contactPerson: string
  phone: string
  defaultTier: PriceTier
}

export interface Product {
  id: string
  name: string
  subtitle: string
  hsn: string
  gstRate: number
  unit: string
  wholesaleRate: number
  retailRate: number
  category: string
}

export interface LineItem {
  id: string
  productId?: string
  description: string
  subtitle: string
  hsn: string
  gstRate: number
  quantity: number
  rate: number
  unit: string
}

export interface Invoice {
  id: string
  documentType: DocumentType
  status: InvoiceStatus
  priceTier: PriceTier
  voucherNo: string
  date: string // ISO YYYY-MM-DD
  paymentTerms: string
  buyerRefNo: string
  otherReferences: string
  dispatchedThrough: string
  destination: string
  termsOfDelivery: string
  buyer: Omit<Buyer, 'id' | 'defaultTier'> & { id?: string }
  items: LineItem[]
  taxMode: TaxMode
  enableRoundOff: boolean
  notes: string
  createdAt: string
  updatedAt: string
}

export interface TaxBreakdownItem {
  label: string
  rate: number
  amount: number
}

export interface InvoiceTotals {
  subtotal: number
  appliedTaxType: 'igst' | 'cgst_sgst' | 'none'
  igstTotal: number
  cgstTotal: number
  sgstTotal: number
  taxTotal: number
  taxRows: TaxBreakdownItem[]
  roundOff: number
  grandTotal: number
  totalQuantity: number
  uniformUnit: string | null
}

export interface BackupPayload {
  schemaVersion: number
  exportedAt: string
  company: CompanyProfile
  buyers: Buyer[]
  products: Product[]
  invoices: Invoice[]
}
