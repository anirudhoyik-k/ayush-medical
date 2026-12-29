<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useBillingStore } from '@/composables/useBillingStore'
import { INDIAN_STATES } from '@/data/indianStates'
import { createBlankLineItem } from '@/domain/invoiceFactory'
import { calculateInvoiceTotals, lineAmount } from '@/domain/taxEngine'
import { formatINR } from '@/domain/formatters'

import NumberTicker from '@/components/ui/NumberTicker.vue'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect.vue'
import BillSheetPrint from '@/components/billing/BillSheetPrint.vue'
import PrintPreviewModal from '@/components/billing/PrintPreviewModal.vue'
import ToastBanner from '@/components/shared/ToastBanner.vue'

import {
  Printer,
  Eye,
  RotateCcw,
  Plus,
  Trash2,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Upload
} from 'lucide-vue-next'

const store = useBillingStore()
const invoice = computed(() => store.currentDraft.value)
const company = store.company

const showSellerPanel = ref(false)
const showBankPanel = ref(false)
const previewZoom = ref(0.6)
const userAdjustedZoom = ref(false)

function computeResponsiveZoom() {
  if (typeof window === 'undefined') return 0.6
  const w = window.innerWidth
  if (w >= 1280) return 0.6
  // A4 width is ~794px; leave comfortable mat padding
  const available = Math.max(260, w - 56)
  return Math.max(0.32, Math.min(0.82, Math.floor((available / 794) * 100) / 100))
}

function handleResize() {
  if (!userAdjustedZoom.value) {
    previewZoom.value = computeResponsiveZoom()
  }
}

onMounted(() => {
  previewZoom.value = computeResponsiveZoom()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
})

const docTypeOptions: SelectOption[] = [
  { value: 'TAX INVOICE', label: 'Tax invoice' },
  { value: 'SALES ORDER', label: 'Sales order' },
  { value: 'PROFORMA INVOICE', label: 'Proforma invoice' },
  { value: 'QUOTATION', label: 'Quotation' }
]

const taxModeOptions: SelectOption[] = [
  { value: 'auto', label: 'Auto by state code' },
  { value: 'igst', label: 'IGST (inter-state)' },
  { value: 'cgst_sgst', label: 'CGST + SGST (intra-state)' },
  { value: 'none', label: 'No tax / exempt' }
]

const gstRateOptions: SelectOption[] = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
  { value: 28, label: '28%' }
]

const stateOptions = computed<SelectOption[]>(() =>
  INDIAN_STATES.map((st) => ({
    value: st.code,
    label: `${st.code} · ${st.name}`
  }))
)

const presetProductOptions = computed<SelectOption[]>(() =>
  store.products.value.map((p) => ({
    value: p.id,
    label: p.name,
    sublabel: `HSN ${p.hsn} · ${p.gstRate}% GST · ₹${
      invoice.value.priceTier === 'wholesale' ? p.wholesaleRate : p.retailRate
    }/${p.unit}`
  }))
)

const quickPickId = ref('')

const totals = computed(() =>
  calculateInvoiceTotals(invoice.value, company.stateCode)
)

const taxLabel = computed(() => {
  if (totals.value.appliedTaxType === 'igst') return 'IGST'
  if (totals.value.appliedTaxType === 'cgst_sgst') return 'CGST + SGST'
  return 'Exempt'
})

function zoomIn() {
  userAdjustedZoom.value = true
  previewZoom.value = Math.min(1, Math.round((previewZoom.value + 0.08) * 100) / 100)
}

function zoomOut() {
  userAdjustedZoom.value = true
  previewZoom.value = Math.max(0.32, Math.round((previewZoom.value - 0.08) * 100) / 100)
}

function onSellerStateChange(code: string | number) {
  const st = INDIAN_STATES.find((s) => s.code === String(code))
  if (st) {
    company.stateCode = st.code
    company.stateName = st.name
  }
}

function onBuyerStateChange(code: string | number) {
  const st = INDIAN_STATES.find((s) => s.code === String(code))
  if (st) {
    invoice.value.buyer.stateCode = st.code
    invoice.value.buyer.stateName = st.name
  }
}

function handleImageUpload(e: Event, field: 'logoDataUrl' | 'signatureDataUrl') {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 1024 * 1024 * 1.5) {
    store.notify('Keep image under 1.5 MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    company[field] = String(reader.result)
    store.notify(field === 'logoDataUrl' ? 'Logo added' : 'Signature added')
  }
  reader.readAsDataURL(file)
}

