import type { BackupPayload, Buyer, CompanyProfile, Invoice, Product } from '@/types/billing'
import { DEFAULT_COMPANY, SEED_BUYERS, SEED_INVOICES, SEED_PRODUCTS } from '@/data/seedData'

const STORAGE_KEY = 'medfilm_billing_state_v1'
export const CURRENT_SCHEMA_VERSION = 1

export interface PersistedState {
  schemaVersion: number
  company: CompanyProfile
  buyers: Buyer[]
  products: Product[]
  invoices: Invoice[]
}

export function getDefaultState(): PersistedState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    company: { ...DEFAULT_COMPANY },
    buyers: SEED_BUYERS.map((b) => ({ ...b })),
    products: SEED_PRODUCTS.map((p) => ({ ...p })),
    invoices: SEED_INVOICES.map((i) => ({ ...i }))
  }
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getDefaultState()
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    if (!parsed || typeof parsed !== 'object') return getDefaultState()

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      company: { ...DEFAULT_COMPANY, ...(parsed.company ?? {}) },
      buyers: Array.isArray(parsed.buyers) ? parsed.buyers : getDefaultState().buyers,
      products: Array.isArray(parsed.products) ? parsed.products : getDefaultState().products,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : []
    }
  } catch {
    return getDefaultState()
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore quota errors gracefully; user will see toast when explicitly exporting
  }
}

export function createBackupPayload(state: PersistedState): BackupPayload {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    company: state.company,
    buyers: state.buyers,
    products: state.products,
    invoices: state.invoices
  }
}

export function parseBackupPayload(jsonText: string): BackupPayload {
  const parsed = JSON.parse(jsonText) as Partial<BackupPayload>
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.')
  }
  if (!parsed.company || typeof parsed.company.name !== 'string') {
    throw new Error('Backup file is missing company profile data.')
  }
  if (!Array.isArray(parsed.buyers) || !Array.isArray(parsed.products) || !Array.isArray(parsed.invoices)) {
    throw new Error('Backup file is missing buyers, products, or invoices arrays.')
  }
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    company: { ...DEFAULT_COMPANY, ...parsed.company },
    buyers: parsed.buyers,
    products: parsed.products,
    invoices: parsed.invoices
  }
}
