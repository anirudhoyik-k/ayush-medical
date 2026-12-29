<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBillingStore } from '@/composables/useBillingStore'
import { INDIAN_STATES } from '@/data/indianStates'
import { createBlankLineItem } from '@/domain/invoiceFactory'
import { calculateInvoiceTotals, lineAmount } from '@/domain/taxEngine'
import { formatINR } from '@/domain/formatters'

import DotPattern from '@/components/ui/DotPattern.vue'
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
  PackagePlus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Building2,
  FileText,
  Landmark,
  Layers
} from 'lucide-vue-next'

const store = useBillingStore()
const invoice = computed(() => store.currentDraft.value)
const company = store.company

const showSellerPanel = ref(false)
const showBankPanel = ref(false)
const previewZoom = ref(0.62)

const docTypeOptions: SelectOption[] = [
  { value: 'TAX INVOICE', label: 'TAX INVOICE' },
  { value: 'SALES ORDER', label: 'SALES ORDER' },
  { value: 'PROFORMA INVOICE', label: 'PROFORMA INVOICE' },
  { value: 'QUOTATION', label: 'QUOTATION' }
]

const taxModeOptions: SelectOption[] = [
  { value: 'auto', label: 'Auto (by State Code)' },
  { value: 'igst', label: 'IGST (Inter-State)' },
  { value: 'cgst_sgst', label: 'CGST + SGST (Intra-State)' },
  { value: 'none', label: 'No Tax / Exempt' }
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
    label: `${st.code} — ${st.name}`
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

function zoomIn() {
  previewZoom.value = Math.min(1, Math.round((previewZoom.value + 0.08) * 100) / 100)
}

function zoomOut() {
  previewZoom.value = Math.max(0.45, Math.round((previewZoom.value - 0.08) * 100) / 100)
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
    store.notify('Image too large — keep under 1.5 MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    company[field] = String(reader.result)
    store.notify(field === 'logoDataUrl' ? 'Logo added to letterhead' : 'Signature added to bill')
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
  store.notify(`Started fresh bill ${invoice.value.voucherNo}`)
}

function printNow() {
  requestAnimationFrame(() => {
    window.print()
  })
}
</script>

<template>
  <!-- Single-Page Clinical Print Studio (hidden during print) -->
  <div class="no-print min-h-screen flex flex-col bg-clinical-canvas relative overflow-x-clip">
    <!-- Subtle Atmospheric Blueprint Dots & Top Glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 top-0 h-[420px]"
      style="background: radial-gradient(ellipse 70% 55% at 25% 0%, rgba(15,118,110,0.09), transparent 70%), radial-gradient(ellipse 50% 45% at 85% 0%, rgba(30,64,175,0.07), transparent 65%);"
    />
    <DotPattern />

    <!-- Animated Top Rim Line -->
    <div class="rim-accent h-[2.5px] w-full shrink-0 relative z-40" />

    <!-- Frosted Command Bar -->
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl animate-rise">
      <div class="mx-auto flex max-w-[1620px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <!-- Animated Radiograph Brand Mark -->
        <div class="flex items-center gap-3.5 min-w-0">
          <div
            class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-clinical-ink text-teal-300 shadow-[0_8px_22px_-8px_rgba(11,21,38,0.55)] overflow-hidden"
          >
            <!-- Scanning beam animation -->
            <span
              aria-hidden="true"
              class="scan-beam pointer-events-none absolute inset-x-1.5 h-[1.5px] rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.9)]"
            />
            <span class="font-display text-sm font-bold tracking-tight text-white relative z-10">MF</span>
          </div>
          <div class="min-w-0">
            <h1 class="font-display text-[19px] font-semibold leading-tight tracking-tight text-clinical-ink truncate">
              {{ company.name }}
            </h1>
            <p class="text-[11px] font-medium text-clinical-teal truncate">
              {{ company.tagline }} · {{ company.subTagline }}
            </p>
          </div>
        </div>

        <!-- Live Total + Actions -->
        <div class="flex items-center gap-2 sm:gap-2.5">
          <!-- Animated Total Pill -->
          <div class="hidden md:flex items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-1.5">
            <span
              class="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider"
              :class="
                totals.appliedTaxType === 'igst'
                  ? 'text-blue-700'
                  : totals.appliedTaxType === 'cgst_sgst'
                    ? 'text-clinical-teal-dark'
                    : 'text-slate-500'
              "
            >
              <span
                class="h-1.5 w-1.5 rounded-full"
                :class="
                  totals.appliedTaxType === 'igst'
                    ? 'bg-blue-600'
                    : totals.appliedTaxType === 'cgst_sgst'
                      ? 'bg-teal-600'
                      : 'bg-slate-400'
                "
              />
              {{
                totals.appliedTaxType === 'igst'
                  ? 'IGST'
                  : totals.appliedTaxType === 'cgst_sgst'
                    ? 'CGST+SGST'
                    : 'Exempt'
              }}
            </span>
            <span class="h-3.5 w-px bg-slate-200" />
            <span class="font-mono text-sm font-semibold text-clinical-ink tabular-nums">
              <NumberTicker :value="totals.grandTotal" prefix="₹ " :decimals="2" :duration="420" indian-format />
            </span>
          </div>

          <button type="button" class="mf-btn-secondary py-2 text-xs sm:text-sm" @click="resetBill">
            <RotateCcw class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">New Bill</span>
          </button>

          <button type="button" class="mf-btn-secondary py-2 text-xs sm:text-sm" @click="store.openPrintPreview()">
            <Eye class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Preview</span>
          </button>

          <button type="button" class="mf-btn-teal py-2 text-xs sm:text-sm" @click="printNow">
            <Printer class="h-4 w-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Main Split Studio -->
    <main class="relative z-10 mx-auto w-full max-w-[1620px] flex-1 px-4 py-5 sm:px-6 lg:py-6">
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(500px,1fr)_560px] gap-6 items-start">
        <!-- LEFT: Staggered Studio Editor -->
        <div class="space-y-4">
          <!-- 1. Bill Details -->
          <section class="mf-card rounded-2xl p-4 sm:p-5 space-y-3.5 animate-rise delay-1">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-clinical-teal">
                  <FileText class="h-4 w-4" />
                </span>
                <h2 class="font-display text-base font-semibold text-clinical-ink">Bill Details</h2>
              </div>

              <!-- Animated Pill Switch -->
              <div class="inline-flex rounded-xl border border-slate-200/80 bg-slate-100/80 p-0.5">
                <button
                  type="button"
                  class="rounded-lg px-3 py-1 text-xs font-semibold transition-all duration-200"
                  :class="
                    invoice.priceTier === 'wholesale'
                      ? 'bg-white text-clinical-teal-dark shadow-sm'
                      : 'text-slate-500 hover:text-clinical-ink'
                  "
                  @click="switchPriceTier('wholesale')"
                >
                  Wholesale
                </button>
                <button
                  type="button"
                  class="rounded-lg px-3 py-1 text-xs font-semibold transition-all duration-200"
                  :class="
                    invoice.priceTier === 'retail'
                      ? 'bg-white text-clinical-teal-dark shadow-sm'
                      : 'text-slate-500 hover:text-clinical-ink'
                  "
                  @click="switchPriceTier('retail')"
                >
                  Retail
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="mf-label">Document Type</label>
                <CustomSelect
                  v-model="invoice.documentType"
                  :options="docTypeOptions"
                />
              </div>
              <div>
                <label class="mf-label">Voucher No.</label>
                <input v-model="invoice.voucherNo" type="text" class="mf-input font-mono" />
              </div>
              <div>
                <label class="mf-label">Date</label>
                <input v-model="invoice.date" type="date" class="mf-input font-mono" />
              </div>
              <div>
                <label class="mf-label">Mode / Terms of Payment</label>
                <input v-model="invoice.paymentTerms" type="text" class="mf-input" />
              </div>
              <div>
                <label class="mf-label">Buyer's Ref. / Order No.</label>
                <input v-model="invoice.buyerRefNo" type="text" class="mf-input font-mono" />
              </div>
              <div>
                <label class="mf-label">Other References</label>
                <input v-model="invoice.otherReferences" type="text" class="mf-input" placeholder="Optional PO" />
              </div>
              <div>
                <label class="mf-label">Dispatched Through</label>
                <input v-model="invoice.dispatchedThrough" type="text" class="mf-input" placeholder="Courier / Hand" />
              </div>
              <div>
                <label class="mf-label">Destination</label>
                <input v-model="invoice.destination" type="text" class="mf-input" placeholder="City / Hospital" />
              </div>
              <div>
                <label class="mf-label">Terms of Delivery</label>
                <input v-model="invoice.termsOfDelivery" type="text" class="mf-input" placeholder="Door delivery" />
              </div>
            </div>
          </section>

          <!-- 2. Buyer (Bill to) -->
          <section class="mf-card rounded-2xl p-4 sm:p-5 space-y-3.5 animate-rise delay-2">
            <div class="flex items-center gap-2">
              <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Building2 class="h-4 w-4" />
              </span>
              <h2 class="font-display text-base font-semibold text-clinical-ink">Buyer (Bill to)</h2>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="mf-label">Hospital / Clinic / Doctor Name</label>
                <input v-model="invoice.buyer.name" type="text" class="mf-input" placeholder="Enter buyer name" />
              </div>
              <div>
                <label class="mf-label">Department / Facility</label>
                <input v-model="invoice.buyer.facility" type="text" class="mf-input" placeholder="Optional (e.g. Radiology Dept)" />
              </div>
              <div>
                <label class="mf-label">Street Address</label>
                <input v-model="invoice.buyer.address" type="text" class="mf-input" placeholder="Address line" />
              </div>
              <div>
                <label class="mf-label">City &amp; PIN</label>
                <input v-model="invoice.buyer.cityPin" type="text" class="mf-input" placeholder="City - PIN" />
              </div>
              <div>
                <label class="mf-label">State &amp; GST Code</label>
                <CustomSelect
                  :model-value="invoice.buyer.stateCode"
                  :options="stateOptions"
                  searchable
                  mono
                  @update:model-value="onBuyerStateChange"
                />
              </div>
              <div>
                <label class="mf-label">Buyer GSTIN / ID (Optional)</label>
                <input v-model="invoice.buyer.gstin" type="text" class="mf-input font-mono uppercase" placeholder="Optional" />
              </div>
              <div>
                <label class="mf-label">Contact Person</label>
                <input v-model="invoice.buyer.contactPerson" type="text" class="mf-input" placeholder="Optional" />
              </div>
              <div>
                <label class="mf-label">Phone</label>
                <input v-model="invoice.buyer.phone" type="tel" class="mf-input font-mono" placeholder="+91 ..." />
              </div>
            </div>
          </section>

          <!-- 3. Items & Tax -->
          <section class="mf-card rounded-2xl p-4 sm:p-5 space-y-3.5 animate-rise delay-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-clinical-teal">
                  <Layers class="h-4 w-4" />
                </span>
                <h2 class="font-display text-base font-semibold text-clinical-ink">Items &amp; Supplies</h2>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <div class="flex items-center gap-1.5 w-60">
                  <PackagePlus class="h-4 w-4 shrink-0 text-clinical-teal" />
                  <CustomSelect
                    :model-value="quickPickId"
                    :options="presetProductOptions"
                    placeholder="+ Quick-add X-ray supply…"
                    compact
                    searchable
                    align-right
                    @update:model-value="addFromPreset"
                  />
                </div>
                <button type="button" class="mf-btn-secondary py-1.5 text-xs" @click="addBlankItem">
                  <Plus class="h-3.5 w-3.5" />
                  <span>Add Row</span>
                </button>
              </div>
            </div>

            <!-- Animated Line Item List -->
            <TransitionGroup name="item-list" tag="div" class="space-y-2.5">
              <div
                v-for="(item, idx) in invoice.items"
                :key="item.id"
                class="group rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-2.5 transition-colors hover:border-teal-200 hover:bg-teal-50/20"
              >
                <div class="flex items-center gap-2">
                  <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-clinical-ink font-mono text-[11px] font-semibold text-teal-200 transition-transform group-hover:scale-105">
                    {{ idx + 1 }}
                  </span>
                  <div class="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2">
                    <input v-model="item.description" type="text" class="mf-input font-medium" placeholder="Description of goods" />
                    <input v-model="item.subtitle" type="text" class="mf-input text-xs" placeholder="Technical note (e.g. Pack of 100 sheets)" />
                  </div>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove item"
                    @click="removeItem(idx)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-6 gap-2 pl-8">
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">HSN/SAC</label>
                    <input v-model="item.hsn" type="text" class="mf-input py-1 font-mono text-xs mt-0.5" />
                  </div>
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">GST %</label>
                    <div class="mt-0.5">
                      <CustomSelect
                        :model-value="item.gstRate"
                        :options="gstRateOptions"
                        mono
                        compact
                        @update:model-value="(v) => (item.gstRate = Number(v))"
                      />
                    </div>
                  </div>
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">Qty</label>
                    <input v-model.number="item.quantity" type="number" min="0" step="0.01" class="mf-input py-1 font-mono text-xs mt-0.5 tabular-nums" />
                  </div>
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">Unit</label>
                    <input v-model="item.unit" type="text" class="mf-input py-1 font-mono text-xs uppercase mt-0.5" />
                  </div>
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">Rate (₹)</label>
                    <input v-model.number="item.rate" type="number" min="0" step="0.01" class="mf-input py-1 font-mono text-xs mt-0.5 tabular-nums" />
                  </div>
                  <div>
                    <label class="text-[10px] font-semibold uppercase text-slate-500">Amount</label>
                    <div class="mt-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold text-right text-clinical-ink tabular-nums">
                      {{ formatINR(lineAmount(item.quantity, item.rate)) }}
                    </div>
                  </div>
                </div>
              </div>
            </TransitionGroup>

            <!-- Tax & Totals Summary -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-slate-100 pt-3.5">
              <div class="space-y-2.5">
                <div>
                  <label class="mf-label">Tax Mode</label>
                  <CustomSelect
                    v-model="invoice.taxMode"
                    :options="taxModeOptions"
                    compact
                  />
                </div>
                <label class="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input v-model="invoice.enableRoundOff" type="checkbox" class="rounded border-slate-300 text-clinical-teal focus:ring-teal-500" />
                  <span>Round off grand total to nearest ₹1</span>
                </label>
                <input v-model="invoice.notes" type="text" class="mf-input text-xs" placeholder="Optional note on bill (e.g. Store below 25°C)" />
              </div>

              <div class="rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-teal-50/40 p-3.5 space-y-1.5">
                <div class="flex justify-between text-slate-600 text-xs">
                  <span>Subtotal</span>
                  <span class="font-mono tabular-nums">{{ formatINR(totals.subtotal, true) }}</span>
                </div>
                <div v-for="t in totals.taxRows" :key="t.label" class="flex justify-between text-slate-600 text-xs">
                  <span>{{ t.label }}</span>
                  <span class="font-mono tabular-nums">{{ formatINR(t.amount, true) }}</span>
                </div>
                <div v-if="invoice.enableRoundOff && totals.roundOff !== 0" class="flex justify-between text-slate-500 text-xs">
                  <span>Round Off</span>
                  <span class="font-mono tabular-nums">{{ totals.roundOff > 0 ? '+' : '' }}{{ formatINR(totals.roundOff) }}</span>
                </div>
                <div class="flex items-center justify-between border-t border-slate-300/80 pt-2 text-base font-bold text-clinical-ink">
                  <span class="font-display">Grand Total</span>
                  <span class="font-mono tabular-nums text-clinical-teal-dark text-lg">
                    <NumberTicker :value="totals.grandTotal" prefix="₹ " :decimals="2" :duration="450" indian-format />
                  </span>
                </div>
              </div>
            </div>
          </section>

          <!-- 4. Smooth Animated Accordion: Seller Details -->
          <section class="mf-card rounded-2xl overflow-hidden animate-rise delay-4">
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-slate-50/60"
              @click="showSellerPanel = !showSellerPanel"
            >
              <div class="flex items-center gap-2.5">
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Building2 class="h-4 w-4" />
                </span>
                <div>
                  <h2 class="font-display text-sm font-semibold text-clinical-ink">
                    Your Seller Details ({{ company.name }})
                  </h2>
                  <p class="text-[11px] text-slate-500">Auto-saved · Address, GSTIN, PAN, Logo &amp; Signature</p>
                </div>
              </div>
              <ChevronDown
                class="h-4 w-4 text-slate-400 transition-transform duration-300"
                :class="showSellerPanel ? 'rotate-180 text-clinical-teal' : ''"
              />
            </button>

            <div class="mf-accordion-body" :data-open="showSellerPanel">
              <div class="mf-accordion-inner">
                <div class="border-t border-slate-100 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="mf-label">Business Name</label>
                    <input v-model="company.name" type="text" class="mf-input font-semibold" />
                  </div>
                  <div>
                    <label class="mf-label">Tagline</label>
                    <input v-model="company.tagline" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Sub-tagline</label>
                    <input v-model="company.subTagline" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Home State &amp; Code</label>
                    <CustomSelect
                      :model-value="company.stateCode"
                      :options="stateOptions"
                      searchable
                      mono
                      @update:model-value="onSellerStateChange"
                    />
                  </div>
                  <div>
                    <label class="mf-label">Address Line 1</label>
                    <input v-model="company.addressLine1" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Address Line 2 (City / PIN)</label>
                    <input v-model="company.addressLine2" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">GSTIN / UIN</label>
                    <input v-model="company.gstin" type="text" class="mf-input font-mono uppercase" />
                  </div>
                  <div>
                    <label class="mf-label">PAN</label>
                    <input v-model="company.pan" type="text" class="mf-input font-mono uppercase" />
                  </div>
                  <div>
                    <label class="mf-label">E-Mail</label>
                    <input v-model="company.email" type="email" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Phone</label>
                    <input v-model="company.phone" type="tel" class="mf-input font-mono" />
                  </div>
                  <div>
                    <label class="mf-label">Logo Image (Optional)</label>
                    <input type="file" accept="image/*" class="text-xs text-slate-600" @change="handleImageUpload($event, 'logoDataUrl')" />
                  </div>
                  <div>
                    <label class="mf-label">Signature / Stamp (Optional)</label>
                    <input type="file" accept="image/*" class="text-xs text-slate-600" @change="handleImageUpload($event, 'signatureDataUrl')" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- 5. Smooth Animated Accordion: Bank Details -->
          <section class="mf-card rounded-2xl overflow-hidden animate-rise delay-5">
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-slate-50/60"
              @click="showBankPanel = !showBankPanel"
            >
              <div class="flex items-center gap-2.5">
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Landmark class="h-4 w-4" />
                </span>
                <div>
                  <h2 class="font-display text-sm font-semibold text-clinical-ink">Bank Details &amp; Declaration</h2>
                  <p class="text-[11px] text-slate-500">Auto-saved · Shown at bottom of printed bill</p>
                </div>
              </div>
              <ChevronDown
                class="h-4 w-4 text-slate-400 transition-transform duration-300"
                :class="showBankPanel ? 'rotate-180 text-clinical-teal' : ''"
              />
            </button>

            <div class="mf-accordion-body" :data-open="showBankPanel">
              <div class="mf-accordion-inner">
                <div class="border-t border-slate-100 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="mf-label">A/c Holder's Name</label>
                    <input v-model="company.bankAccountHolder" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Bank Name</label>
                    <input v-model="company.bankName" type="text" class="mf-input" />
                  </div>
                  <div>
                    <label class="mf-label">Account Number</label>
                    <input v-model="company.bankAccountNo" type="text" class="mf-input font-mono" />
                  </div>
                  <div>
                    <label class="mf-label">Branch &amp; IFSC</label>
                    <input v-model="company.bankBranchAndIfsc" type="text" class="mf-input font-mono" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="mf-label">Declaration</label>
                    <textarea v-model="company.declaration" rows="2" class="mf-input text-xs" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- RIGHT: Dark Diagnostic Lightbox Desk with Live Floating A4 Sheet -->
        <div class="xl:sticky xl:top-[82px] animate-sheet-in">
          <div class="lightbox-desk rounded-3xl overflow-hidden border border-slate-800/80">
            <!-- Desk Control Strip -->
            <div class="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-slate-300">
              <div class="flex items-center gap-2">
                <span class="h-2 w-2 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.85)]" />
                <span class="font-semibold uppercase tracking-[0.14em] text-[10.5px] text-slate-200">
                  Live A4 Lightbox
                </span>
                <span class="font-mono text-[10.5px] text-slate-400">210 × 297 mm</span>
              </div>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  class="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  title="Zoom out"
                  @click="zoomOut"
                >
                  <ZoomOut class="h-3.5 w-3.5" />
                </button>
                <span class="w-11 text-center font-mono text-[10.5px] text-teal-200 tabular-nums">
                  {{ Math.round(previewZoom * 100) }}%
                </span>
                <button
                  type="button"
                  class="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  title="Zoom in"
                  @click="zoomIn"
                >
                  <ZoomIn class="h-3.5 w-3.5" />
                </button>
                <span class="mx-1 h-3.5 w-px bg-white/15" />
                <button
                  type="button"
                  class="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  title="Full Screen Preview"
                  @click="store.openPrintPreview()"
                >
                  <Maximize2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Floating Paper Stage -->
            <div
              class="overflow-auto p-4 sm:p-5 flex justify-center"
              style="max-height: calc(100vh - 148px);"
            >
              <div
                class="origin-top shrink-0 transition-transform duration-300 ease-out"
                :style="{
                  transform: `scale(${previewZoom})`,
                  width: '210mm',
                  marginBottom: `${-280 * (1 - previewZoom)}mm`
                }"
              >
                <div class="shadow-[0_30px_70px_-15px_rgba(0,0,0,0.65)] ring-1 ring-white/20">
                  <BillSheetPrint :invoice="invoice" :company="company" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <!-- Full-screen Zoom Preview Modal -->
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