function addBlankItem() {
  invoice.value.items.push(createBlankLineItem())
}

function addFromPreset(prodId: string | number) {
  const prod = store.products.value.find((p) => p.id === String(prodId))
  if (!prod) return
  const rate =
    invoice.value.priceTier === 'wholesale' ? prod.wholesaleRate : prod.retailRate
  const item = createBlankLineItem({
    productId: prod.id,
    description: prod.name,
    subtitle: prod.subtitle,
    hsn: prod.hsn,
    gstRate: prod.gstRate,
    quantity: 1,
    rate,
    unit: prod.unit
  })
  if (
    invoice.value.items.length === 1 &&
    !invoice.value.items[0].description.trim() &&
    invoice.value.items[0].rate === 0
  ) {
    invoice.value.items[0] = item
  } else {
    invoice.value.items.push(item)
  }
  quickPickId.value = ''
}

function removeItem(idx: number) {
  if (invoice.value.items.length <= 1) {
    invoice.value.items[0] = createBlankLineItem()
    return
  }
  invoice.value.items.splice(idx, 1)
}

function switchPriceTier(tier: 'wholesale' | 'retail') {
  invoice.value.priceTier = tier
  for (const item of invoice.value.items) {
    if (!item.productId) continue
    const prod = store.products.value.find((p) => p.id === item.productId)
    if (prod) {
      item.rate = tier === 'wholesale' ? prod.wholesaleRate : prod.retailRate
    }
  }
}

function resetBill() {
  company.nextSequence = Math.max(company.nextSequence + 1, 1)
  store.startNewInvoice()
  store.notify(`New bill ${invoice.value.voucherNo}`)
}

function printNow() {
  requestAnimationFrame(() => {
    window.print()
  })
}
</script>

