<script setup lang="ts">
import { computed } from 'vue'
import type {
  Buyer,
  CompanyProfile,
  DocumentType,
  Invoice,
  Product,
  TaxMode
} from '@/types/billing'
import { INDIAN_STATES } from '@/data/indianStates'
import { createBlankLineItem } from '@/domain/invoiceFactory'
import { calculateInvoiceTotals, lineAmount } from '@/domain/taxEngine'
import { formatINR } from '@/domain/formatters'
import { Plus, Trash2, UserCheck, PackagePlus, Eye, Save, Printer } from 'lucide-vue-next'

const props = defineProps<{
  invoice: Invoice
  company: CompanyProfile
  buyers: Buyer[]
  products: Product[]
}>()

const emit = defineEmits<{
  (e: 'save', status?: 'draft' | 'issued' | 'paid'): void
  (e: 'preview'): void
  (e: 'print'): void
}>()

const docTypes: DocumentType[] = [
  'TAX INVOICE',
  'SALES ORDER',
  'PROFORMA INVOICE',
  'QUOTATION'
]

const taxModes: Array<{ value: TaxMode; label: string }> = [
  { value: 'auto', label: 'Auto (by State Code)' },
  { value: 'igst', label: 'Force IGST (Inter-State)' },
  { value: 'cgst_sgst', label: 'Force CGST + SGST (Intra-State)' },
  { value: 'none', label: 'No Tax / Exempt' }
]

const totals = computed(() =>
  calculateInvoiceTotals(props.invoice, props.company.stateCode)
)

function applyBuyer(e: Event) {
  const buyerId = (e.target as HTMLSelectElement).value
  const found = props.buyers.find((b) => b.id === buyerId)
  if (!found) return
  props.invoice.buyer = {
    id: found.id,
    name: found.name,
    facility: found.facility,
    address: found.address,
    cityPin: found.cityPin,
    stateName: found.stateName,
    stateCode: found.stateCode,
    gstin: found.gstin,
    idNumber: found.idNumber,
    contactPerson: found.contactPerson,
    phone: found.phone
  }
  props.invoice.priceTier = found.defaultTier
}

function onBuyerStateChange(e: Event) {
  const code = (e.target as HTMLSelectElement).value
  const st = INDIAN_STATES.find((s) => s.code === code)
  if (st) {
    props.invoice.buyer.stateCode = st.code
    props.invoice.buyer.stateName = st.name
  }
}

function addLineItem() {
  props.invoice.items.push(createBlankLineItem())
}

function addFromCatalog(e: Event) {
  const select = e.target as HTMLSelectElement
  const prod = props.products.find((p) => p.id === select.value)
  if (!prod) return
  const rate =
    props.invoice.priceTier === 'wholesale' ? prod.wholesaleRate : prod.retailRate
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
  // Replace first blank placeholder row if empty
  if (
    props.invoice.items.length === 1 &&
    !props.invoice.items[0].description.trim() &&
    props.invoice.items[0].rate === 0
  ) {
    props.invoice.items[0] = item
  } else {
    props.invoice.items.push(item)
  }
  select.value = ''
}

function removeItem(idx: number) {
  if (props.invoice.items.length <= 1) {
    props.invoice.items[0] = createBlankLineItem()
    return
  }
  props.invoice.items.splice(idx, 1)
}

