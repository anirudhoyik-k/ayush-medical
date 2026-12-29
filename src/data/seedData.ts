import type { Buyer, CompanyProfile, Invoice, Product } from '@/types/billing'

/**
 * Clean default business profile strictly for MEDFILM DISTRIBUTOR.
 * NO data copied from any external sample slip. Update GSTIN, PAN, address,
 * and bank details in the Settings tab before issuing live tax invoices.
 */
export const DEFAULT_COMPANY: CompanyProfile = {
  name: 'MEDFILM DISTRIBUTOR',
  tagline: 'X-Ray Film & Medical Imaging Supplies',
  subTagline: 'Wholesale & Retail Supplier',
  addressLine1: 'Update business street address in Settings',
  addressLine2: 'City, State - PIN Code',
  branchLine: '',
  gstin: 'UNREGISTERED / UPDATE IN SETTINGS',
  pan: 'UPDATE IN SETTINGS',
  stateName: 'Madhya Pradesh',
  stateCode: '23',
  email: 'billing@medfilmdistributor.in',
  phone: '+91 00000 00000',
  bankAccountHolder: 'MEDFILM DISTRIBUTOR',
  bankName: 'Enter Bank Name in Settings',
  bankAccountNo: 'Enter Account Number',
  bankBranchAndIfsc: 'Branch Name & IFSC Code',
  declaration:
    'We declare that this document shows the actual price of the medical imaging supplies described and that all particulars are true and correct.',
  voucherPrefix: 'MF/INV/',
  nextSequence: 1001,
  logoDataUrl: null,
  signatureDataUrl: null
}

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod_xray_8x10',
    name: 'Medical X-Ray Film — 8 × 10 Inch',
    subtitle: 'Green/Blue Sensitive Diagnostic Film · Pack of 100 Sheets',
    hsn: '37011010',
    gstRate: 5,
    unit: 'PKT',
    wholesaleRate: 560,
    retailRate: 640,
    category: 'X-Ray Films'
  },
  {
    id: 'prod_xray_10x12',
    name: 'Medical X-Ray Film — 10 × 12 Inch',
    subtitle: 'High-Contrast Radiographic Film · Pack of 100 Sheets',
    hsn: '37011010',
    gstRate: 5,
    unit: 'PKT',
    wholesaleRate: 840,
    retailRate: 950,
    category: 'X-Ray Films'
  },
  {
    id: 'prod_xray_14x17',
    name: 'Medical X-Ray Film — 14 × 17 Inch',
    subtitle: 'General Radiography Film · Pack of 100 Sheets',
    hsn: '37011010',
    gstRate: 5,
    unit: 'PKT',
    wholesaleRate: 1620,
    retailRate: 1850,
    category: 'X-Ray Films'
  },
  {
    id: 'prod_dry_laser_8x10',
    name: 'Dry Thermal Laser Imaging Film — 8 × 10 Inch',
    subtitle: 'Digital CR/DR Printer Film · Box of 100 Sheets',
    hsn: '37011090',
    gstRate: 12,
    unit: 'BOX',
    wholesaleRate: 2150,
    retailRate: 2450,
    category: 'Digital Imaging'
  },
  {
    id: 'prod_dev_chem',
    name: 'X-Ray Film Developer Concentrate',
    subtitle: 'Liquid Processing Solution · 5 Litre Can',
    hsn: '37079010',
    gstRate: 12,
    unit: 'CAN',
    wholesaleRate: 680,
    retailRate: 780,
    category: 'Processing Chemicals'
  },
  {
    id: 'prod_fixer_chem',
    name: 'X-Ray Film Fixer Concentrate',
    subtitle: 'Rapid Clearing & Hardening Solution · 5 Litre Can',
    hsn: '37079010',
    gstRate: 12,
    unit: 'CAN',
    wholesaleRate: 610,
    retailRate: 710,
    category: 'Processing Chemicals'
  },
  {
    id: 'prod_lead_apron',
    name: 'Radiation Protection Lead Apron (0.5mm Pb)',
    subtitle: 'Front Wrap Ergonomic Radiology Apron · Standard Size',
    hsn: '90229090',
    gstRate: 12,
    unit: 'PCS',
    wholesaleRate: 3800,
    retailRate: 4400,
    category: 'Protective Gear'
  }
]

export const SEED_BUYERS: Buyer[] = [
  {
    id: 'buyer_sample_1',
    name: 'Sample Diagnostic & Imaging Centre',
    facility: 'Radiology Department (Sample — Edit or Replace)',
    address: 'Station Road, Medical Enclave',
    cityPin: 'Bhopal - 462001',
    stateName: 'Madhya Pradesh',
    stateCode: '23',
    gstin: '',
    idNumber: '',
    contactPerson: 'Dr. Purchase Desk',
    phone: '',
    defaultTier: 'wholesale'
  }
]

export const SEED_INVOICES: Invoice[] = []