<template>
  <!-- Single-Page Print Studio (hidden during print) -->
  <div class="no-print min-h-screen flex flex-col bg-[#F5F6F7] text-[#111827] animate-studio-in">
    <!-- Quiet Solid Header -->
    <header class="sticky top-0 z-30 border-b border-black/[0.08] bg-white pt-[env(safe-area-inset-top)]">
      <div class="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 py-3">
        <!-- Wordmark -->
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#111827] text-white text-[12px] font-semibold tracking-tight">
            MF
          </div>
          <div class="min-w-0">
            <h1 class="text-[14px] sm:text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#111827] truncate">
              {{ company.name }}
            </h1>
            <p class="text-[11px] sm:text-[12px] text-[#6B7280] leading-tight truncate">
              {{ company.tagline }}
            </p>
          </div>
        </div>

        <!-- Quiet Total & Actions -->
        <div class="flex items-center gap-2 shrink-0">
          <div class="hidden md:flex items-center gap-3 pr-3 mr-1 border-r border-black/10 text-[13px] tabular-nums">
            <span class="flex items-center gap-1.5 text-[#4B5563]">
              <span class="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
              {{ taxLabel }}
            </span>
            <span class="font-semibold text-[#111827]">
              <NumberTicker :value="totals.grandTotal" prefix="₹ " :decimals="2" :duration="360" indian-format />
            </span>
          </div>

          <button type="button" class="mf-btn-secondary py-1.5 px-2.5 sm:px-3.5 min-h-[38px]" aria-label="New bill" @click="resetBill">
            <RotateCcw class="h-4 w-4 text-[#6B7280]" :stroke-width="1.5" />
            <span class="hidden sm:inline">New bill</span>
          </button>

          <button type="button" class="hidden xl:inline-flex mf-btn-secondary py-1.5 min-h-[38px]" @click="store.openPrintPreview()">
            <Eye class="h-4 w-4 text-[#6B7280]" :stroke-width="1.5" />
            <span>Preview</span>
          </button>

          <button type="button" class="hidden xl:inline-flex mf-btn-primary py-1.5 min-h-[38px]" @click="printNow">
            <Printer class="h-4 w-4" :stroke-width="1.5" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Split Studio -->
    <main class="mx-auto w-full max-w-[1600px] flex-1 px-3.5 sm:px-6 pt-4 sm:pt-6 pb-28 xl:pb-6">
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(520px,1fr)_548px] gap-4 sm:gap-6 items-start">
        <!-- LEFT: Form Column -->
        <div class="space-y-4">
          <!-- 1. Bill Details -->
          <section class="mf-card p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-[14px] font-semibold tracking-[-0.01em] text-[#111827]">
                Bill details
              </h2>

              <div class="inline-flex rounded-lg border border-black/10 bg-[#F5F6F7] p-0.5">
                <button
                  type="button"
                  class="rounded-md px-3 py-1 text-[12px] font-medium transition-colors duration-150"
                  :class="
                    invoice.priceTier === 'wholesale'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  "
                  @click="switchPriceTier('wholesale')"
                >
                  Wholesale
                </button>
                <button
                  type="button"
                  class="rounded-md px-3 py-1 text-[12px] font-medium transition-colors duration-150"
                  :class="
                    invoice.priceTier === 'retail'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  "
                  @click="switchPriceTier('retail')"
                >
                  Retail
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="mf-label">Document type</label>
                <CustomSelect
                  v-model="invoice.documentType"
                  :options="docTypeOptions"
                />
              </div>
              <div>
                <label class="mf-label">Voucher no.</label>
                <input v-model="invoice.voucherNo" type="text" class="mf-input tabular-nums" />
              </div>
              <div>
                <label class="mf-label">Date</label>
                <input v-model="invoice.date" type="date" class="mf-input tabular-nums" />
              </div>
              <div>
                <label class="mf-label">Payment terms</label>
                <input v-model="invoice.paymentTerms" type="text" class="mf-input" placeholder="100% against invoice" />
              </div>
              <div>
                <label class="mf-label">Buyer ref. / order no.</label>
                <input v-model="invoice.buyerRefNo" type="text" class="mf-input tabular-nums" />
              </div>
              <div>
                <label class="mf-label">Other references</label>
                <input v-model="invoice.otherReferences" type="text" class="mf-input" placeholder="Optional" />
              </div>
              <div>
                <label class="mf-label">Dispatched through</label>
                <input v-model="invoice.dispatchedThrough" type="text" class="mf-input" placeholder="Courier or hand" />
              </div>
              <div>
                <label class="mf-label">Destination</label>
                <input v-model="invoice.destination" type="text" class="mf-input" placeholder="City" />
              </div>
              <div>
                <label class="mf-label">Terms of delivery</label>
                <input v-model="invoice.termsOfDelivery" type="text" class="mf-input" placeholder="Door delivery" />
              </div>
            </div>
          </section>

          <!-- 2. Buyer -->
          <section class="mf-card p-4 sm:p-5 space-y-4">
            <h2 class="text-[14px] font-semibold tracking-[-0.01em] text-[#111827]">
              Buyer
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="mf-label">Hospital, clinic, or doctor</label>
                <input v-model="invoice.buyer.name" type="text" class="mf-input" placeholder="Enter buyer name" />
              </div>
              <div>
                <label class="mf-label">Department</label>
                <input v-model="invoice.buyer.facility" type="text" class="mf-input" placeholder="Radiology (optional)" />
              </div>
              <div>
                <label class="mf-label">Street address</label>
                <input v-model="invoice.buyer.address" type="text" class="mf-input" placeholder="Address line" />
              </div>
              <div>
                <label class="mf-label">City and PIN</label>
                <input v-model="invoice.buyer.cityPin" type="text" class="mf-input" placeholder="City - PIN" />
              </div>
              <div>
                <label class="mf-label">State and GST code</label>
                <CustomSelect
                  :model-value="invoice.buyer.stateCode"
                  :options="stateOptions"
                  searchable
                  @update:model-value="onBuyerStateChange"
                />
              </div>
              <div>
                <label class="mf-label">GSTIN or ID</label>
                <input v-model="invoice.buyer.gstin" type="text" class="mf-input uppercase tabular-nums" placeholder="Optional" />
              </div>
              <div>
                <label class="mf-label">Contact person</label>
                <input v-model="invoice.buyer.contactPerson" type="text" class="mf-input" placeholder="Optional" />
              </div>
              <div>
                <label class="mf-label">Phone</label>
                <input v-model="invoice.buyer.phone" type="tel" class="mf-input tabular-nums" placeholder="+91" />
              </div>
            </div>
          </section>

          <!-- 3. Items -->
          <section class="mf-card p-4 sm:p-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 class="text-[14px] font-semibold tracking-[-0.01em] text-[#111827]">
                Items
              </h2>

              <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div class="flex-1 sm:flex-none sm:w-56 min-w-[160px]">
                  <CustomSelect
                    :model-value="quickPickId"
                    :options="presetProductOptions"
                    placeholder="Add from catalog"
                    compact
                    searchable
                    align-right
                    @update:model-value="addFromPreset"
                  />
                </div>
                <button type="button" class="mf-btn-secondary py-2 sm:py-1.5 text-[12px] shrink-0" @click="addBlankItem">
                  <Plus class="h-3.5 w-3.5 text-[#6B7280]" :stroke-width="1.5" />
                  <span>Add row</span>
                </button>
              </div>
            </div>

            <TransitionGroup name="item-list" tag="div" class="space-y-3">
              <div
                v-for="(item, idx) in invoice.items"
                :key="item.id"
                class="rounded-lg border border-black/[0.08] bg-[#F9FAFB] p-3 space-y-3"
              >
                <div class="flex items-start sm:items-center gap-2">
                  <span class="mt-2 sm:mt-0 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white border border-black/10 text-[12px] font-medium text-[#4B5563] tabular-nums">
                    {{ idx + 1 }}
                  </span>
                  <div class="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2">
                    <input v-model="item.description" type="text" class="mf-input font-medium" placeholder="Description of goods" />
                    <input v-model="item.subtitle" type="text" class="mf-input text-[14px] sm:text-[12px]" placeholder="Pack note (optional)" />
                  </div>
                  <button
                    type="button"
                    class="inline-flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors duration-150 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove item"
                    @click="removeItem(idx)"
                  >
                    <Trash2 class="h-4 w-4" :stroke-width="1.5" />
                  </button>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:pl-8">
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">HSN</label>
                    <input v-model="item.hsn" type="text" class="mf-input py-1.5 text-[12px] tabular-nums" />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">GST</label>
                    <CustomSelect
                      :model-value="item.gstRate"
                      :options="gstRateOptions"
                      compact
                      @update:model-value="(v) => (item.gstRate = Number(v))"
                    />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">Qty</label>
                    <input v-model.number="item.quantity" type="number" min="0" step="0.01" class="mf-input py-1.5 text-[12px] tabular-nums" />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">Unit</label>
                    <input v-model="item.unit" type="text" class="mf-input py-1.5 text-[12px] uppercase" />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">Rate (₹)</label>
                    <input v-model.number="item.rate" type="number" min="0" step="0.01" class="mf-input py-1.5 text-[12px] tabular-nums" />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-[#6B7280] block mb-1">Amount</label>
                    <div class="rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-right text-[#111827] tabular-nums">
                      {{ formatINR(lineAmount(item.quantity, item.rate)) }}
                    </div>
                  </div>
                </div>
              </div>
            </TransitionGroup>

            <!-- Tax & Totals -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-black/[0.06] pt-4">
              <div class="space-y-3">
                <div>
                  <label class="mf-label">Tax mode</label>
                  <CustomSelect
                    v-model="invoice.taxMode"
                    :options="taxModeOptions"
                    compact
                  />
                </div>
                <label class="inline-flex items-center gap-2 text-[13px] text-[#374151] cursor-pointer">
                  <input
                    v-model="invoice.enableRoundOff"
                    type="checkbox"
                    class="h-4 w-4 rounded border-black/20 text-[#0F766E] focus:ring-[#0F766E]/30 accent-[#0F766E]"
                  />
                  <span>Round off total to nearest ₹1</span>
                </label>
                <input v-model="invoice.notes" type="text" class="mf-input text-[12px]" placeholder="Note on bill (optional)" />
              </div>

              <div class="rounded-lg border border-black/[0.08] bg-[#F9FAFB] p-4 space-y-2 tabular-nums">
                <div class="flex justify-between text-[13px] text-[#4B5563]">
                  <span>Subtotal</span>
                  <span>{{ formatINR(totals.subtotal, true) }}</span>
                </div>
                <div v-for="t in totals.taxRows" :key="t.label" class="flex justify-between text-[13px] text-[#4B5563]">
                  <span>{{ t.label }}</span>
                  <span>{{ formatINR(t.amount, true) }}</span>
                </div>
                <div v-if="invoice.enableRoundOff && totals.roundOff !== 0" class="flex justify-between text-[12px] text-[#6B7280]">
                  <span>Round off</span>
                  <span>{{ totals.roundOff > 0 ? '+' : '' }}{{ formatINR(totals.roundOff) }}</span>
                </div>
                <div class="flex items-center justify-between border-t border-black/10 pt-2.5 text-[15px] font-semibold text-[#111827]">
                  <span>Total</span>
                  <span class="text-[#0F766E]">
                    <NumberTicker :value="totals.grandTotal" prefix="₹ " :decimals="2" :duration="360" indian-format />
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- 4. Seller Details (Accordion) -->
          <section class="mf-card">
            <button
              type="button"
              class="flex w-full items-center justify-between px-5 py-4 text-left transition-colors duration-150 hover:bg-[#F9FAFB] rounded-xl"
              @click="showSellerPanel = !showSellerPanel"
            >
              <div>
                <h2 class="text-[14px] font-semibold text-[#111827]">
                  Seller details
                </h2>
                <p class="text-[12px] text-[#6B7280] mt-0.5">
                  Address, GSTIN, PAN, logo, and signature
                </p>
              </div>
              <ChevronDown
                class="h-4 w-4 text-[#6B7280] transition-transform duration-200"
                :stroke-width="1.5"
                :class="showSellerPanel ? 'rotate-180 text-[#0F766E]' : ''"
              />
            </button>

            <div class="mf-accordion-body" :data-open="showSellerPanel">
              <div class="mf-accordion-inner">
                <div class="border-t border-black/[0.06] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="mf-label">Business name</label>
                    <input v-model="company.name" type="text" class="mf-input font-medium" />
                  </div>
                  <div>
                    <label class="mf-label">Tagline</label>
                    <input v-model="company.tagline" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Supply description</label>
                    <input v-model="company.subTagline" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Home state and code</label>
                    <CustomSelect
                      :model-value="company.stateCode"
                      :options="stateOptions"
                      searchable
                      @update:model-value="onSellerStateChange"
                    />
                  </div>
                  <div>
                    <label class="mf-label">Address line 1</label>
                    <input v-model="company.addressLine1" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">City and PIN</label>
                    <input v-model="company.addressLine2" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">GSTIN / UIN</label>
                    <input v-model="company.gstin" type="text" class="mf-input uppercase tabular-nums" />
                  </div>
                  <div>
                    <label class="mf-label">PAN</label>
                    <input v-model="company.pan" type="text" class="mf-input uppercase tabular-nums" />
                  </div>
                  <div>
                    <label class="mf-label">Email</label>
                    <input v-model="company.email" type="email" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Phone</label>
                    <input v-model="company.phone" type="tel" class="mf-input tabular-nums" />
                  </div>

                  <!-- Clean Custom File Uploads (replaces ugly native file inputs) -->
                  <div>
                    <label class="mf-label">Logo</label>
                    <div class="flex items-center gap-2">
                      <label class="mf-btn-secondary py-1.5 text-[12px] cursor-pointer flex-1 justify-center">
                        <Upload class="h-3.5 w-3.5 text-[#6B7280]" :stroke-width="1.5" />
                        <span>{{ company.logoDataUrl ? 'Replace logo' : 'Upload logo' }}</span>
                        <input type="file" accept="image/*" class="hidden" @change="handleImageUpload($event, 'logoDataUrl')" />
                      </label>
                      <button
                        v-if="company.logoDataUrl"
                        type="button"
                        class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#6B7280] hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove logo"
                        @click="company.logoDataUrl = null"
                      >
                        <Trash2 class="h-3.5 w-3.5" :stroke-width="1.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label class="mf-label">Signature or stamp</label>
                    <div class="flex items-center gap-2">
                      <label class="mf-btn-secondary py-1.5 text-[12px] cursor-pointer flex-1 justify-center">
                        <Upload class="h-3.5 w-3.5 text-[#6B7280]" :stroke-width="1.5" />
                        <span>{{ company.signatureDataUrl ? 'Replace signature' : 'Upload signature' }}</span>
                        <input type="file" accept="image/*" class="hidden" @change="handleImageUpload($event, 'signatureDataUrl')" />
                      </label>
                      <button
                        v-if="company.signatureDataUrl"
                        type="button"
                        class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#6B7280] hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove signature"
                        @click="company.signatureDataUrl = null"
                      >
                        <Trash2 class="h-3.5 w-3.5" :stroke-width="1.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- 5. Bank Details (Accordion) -->
          <section class="mf-card">
            <button
              type="button"
              class="flex w-full items-center justify-between px-5 py-4 text-left transition-colors duration-150 hover:bg-[#F9FAFB] rounded-xl"
              @click="showBankPanel = !showBankPanel"
            >
              <div>
                <h2 class="text-[14px] font-semibold text-[#111827]">
                  Bank details and declaration
                </h2>
                <p class="text-[12px] text-[#6B7280] mt-0.5">
                  Printed at the bottom of the bill
                </p>
              </div>
              <ChevronDown
                class="h-4 w-4 text-[#6B7280] transition-transform duration-200"
                :stroke-width="1.5"
                :class="showBankPanel ? 'rotate-180 text-[#0F766E]' : ''"
              />
            </button>

            <div class="mf-accordion-body" :data-open="showBankPanel">
              <div class="mf-accordion-inner">
                <div class="border-t border-black/[0.06] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="mf-label">Account holder</label>
                    <input v-model="company.bankAccountHolder" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Bank name</label>
                    <input v-model="company.bankName" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Account number</label>
                    <input v-model="company.bankAccountNo" type="text" class="mf-input tabular-nums" />
                  </div>
                  <div>
                    <label class="mf-label">Branch and IFSC</label>
                    <input v-model="company.bankBranchAndIfsc" type="text" class="mf-input tabular-nums" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="mf-label">Declaration</label>
                    <textarea v-model="company.declaration" rows="2" class="mf-input text-[12px]" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- RIGHT: Live A4 Paper Mat (The Single Visual Moment) -->
        <div class="xl:sticky xl:top-[76px]">
          <div class="paper-mat rounded-xl overflow-hidden">
            <div class="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-[12px] text-[#D1D5DB]">
              <div class="flex items-center gap-2">
                <span class="font-medium text-white">A4 preview</span>
                <span class="text-[#9CA3AF] tabular-nums">210 × 297 mm</span>
              </div>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  class="rounded-md p-1.5 text-[#D1D5DB] transition-colors duration-150 hover:bg-white/10 hover:text-white"
                  aria-label="Zoom out"
                  @click="zoomOut"
                >
                  <ZoomOut class="h-3.5 w-3.5" :stroke-width="1.5" />
                </button>
                <span class="w-10 text-center text-[12px] text-[#E5E7EB] tabular-nums">
                  {{ Math.round(previewZoom * 100) }}%
                </span>
                <button
                  type="button"
                  class="rounded-md p-1.5 text-[#D1D5DB] transition-colors duration-150 hover:bg-white/10 hover:text-white"
                  aria-label="Zoom in"
                  @click="zoomIn"
                >
                  <ZoomIn class="h-3.5 w-3.5" :stroke-width="1.5" />
                </button>
                <span class="mx-1 h-3.5 w-px bg-white/15" />
                <button
                  type="button"
                  class="rounded-md p-1.5 text-[#D1D5DB] transition-colors duration-150 hover:bg-white/10 hover:text-white"
                  aria-label="Full screen preview"
                  @click="store.openPrintPreview()"
                >
                  <Maximize2 class="h-3.5 w-3.5" :stroke-width="1.5" />
                </button>
              </div>
            </div>

            <div
              class="overflow-auto p-4 sm:p-5 flex justify-center"
              style="max-height: calc(100vh - 140px);"
            >
              <div
                class="origin-top shrink-0 transition-transform duration-200 ease-out"
                :style="{
                  transform: `scale(${previewZoom})`,
                  width: '210mm',
                  marginBottom: `${-280 * (1 - previewZoom)}mm`
                }"
              >
                <BillSheetPrint :invoice="invoice" :company="company" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <!-- Sticky Mobile Bottom Action Bar (< 1280px) -->
  <div class="no-print xl:hidden fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 backdrop-blur-md px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_-4px_rgba(17,24,39,0.08)]">
    <div class="mx-auto flex max-w-2xl items-center justify-between gap-3">
      <div class="min-w-0 tabular-nums">
        <div class="text-[11px] font-medium text-[#6B7280] leading-tight">
          {{ taxLabel }} total
        </div>
        <div class="text-[16px] font-semibold text-[#111827] leading-tight truncate">
          <NumberTicker :value="totals.grandTotal" prefix="₹ " :decimals="2" :duration="320" indian-format />
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          class="mf-btn-secondary min-h-[44px] px-3.5"
          @click="store.openPrintPreview()"
        >
          <Eye class="h-4 w-4 text-[#6B7280]" :stroke-width="1.5" />
          <span>Preview</span>
        </button>
        <button
          type="button"
          class="mf-btn-primary min-h-[44px] px-4"
          @click="printNow"
        >
          <Printer class="h-4 w-4" :stroke-width="1.5" />
          <span>Print</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Full-screen Preview Modal -->
  <PrintPreviewModal
    :open="store.isPrintPreviewOpen.value"
    :invoice="invoice"
    :company="company"
    @close="store.closePrintPreview"
  />

  <!-- Dedicated Print-Only Root -->
  <div class="hidden print-only-root">
    <BillSheetPrint :invoice="invoice" :company="company" />
  </div>

  <ToastBanner :message="store.toastMessage.value" />
</template>
