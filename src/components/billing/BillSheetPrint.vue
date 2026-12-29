<script setup lang="ts">
import { computed } from 'vue'
import type { CompanyProfile, Invoice } from '@/types/billing'
import { calculateInvoiceTotals, lineAmount } from '@/domain/taxEngine'
import { amountToIndianWords } from '@/domain/amountInWords'
import { formatINR, formatInvoiceDate, formatQty } from '@/domain/formatters'

const props = defineProps<{
  invoice: Invoice
  company: CompanyProfile
}>()

const totals = computed(() =>
  calculateInvoiceTotals(props.invoice, props.company.stateCode)
)

const words = computed(() => amountToIndianWords(totals.value.grandTotal))

// Ensure the ledger table maintains a dignified Tally-style height on A4
const spacerMinHeight = computed(() => {
  const rows = props.invoice.items.length + totals.value.taxRows.length
  const px = Math.max(120, 320 - rows * 38)
  return `${px}px`
})
</script>

<template>
  <article
    class="bill-sheet bg-white text-[#0f172a] font-sans mx-auto w-[210mm] min-h-[280mm] p-[8mm] flex flex-col justify-between box-border shadow-sheet"
    style="print-color-adjust: exact; -webkit-print-color-adjust: exact;"
  >
    <div class="flex flex-col flex-1">
      <!-- Centered Document Title -->
      <header class="text-center pb-2">
        <h1 class="font-display text-[17px] font-bold tracking-[0.12em] uppercase text-[#0b1526]">
          {{ invoice.documentType }}
        </h1>
        <p class="text-[8.5px] font-medium tracking-[0.18em] uppercase text-slate-500 mt-0.5">
          {{ invoice.priceTier === 'wholesale' ? 'Wholesale Supply' : 'Retail Supply' }}
        </p>
      </header>

      <!-- Main Bordered Tally-Style Grid -->
      <div class="border-[1.25px] border-[#0f172a] flex flex-col flex-1">
        <!-- Upper 2-Column Block: Seller & Buyer | Metadata -->
        <div class="grid grid-cols-[1.15fr_1fr] border-b border-[#0f172a]">
          <!-- LEFT: Seller + Buyer -->
          <div class="border-r border-[#0f172a] flex flex-col">
            <!-- Seller Block -->
            <div class="p-2.5 border-b border-[#0f172a]">
              <div class="flex items-start gap-2.5">
                <img
                  v-if="company.logoDataUrl"
                  :src="company.logoDataUrl"
                  alt="Company logo"
                  class="h-10 w-10 object-contain shrink-0 mt-0.5"
                />
                <div class="min-w-0">
                  <div class="font-display text-[13.5px] font-bold leading-snug tracking-tight text-[#0b1526]">
                    {{ company.name }}
                  </div>
                  <div class="text-[9.5px] font-semibold text-[#0f766e] leading-tight">
                    {{ company.tagline }}
                  </div>
                  <div class="text-[8.5px] text-slate-600 leading-tight mb-1">
                    {{ company.subTagline }}
                  </div>
                </div>
              </div>
              <div class="text-[9.2px] leading-[1.38] text-[#1e293b] mt-1">
                <div v-if="company.addressLine1">{{ company.addressLine1 }}</div>
                <div v-if="company.addressLine2">{{ company.addressLine2 }}</div>
                <div v-if="company.branchLine">Branch: {{ company.branchLine }}</div>
                <div class="mt-0.5">
                  <span class="font-medium">GSTIN/UIN:</span>
                  <span class="font-mono font-medium ml-1">{{ company.gstin }}</span>
                </div>
                <div>
                  <span class="font-medium">State Name:</span>
                  {{ company.stateName }}, Code:
                  <span class="font-mono font-medium">{{ company.stateCode }}</span>
                </div>
                <div v-if="company.email">
                  <span class="font-medium">E-Mail:</span> {{ company.email }}
                </div>
                <div v-if="company.phone">
                  <span class="font-medium">Phone:</span>
                  <span class="font-mono ml-1">{{ company.phone }}</span>
                </div>
              </div>
            </div>

            <!-- Buyer (Bill to) Block -->
            <div class="p-2.5 flex-1">
              <div class="text-[9px] text-slate-600 mb-0.5">Buyer (Bill to)</div>
              <div class="text-[11px] font-bold leading-tight text-[#0b1526]">
                {{ invoice.buyer.name || '—' }}
              </div>
              <div class="text-[9.2px] leading-[1.4] text-[#1e293b] mt-0.5">
                <div v-if="invoice.buyer.facility" class="font-medium">
                  {{ invoice.buyer.facility }}
                </div>
                <div v-if="invoice.buyer.address">{{ invoice.buyer.address }}</div>
                <div v-if="invoice.buyer.cityPin">{{ invoice.buyer.cityPin }}</div>
                <div v-if="invoice.buyer.idNumber" class="font-mono text-[8.8px]">
                  ID / Reg. No.: {{ invoice.buyer.idNumber }}
                </div>
                <div v-if="invoice.buyer.gstin" class="font-mono text-[8.8px]">
                  GSTIN/UIN: {{ invoice.buyer.gstin }}
                </div>
                <table class="w-full mt-1 text-[9px] border-collapse">
                  <tbody>
                    <tr>
                      <td class="w-[74px] text-slate-600 pr-1 py-0 align-top">State Name</td>
                      <td class="py-0">
                        : {{ invoice.buyer.stateName || '—' }}, Code :
                        <span class="font-mono font-medium">{{ invoice.buyer.stateCode || '—' }}</span>
                      </td>
                    </tr>
                    <tr v-if="invoice.buyer.contactPerson">
                      <td class="text-slate-600 pr-1 py-0 align-top">Contact person</td>
                      <td class="py-0">: {{ invoice.buyer.contactPerson }}</td>
                    </tr>
                    <tr v-if="invoice.buyer.phone">
                      <td class="text-slate-600 pr-1 py-0 align-top">Contact</td>
                      <td class="py-0 font-mono">: {{ invoice.buyer.phone }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- RIGHT: Metadata Grid -->
          <div class="flex flex-col text-[9.2px]">
            <!-- Row 1: Voucher No | Dated -->
            <div class="grid grid-cols-2 border-b border-[#0f172a]">
              <div class="p-1.5 border-r border-[#0f172a] min-h-[38px]">
                <div class="text-[8.2px] text-slate-600">Voucher No.</div>
                <div class="font-mono font-semibold text-[10px] mt-0.5 text-[#0b1526]">
                  {{ invoice.voucherNo || '—' }}
                </div>
              </div>
              <div class="p-1.5 min-h-[38px]">
                <div class="text-[8.2px] text-slate-600">Dated</div>
                <div class="font-mono font-semibold text-[10px] mt-0.5 text-[#0b1526]">
                  {{ formatInvoiceDate(invoice.date) || '—' }}
                </div>
              </div>
            </div>

            <!-- Row 2: Mode/Terms of Payment -->
            <div class="grid grid-cols-2 border-b border-[#0f172a]">
              <div class="p-1.5 border-r border-[#0f172a] min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Supply Type</div>
                <div class="font-medium text-[9.3px] mt-0.5 capitalize">
                  {{ invoice.priceTier }} ·
                  {{
                    totals.appliedTaxType === 'igst'
                      ? 'Inter-State'
                      : totals.appliedTaxType === 'cgst_sgst'
                        ? 'Intra-State'
                        : 'Exempt / Non-GST'
                  }}
                </div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Mode/Terms of Payment</div>
                <div class="font-semibold text-[9.2px] mt-0.5 leading-snug">
                  {{ invoice.paymentTerms || '—' }}
                </div>
              </div>
            </div>

            <!-- Row 3: Buyer's Ref | Other References -->
            <div class="grid grid-cols-2 border-b border-[#0f172a]">
              <div class="p-1.5 border-r border-[#0f172a] min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Buyer's Ref./Order No.</div>
                <div class="font-mono font-semibold text-[9.3px] mt-0.5">
                  {{ invoice.buyerRefNo || '—' }}
                </div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Other References</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.otherReferences || '' }}</div>
              </div>
            </div>

            <!-- Row 4: Dispatched through | Destination -->
            <div class="grid grid-cols-2 border-b border-[#0f172a]">
              <div class="p-1.5 border-r border-[#0f172a] min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Dispatched through</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.dispatchedThrough || '' }}</div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-slate-600">Destination</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.destination || '' }}</div>
              </div>
            </div>

            <!-- Row 5: Terms of Delivery -->
            <div class="p-1.5 flex-1 min-h-[46px]">
              <div class="text-[8.2px] text-slate-600">Terms of Delivery</div>
              <div class="text-[9.2px] mt-0.5 leading-snug whitespace-pre-line">
                {{ invoice.termsOfDelivery || '' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Itemized Goods Table -->
        <table class="w-full border-collapse table-fixed text-[9.5px] flex-1">
          <colgroup>
            <col class="w-[6%]" />
            <col class="w-[39%]" />
            <col class="w-[12%]" />
            <col class="w-[7%]" />
            <col class="w-[11%]" />
            <col class="w-[9.5%]" />
            <col class="w-[5.5%]" />
            <col class="w-[10%]" />
          </colgroup>
          <thead>
            <tr class="border-b border-[#0f172a] text-[8.8px] font-semibold text-[#0b1526]">
              <th class="border-r border-[#0f172a] py-1.5 px-1 text-center align-middle">
                Sl<br />No.
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-2 text-center align-middle">
                Description of Goods
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-1 text-center align-middle">
                HSN/SAC
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-1 text-center align-middle">
                GST<br />Rate
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-1.5 text-center align-middle">
                Quantity
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-1.5 text-center align-middle">
                Rate
              </th>
              <th class="border-r border-[#0f172a] py-1.5 px-1 text-center align-middle">
                per
              </th>
              <th class="py-1.5 px-1.5 text-center align-middle">
                Amount
              </th>
            </tr>
          </thead>

          <tbody>
            <!-- Line Items -->
            <tr v-for="(item, idx) in invoice.items" :key="item.id" class="align-top">
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1 text-center font-mono text-[9px]">
                {{ idx + 1 }}
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-2">
                <div class="font-bold text-[9.8px] leading-snug text-[#0b1526]">
                  {{ item.description || 'Untitled Item' }}
                </div>
                <div
                  v-if="item.subtitle"
                  class="italic text-[8px] text-slate-600 leading-tight mt-0.5 pl-2"
                >
                  {{ item.subtitle }}
                </div>
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1 text-center font-mono text-[8.8px]">
                {{ item.hsn }}
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1 text-center font-mono text-[8.8px]">
                {{ item.gstRate }}%
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1.5 text-right font-mono font-semibold text-[9.2px] tabular-nums whitespace-nowrap">
                {{ formatQty(item.quantity) }} {{ item.unit }}
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1.5 text-right font-mono text-[9.2px] tabular-nums">
                {{ formatINR(item.rate) }}
              </td>
              <td class="border-r border-[#0f172a] pt-2 pb-1 px-1 text-center text-[8.5px] uppercase">
                {{ item.unit }}
              </td>
              <td class="pt-2 pb-1 px-1.5 text-right font-mono font-semibold text-[9.4px] tabular-nums">
                {{ formatINR(lineAmount(item.quantity, item.rate)) }}
              </td>
            </tr>

            <!-- Tax Breakdown Rows -->
            <tr v-for="tax in totals.taxRows" :key="tax.label" class="align-top">
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1 px-2 text-right font-bold italic text-[9.4px]">
                {{ tax.label }}
              </td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1 text-center font-mono text-[8.2px] text-slate-600">
                {{ tax.rate }}%
              </td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="py-1 px-1.5 text-right font-mono font-semibold text-[9.2px] tabular-nums">
                {{ formatINR(tax.amount) }}
              </td>
            </tr>

            <!-- Round Off Row -->
            <tr v-if="invoice.enableRoundOff && totals.roundOff !== 0" class="align-top">
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1 px-2 text-right italic text-[8.8px] text-slate-700">
                Round Off
              </td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="border-r border-[#0f172a] py-1"></td>
              <td class="py-1 px-1.5 text-right font-mono text-[9px] tabular-nums">
                {{ totals.roundOff > 0 ? '+' : '' }}{{ formatINR(totals.roundOff) }}
              </td>
            </tr>

            <!-- Spacer Row preserving vertical dividers -->
            <tr :style="{ height: spacerMinHeight }">
              <td class="border-r border-[#0f172a]"></td>
              <td class="border-r border-[#0f172a] align-bottom px-2 pb-2">
                <div v-if="invoice.notes" class="text-[8.2px] text-slate-600 italic">
                  Note: {{ invoice.notes }}
                </div>
              </td>
              <td class="border-r border-[#0f172a]"></td>
              <td class="border-r border-[#0f172a]"></td>
              <td class="border-r border-[#0f172a]"></td>
              <td class="border-r border-[#0f172a]"></td>
              <td class="border-r border-[#0f172a]"></td>
              <td></td>
            </tr>
          </tbody>

          <!-- Total Row -->
          <tfoot>
            <tr class="border-t border-b border-[#0f172a] font-bold">
              <td class="border-r border-[#0f172a] py-1.5"></td>
              <td class="border-r border-[#0f172a] py-1.5 px-2 text-right text-[9.5px]">
                Total
              </td>
              <td class="border-r border-[#0f172a] py-1.5"></td>
              <td class="border-r border-[#0f172a] py-1.5"></td>
              <td class="border-r border-[#0f172a] py-1.5 px-1.5 text-right font-mono text-[9.2px] tabular-nums whitespace-nowrap">
                <template v-if="totals.uniformUnit">
                  {{ formatQty(totals.totalQuantity) }} {{ totals.uniformUnit }}
                </template>
                <template v-else>
                  {{ formatQty(totals.totalQuantity) }}
                </template>
              </td>
              <td class="border-r border-[#0f172a] py-1.5"></td>
              <td class="border-r border-[#0f172a] py-1.5"></td>
              <td class="py-1.5 px-1.5 text-right font-mono text-[10.2px] tabular-nums whitespace-nowrap">
                {{ formatINR(totals.grandTotal, true) }}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Amount Chargeable (in words) -->
        <div class="px-2.5 py-2 border-b border-[#0f172a] flex items-start justify-between gap-4">
          <div>
            <div class="text-[8.2px] text-slate-600">Amount Chargeable (in words)</div>
            <div class="font-bold text-[10px] text-[#0b1526] mt-0.5 leading-snug">
              {{ words }}
            </div>
          </div>
          <div class="text-[8.5px] italic text-slate-700 shrink-0 font-medium">
            E. &amp; O.E.
          </div>
        </div>

        <!-- Lower 2-Column Footer: PAN & Declaration | Bank & Signatory -->
        <div class="grid grid-cols-[1fr_1.05fr]">
          <!-- Left: PAN & Declaration -->
          <div class="p-2.5 flex flex-col justify-between min-h-[122px]">
            <div class="text-[9.2px] mt-1">
              <span class="text-slate-700">Company's PAN</span>
              <span class="mx-3">:</span>
              <span class="font-mono font-bold tracking-wide text-[#0b1526]">{{ company.pan }}</span>
            </div>

            <div class="mt-4">
              <div class="text-[8.6px] font-semibold underline underline-offset-2 mb-1">
                Declaration
              </div>
              <p class="text-[8.5px] leading-[1.4] text-slate-700">
                {{ company.declaration }}
              </p>
            </div>
          </div>

          <!-- Right: Bank Details + Signatory Box -->
          <div class="flex flex-col justify-between">
            <div class="p-2.5 text-[9px] leading-[1.42]">
              <div class="text-[8.6px] font-semibold text-slate-700 mb-0.5">
                Company's Bank Details
              </div>
              <table class="w-full border-collapse">
                <tbody>
                  <tr>
                    <td class="w-[102px] text-slate-600 py-0">A/c Holder's Name</td>
                    <td class="font-bold text-[#0b1526] py-0">: {{ company.bankAccountHolder }}</td>
                  </tr>
                  <tr>
                    <td class="text-slate-600 py-0">Bank Name</td>
                    <td class="font-semibold py-0">: {{ company.bankName }}</td>
                  </tr>
                  <tr>
                    <td class="text-slate-600 py-0">A/c No.</td>
                    <td class="font-mono font-semibold py-0">: {{ company.bankAccountNo }}</td>
                  </tr>
                  <tr>
                    <td class="text-slate-600 py-0">Branch &amp; IFS Code</td>
                    <td class="font-mono font-semibold py-0">: {{ company.bankBranchAndIfsc }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="border-t border-l border-[#0f172a] p-2 flex flex-col justify-between min-h-[70px] text-right">
              <div class="text-[8.8px] font-bold text-[#0b1526]">
                for {{ company.name }}
              </div>
              <div class="flex items-end justify-end h-9 my-0.5">
                <img
                  v-if="company.signatureDataUrl"
                  :src="company.signatureDataUrl"
                  alt="Authorised Signature"
                  class="max-h-9 object-contain"
                />
              </div>
              <div class="text-[8.5px] font-medium text-slate-700">
                Authorised Signatory
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <footer class="text-center pt-2 text-[8.8px] text-slate-600 font-medium">
        This is a Computer Generated Document
      </footer>
    </div>
  </article>
</template>