function switchPriceTier(tier: 'wholesale' | 'retail') {
  props.invoice.priceTier = tier
  for (const item of props.invoice.items) {
    if (!item.productId) continue
    const prod = props.products.find((p) => p.id === item.productId)
    if (prod) {
      item.rate = tier === 'wholesale' ? prod.wholesaleRate : prod.retailRate
    }
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- Action Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-clinical">
      <div class="flex items-center gap-2">
        <span
          class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
          :class="
            totals.appliedTaxType === 'igst'
              ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200'
              : totals.appliedTaxType === 'cgst_sgst'
                ? 'bg-teal-50 text-clinical-teal-dark ring-1 ring-inset ring-teal-200'
                : 'bg-slate-100 text-slate-600'
          "
        >
          {{
            totals.appliedTaxType === 'igst'
              ? 'IGST · Inter-State'
              : totals.appliedTaxType === 'cgst_sgst'
                ? 'CGST + SGST · Intra-State'
                : 'No Tax'
          }}
        </span>
        <span class="font-mono text-xs text-slate-500 tabular-nums">
          Total: <strong class="text-clinical-ink">{{ formatINR(totals.grandTotal, true) }}</strong>
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="mf-btn-secondary" @click="emit('preview')">
          <Eye class="h-4 w-4" />
          <span>Preview</span>
        </button>
        <button type="button" class="mf-btn-secondary" @click="emit('save', 'issued')">
          <Save class="h-4 w-4" />
          <span>Save Bill</span>
        </button>
        <button type="button" class="mf-btn-primary" @click="emit('print')">
          <Printer class="h-4 w-4" />
          <span>Print A4</span>
        </button>
      </div>
    </div>

    <!-- Section 1: Document Metadata -->
    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-clinical space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-display text-base font-semibold text-clinical-ink">Document Details</h2>
        <div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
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
            class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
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

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label class="mf-label">Document Type</label>
          <select v-model="invoice.documentType" class="mf-select">
            <option v-for="dt in docTypes" :key="dt" :value="dt">{{ dt }}</option>
          </select>
        </div>
        <div>
          <label class="mf-label">Voucher No.</label>
          <input v-model="invoice.voucherNo" type="text" class="mf-input font-mono" placeholder="MF/INV/1001" />
        </div>
        <div>
          <label class="mf-label">Invoice Date</label>
          <input v-model="invoice.date" type="date" class="mf-input font-mono" />
        </div>
        <div>
          <label class="mf-label">Mode / Terms of Payment</label>
          <input v-model="invoice.paymentTerms" type="text" class="mf-input" placeholder="100% Against Invoice" />
        </div>
        <div>
          <label class="mf-label">Buyer's Ref. / Order No.</label>
          <input v-model="invoice.buyerRefNo" type="text" class="mf-input font-mono" />
        </div>
        <div>
          <label class="mf-label">Other References</label>
          <input v-model="invoice.otherReferences" type="text" class="mf-input" placeholder="Optional PO / ref" />
        </div>
        <div>
          <label class="mf-label">Dispatched Through</label>
          <input v-model="invoice.dispatchedThrough" type="text" class="mf-input" placeholder="Courier / Hand Delivery" />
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

    <!-- Section 2: Buyer (Bill to) -->
    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-clinical space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-display text-base font-semibold text-clinical-ink">Buyer (Bill to)</h2>
        <div class="flex items-center gap-2">
          <UserCheck class="h-4 w-4 text-clinical-teal" />
          <select class="mf-select py-1.5 text-xs w-52" @change="applyBuyer">
            <option value="">Load saved buyer…</option>
            <option v-for="b in buyers" :key="b.id" :value="b.id">
              {{ b.name }} ({{ b.stateCode }})
            </option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="mf-label">Buyer / Hospital / Doctor Name</label>
          <input v-model="invoice.buyer.name" type="text" class="mf-input" placeholder="e.g. City Care Diagnostic Centre" />
        </div>
        <div>
          <label class="mf-label">Department / Facility (Optional)</label>
          <input v-model="invoice.buyer.facility" type="text" class="mf-input" placeholder="e.g. Radiology Wing" />
        </div>
        <div>
          <label class="mf-label">Street Address</label>
          <input v-model="invoice.buyer.address" type="text" class="mf-input" placeholder="Street / Road / Landmark" />
        </div>
        <div>
          <label class="mf-label">City &amp; PIN Code</label>
          <input v-model="invoice.buyer.cityPin" type="text" class="mf-input" placeholder="City - 400001" />
        </div>
        <div>
          <label class="mf-label">State &amp; GST Code</label>
          <select
            :value="invoice.buyer.stateCode"
            class="mf-select font-mono text-xs"
            @change="onBuyerStateChange"
          >
            <option v-for="st in INDIAN_STATES" :key="st.code" :value="st.code">
              {{ st.code }} — {{ st.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="mf-label">Buyer GSTIN / UIN (Optional)</label>
          <input v-model="invoice.buyer.gstin" type="text" class="mf-input font-mono uppercase" placeholder="22AAAAA0000A1Z5" />
        </div>
        <div>
          <label class="mf-label">Contact Person</label>
          <input v-model="invoice.buyer.contactPerson" type="text" class="mf-input" placeholder="Doctor / Purchase Officer" />
        </div>
        <div>
          <label class="mf-label">Phone Number</label>
          <input v-model="invoice.buyer.phone" type="tel" class="mf-input font-mono" placeholder="+91 ..." />
        </div>
      </div>
    </section>

    <!-- Section 3: Line Items -->
    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-clinical space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-display text-base font-semibold text-clinical-ink">Items &amp; Supplies</h2>
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1.5">
            <PackagePlus class="h-4 w-4 text-clinical-teal" />
            <select class="mf-select py-1.5 text-xs w-56" @change="addFromCatalog">
              <option value="">+ Quick-add from catalog…</option>
              <option v-for="p in products" :key="p.id" :value="p.id">
                {{ p.name }} — ₹{{ invoice.priceTier === 'wholesale' ? p.wholesaleRate : p.retailRate }}/{{ p.unit }}
              </option>
            </select>
          </div>
          <button type="button" class="mf-btn-secondary py-1.5 text-xs" @click="addLineItem">
            <Plus class="h-3.5 w-3.5" />
            <span>Blank Row</span>
          </button>
        </div>
      </div>

      <div class="space-y-3">
        <div
          v-for="(item, idx) in invoice.items"
          :key="item.id"
          class="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3 space-y-2.5"
        >
          <div class="flex items-start justify-between gap-2">
            <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-clinical-ink font-mono text-[11px] font-semibold text-white">
              {{ idx + 1 }}
            </span>
            <div class="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                v-model="item.description"
                type="text"
                class="mf-input py-1.5 font-medium"
                placeholder="Item description (e.g. Medical X-Ray Film 8 × 10)"
              />
              <input
                v-model="item.subtitle"
                type="text"
                class="mf-input py-1.5 text-xs"
                placeholder="Technical subtitle (e.g. 100 Sheets / Pack)"
              />
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
              aria-label="Remove item"
              @click="removeItem(idx)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-6 gap-2 pl-8">
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">HSN/SAC</label>
              <input v-model="item.hsn" type="text" class="mf-input py-1.5 font-mono text-xs mt-0.5" />
            </div>
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">GST %</label>
              <select v-model.number="item.gstRate" class="mf-select py-1.5 font-mono text-xs mt-0.5">
                <option :value="0">0%</option>
                <option :value="5">5%</option>
                <option :value="12">12%</option>
                <option :value="18">18%</option>
                <option :value="28">28%</option>
              </select>
            </div>
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">Qty</label>
              <input v-model.number="item.quantity" type="number" min="0" step="0.01" class="mf-input py-1.5 font-mono text-xs mt-0.5 tabular-nums" />
            </div>
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">Unit</label>
              <input v-model="item.unit" type="text" class="mf-input py-1.5 font-mono text-xs uppercase mt-0.5" placeholder="PKT" />
            </div>
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">Rate (₹)</label>
              <input v-model.number="item.rate" type="number" min="0" step="0.01" class="mf-input py-1.5 font-mono text-xs mt-0.5 tabular-nums" />
            </div>
            <div>
              <label class="text-[10px] font-semibold uppercase text-slate-500">Amount</label>
              <div class="mt-0.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-right text-clinical-ink tabular-nums">
                {{ formatINR(lineAmount(item.quantity, item.rate)) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tax Mode & Summary -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
        <div class="space-y-2.5">
          <div>
            <label class="mf-label">Tax Calculation Mode</label>
            <select v-model="invoice.taxMode" class="mf-select text-xs">
              <option v-for="m in taxModes" :key="m.value" :value="m.value">{{ m.label }}</option>
            </select>
          </div>
          <label class="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input v-model="invoice.enableRoundOff" type="checkbox" class="rounded border-slate-300 text-clinical-teal focus:ring-teal-500" />
            <span>Round off grand total to nearest rupee</span>
          </label>
          <div>
            <label class="mf-label">Optional Footer Note</label>
            <input v-model="invoice.notes" type="text" class="mf-input text-xs" placeholder="e.g. Store films in cool, dry place below 25°C" />
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-clinical-canvas p-3.5 text-sm space-y-1.5">
          <div class="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span class="font-mono tabular-nums">{{ formatINR(totals.subtotal, true) }}</span>
          </div>
          <div v-for="t in totals.taxRows" :key="t.label" class="flex justify-between text-slate-600">
            <span>{{ t.label }}</span>
            <span class="font-mono tabular-nums">{{ formatINR(t.amount, true) }}</span>
          </div>
          <div v-if="invoice.enableRoundOff && totals.roundOff !== 0" class="flex justify-between text-slate-500 text-xs">
            <span>Round Off</span>
            <span class="font-mono tabular-nums">{{ totals.roundOff > 0 ? '+' : '' }}{{ formatINR(totals.roundOff) }}</span>
          </div>
          <div class="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-clinical-ink">
            <span>Grand Total</span>
            <span class="font-mono tabular-nums text-clinical-teal-dark">{{ formatINR(totals.grandTotal, true) }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
