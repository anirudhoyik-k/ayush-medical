import { reactive, ref, watch } from 'vue'
import type {
  ActiveTab,
  Buyer,
  CompanyProfile,
  Invoice,
  InvoiceStatus,
  Product
} from '@/types/billing'
import {
  createBackupPayload,
  loadState,
  parseBackupPayload,
  saveState
} from '@/services/storageService'
import {
  createBlankInvoice,
  createId,
  duplicateInvoice
} from '@/domain/invoiceFactory'
import { calculateInvoiceTotals } from '@/domain/taxEngine'

const initial = loadState()

const company = reactive<CompanyProfile>({ ...initial.company })
const buyers = ref<Buyer[]>(initial.buyers)
const products = ref<Product[]>(initial.products)
const invoices = ref<Invoice[]>(initial.invoices)

const activeTab = ref<ActiveTab>('dashboard')
const currentDraft = ref<Invoice>(createBlankInvoice(company))
const isPrintPreviewOpen = ref(false)
const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function persist() {
  saveState({
    schemaVersion: 1,
    company: { ...company },
    buyers: buyers.value,
    products: products.value,
    invoices: invoices.value
  })
}

watch([() => ({ ...company }), buyers, products, invoices], persist, {
  deep: true
})

function notify(msg: string) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 3000)
}

export function useBillingStore() {
  function navigate(tab: ActiveTab) {
    activeTab.value = tab
  }

  function startNewInvoice() {
    currentDraft.value = createBlankInvoice(company)
    activeTab.value = 'editor'
  }

  function openInvoiceForEdit(id: string) {
    const found = invoices.value.find((inv) => inv.id === id)
    if (!found) return
    currentDraft.value = JSON.parse(JSON.stringify(found))
    activeTab.value = 'editor'
  }

  function cloneInvoiceToDraft(id: string) {
    const found = invoices.value.find((inv) => inv.id === id)
    if (!found) return
    currentDraft.value = duplicateInvoice(found, company)
    activeTab.value = 'editor'
    notify(`Duplicated as ${currentDraft.value.voucherNo}`)
  }

  function saveCurrentDraft(statusOverride?: InvoiceStatus) {
    const nowIso = new Date().toISOString()
    const snapshot: Invoice = JSON.parse(JSON.stringify(currentDraft.value))
    snapshot.updatedAt = nowIso
    if (statusOverride) {
      snapshot.status = statusOverride
    }

    const idx = invoices.value.findIndex((i) => i.id === snapshot.id)
    if (idx === -1) {
      snapshot.createdAt = nowIso
      invoices.value.unshift(snapshot)
      company.nextSequence = Math.max(company.nextSequence + 1, 1)
    } else {
      invoices.value[idx] = snapshot
    }

    currentDraft.value = JSON.parse(JSON.stringify(snapshot))
    notify(`Saved ${snapshot.voucherNo} (${snapshot.status})`)
    return snapshot
  }

  function updateInvoiceStatus(id: string, status: InvoiceStatus) {
    const target = invoices.value.find((i) => i.id === id)
    if (!target) return
    target.status = status
    target.updatedAt = new Date().toISOString()
    notify(`Marked ${target.voucherNo} as ${status}`)
  }

  function deleteInvoice(id: string) {
    const target = invoices.value.find((i) => i.id === id)
    invoices.value = invoices.value.filter((i) => i.id !== id)
    if (target) notify(`Deleted ${target.voucherNo}`)
  }

  function saveProduct(product: Omit<Product, 'id'> & { id?: string }) {
    if (product.id) {
      const idx = products.value.findIndex((p) => p.id === product.id)
      if (idx !== -1) {
        products.value[idx] = { ...product, id: product.id }
        notify(`Updated "${product.name}"`)
        return
      }
    }
    products.value.unshift({ ...product, id: createId('prod') })
    notify(`Added "${product.name}" to catalog`)
  }

  function deleteProduct(id: string) {
    products.value = products.value.filter((p) => p.id !== id)
    notify('Removed product from catalog')
  }

  function saveBuyer(buyer: Omit<Buyer, 'id'> & { id?: string }) {
    if (buyer.id) {
      const idx = buyers.value.findIndex((b) => b.id === buyer.id)
      if (idx !== -1) {
        buyers.value[idx] = { ...buyer, id: buyer.id }
        notify(`Updated buyer "${buyer.name}"`)
        return
      }
    }
    buyers.value.unshift({ ...buyer, id: createId('buyer') })
    notify(`Added buyer "${buyer.name}"`)
  }

  function deleteBuyer(id: string) {
    buyers.value = buyers.value.filter((b) => b.id !== id)
    notify('Removed buyer from directory')
  }

  function updateCompany(next: Partial<CompanyProfile>) {
    Object.assign(company, next)
    notify('Company profile saved')
  }

  function exportBackupJson(): string {
    const payload = createBackupPayload({
      schemaVersion: 1,
      company: { ...company },
      buyers: buyers.value,
      products: products.value,
      invoices: invoices.value
    })
    return JSON.stringify(payload, null, 2)
  }

  function importBackupJson(jsonText: string) {
    const payload = parseBackupPayload(jsonText)
    Object.assign(company, payload.company)
    buyers.value = payload.buyers
    products.value = payload.products
    invoices.value = payload.invoices
    currentDraft.value = createBlankInvoice(company)
    notify('Backup restored successfully')
  }

  function computeTotals(invoice: Invoice) {
    return calculateInvoiceTotals(invoice, company.stateCode)
  }

  function openPrintPreview(invoice?: Invoice) {
    if (invoice) {
      currentDraft.value = JSON.parse(JSON.stringify(invoice))
    }
    isPrintPreviewOpen.value = true
  }

  function closePrintPreview() {
    isPrintPreviewOpen.value = false
  }

  return {
    company,
    buyers,
    products,
    invoices,
    activeTab,
    currentDraft,
    isPrintPreviewOpen,
    toastMessage,
    navigate,
    notify,
    startNewInvoice,
    openInvoiceForEdit,
    cloneInvoiceToDraft,
    saveCurrentDraft,
    updateInvoiceStatus,
    deleteInvoice,
    saveProduct,
    deleteProduct,
    saveBuyer,
    deleteBuyer,
    updateCompany,
    exportBackupJson,
    importBackupJson,
    computeTotals,
    openPrintPreview,
    closePrintPreview
  }
}
