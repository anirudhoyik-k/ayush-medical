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

const spacerMinHeight = computed(() => {
  const rows = props.invoice.items.length + totals.value.taxRows.length
  const px = Math.max(120, 320 - rows * 38)
  return `${px}px`
})
</script>

<template>
  <article
    class="bill-sheet bg-white text-[#111827] font-sans mx-auto w-[210mm] min-h-[280mm] p-[8mm] flex flex-col justify-between box-border shadow-sheet"
    style="print-color-adjust: exact; -webkit-print-color-adjust: exact;"
  >
    <div class="flex flex-col flex-1">
      <!-- Centered Document Title -->
      <header class="text-center pb-2">
        <h1 class="text-[15px] font-semibold tracking-[0.08em] uppercase text-[#111827]">
          {{ invoice.documentType }}
        </h1>
        <p class="text-[8.5px] font-medium text-[#6B7280] mt-0.5">
          {{ invoice.priceTier === 'wholesale' ? 'Wholesale supply' : 'Retail supply' }}
        </p>
      </header>

      <!-- Main Bordered Tally-Style Grid -->
      <div class="border border-[#111827] flex flex-col flex-1">
        <!-- Upper 2-Column Block: Seller & Buyer | Metadata -->
        <div class="grid grid-cols-[1.15fr_1fr] border-b border-[#111827]">
          <!-- LEFT: Seller + Buyer -->
          <div class="border-r border-[#111827] flex flex-col">
            <!-- Seller Block -->
            <div class="p-2.5 border-b border-[#111827]">
              <div class="flex items-start gap-2.5">
                <img
                  v-if="company.logoDataUrl"
                  :src="company.logoDataUrl"
                  alt="Company logo"
                  class="h-10 w-10 object-contain shrink-0 mt-0.5"
                />
                <div class="min-w-0">
                  <div class="text-[12.5px] font-semibold leading-snug text-[#111827]">
                    {{ company.name }}
                  </div>
                  <div class="text-[9.5px] font-medium text-[#0F766E] leading-tight">
                    {{ company.tagline }}
                  </div>
                  <div class="text-[8.5px] text-[#4B5563] leading-tight mb-1">
                    {{ company.subTagline }}
                  </div>
                </div>
              </div>
              <div class="text-[9.2px] leading-[1.42] text-[#1F2937] mt-1 tabular-nums">
                <div v-if="company.addressLine1">{{ company.addressLine1 }}</div>
                <div v-if="company.addressLine2">{{ company.addressLine2 }}</div>
                <div v-if="company.branchLine">Branch: {{ company.branchLine }}</div>
                <div class="mt-0.5">
                  <span class="font-medium">GSTIN/UIN:</span>
                  <span class="font-medium ml-1">{{ company.gstin }}</span>
                </div>
                <div>
                  <span class="font-medium">State Name:</span>
                  {{ company.stateName }}, Code:
                  <span class="font-medium">{{ company.stateCode }}</span>
                </div>
                <div v-if="company.email">
                  <span class="font-medium">E-Mail:</span> {{ company.email }}
                </div>
                <div v-if="company.phone">
                  <span class="font-medium">Phone:</span>
                  <span class="ml-1">{{ company.phone }}</span>
                </div>
              </div>
            </div>

            <!-- Buyer (Bill to) Block -->
            <div class="p-2.5 flex-1">
              <div class="text-[8.8px] text-[#4B5563] mb-0.5">Buyer (Bill to)</div>
              <div class="text-[10.8px] font-semibold leading-tight text-[#111827]">
                {{ invoice.buyer.name || '—' }}
              </div>
              <div class="text-[9.2px] leading-[1.42] text-[#1F2937] mt-0.5 tabular-nums">
                <div v-if="invoice.buyer.facility" class="font-medium">
                  {{ invoice.buyer.facility }}
                </div>
                <div v-if="invoice.buyer.address">{{ invoice.buyer.address }}</div>
                <div v-if="invoice.buyer.cityPin">{{ invoice.buyer.cityPin }}</div>
                <div v-if="invoice.buyer.idNumber" class="text-[8.8px]">
                  ID / Reg. No.: {{ invoice.buyer.idNumber }}
                </div>
                <div v-if="invoice.buyer.gstin" class="text-[8.8px]">
                  GSTIN/UIN: {{ invoice.buyer.gstin }}
                </div>
                <table class="w-full mt-1 text-[9px] border-collapse">
                  <tbody>
                    <tr>
                      <td class="w-[78px] text-[#4B5563] pr-1 py-0 align-top">State Name</td>
                      <td class="py-0">
                        : {{ invoice.buyer.stateName || '—' }}, Code:
                        <span class="font-medium">{{ invoice.buyer.stateCode || '—' }}</span>
                      </td>
                    </tr>
                    <tr v-if="invoice.buyer.contactPerson">
                      <td class="text-[#4B5563] pr-1 py-0 align-top">Contact person</td>
                      <td class="py-0">: {{ invoice.buyer.contactPerson }}</td>
                    </tr>
                    <tr v-if="invoice.buyer.phone">
                      <td class="text-[#4B5563] pr-1 py-0 align-top">Contact</td>
                      <td class="py-0">: {{ invoice.buyer.phone }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- RIGHT: Metadata Grid -->
          <div class="flex flex-col text-[9.2px] tabular-nums">
            <div class="grid grid-cols-2 border-b border-[#111827]">
              <div class="p-1.5 border-r border-[#111827] min-h-[38px]">
                <div class="text-[8.2px] text-[#4B5563]">Voucher No.</div>
                <div class="font-semibold text-[9.8px] mt-0.5 text-[#111827]">
                  {{ invoice.voucherNo || '—' }}
                </div>
              </div>
              <div class="p-1.5 min-h-[38px]">
                <div class="text-[8.2px] text-[#4B5563]">Dated</div>
                <div class="font-semibold text-[9.8px] mt-0.5 text-[#111827]">
                  {{ formatInvoiceDate(invoice.date) || '—' }}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 border-b border-[#111827]">
              <div class="p-1.5 border-r border-[#111827] min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Supply Type</div>
                <div class="font-medium text-[9.2px] mt-0.5 capitalize">
                  {{ invoice.priceTier }} ·
                  {{
                    totals.appliedTaxType === 'igst'
                      ? 'Inter-State'
                      : totals.appliedTaxType === 'cgst_sgst'
                        ? 'Intra-State'
                        : 'Exempt'
                  }}
                </div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Mode/Terms of Payment</div>
                <div class="font-medium text-[9.2px] mt-0.5 leading-snug">
                  {{ invoice.paymentTerms || '—' }}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 border-b border-[#111827]">
              <div class="p-1.5 border-r border-[#111827] min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Buyer's Ref./Order No.</div>
                <div class="font-medium text-[9.2px] mt-0.5">
                  {{ invoice.buyerRefNo || '—' }}
                </div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Other References</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.otherReferences || '' }}</div>
              </div>
            </div>

            <div class="grid grid-cols-2 border-b border-[#111827]">
              <div class="p-1.5 border-r border-[#111827] min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Dispatched through</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.dispatchedThrough || '' }}</div>
              </div>
              <div class="p-1.5 min-h-[34px]">
                <div class="text-[8.2px] text-[#4B5563]">Destination</div>
                <div class="text-[9.2px] mt-0.5">{{ invoice.destination || '' }}</div>
              </div>
            </div>

            <div class="p-1.5 flex-1 min-h-[46px]">
              <div class="text-[8.2px] text-[#4B5563]">Terms of Delivery</div>
              <div class="text-[9.2px] mt-0.5 leading-snug whitespace-pre-line">
                {{ invoice.termsOfDelivery || '' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Itemized Goods Table -->
        <table class="w-full border-collapse table-fixed text-[9.4px] flex-1 tabular-nums">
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
            <tr class="border-b border-[#111827] text-[8.8px] font-semibold text-[#111827]">
              <th class="border-r border-[#111827] py-1.5 px-1 text-center align-middle">
                Sl<br />No.
              </th>
              <th class="border-r border-[#111827] py-1.5 px-2 text-center align-middle">
                Description of Goods
              </th>
              <th class="border-r border-[#111827] py-1.5 px-1 text-center align-middle">
                HSN/SAC
              </th>
              <th class="border-r border-[#111827] py-1.5 px-1 text-center align-middle">
                GST<br />Rate
              </th>
              <th class="border-r border-[#111827] py-1.5 px-1.5 text-center align-middle">
                Quantity
              </th>
              <th class="border-r border-[#111827] py-1.5 px-1.5 text-center align-middle">
                Rate
              </th>
              <th class="border-r border-[#111827] py-1.5 px-1 text-center align-middle">
                per
              </th>
              <th class="py-1.5 px-1.5 text-center align-middle">
                Amount
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="(item, idx) in invoice.items" :key="item.id" class="align-top">
              <td class="border-r border-[#111827] pt-2 pb-1 px-1 text-center text-[9px]">
                {{ idx + 1 }}
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-2">
                <div class="font-semibold text-[9.6px] leading-snug text-[#111827]">
                  {{ item.description || 'Untitled Item' }}
                </div>
                <div
                  v-if="item.subtitle"
                  class="text-[8.2px] text-[#4B5563] leading-tight mt-0.5 pl-2"
                >
                  {{ item.subtitle }}
                </div>
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-1 text-center text-[8.8px]">
                {{ item.hsn }}
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-1 text-center text-[8.8px]">
                {{ item.gstRate }}%
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-1.5 text-right font-medium text-[9.2px] whitespace-nowrap">
                {{ formatQty(item.quantity) }} {{ item.unit }}
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-1.5 text-right text-[9.2px]">
                {{ formatINR(item.rate) }}
              </td>
              <td class="border-r border-[#111827] pt-2 pb-1 px-1 text-center text-[8.5px] uppercase">
                {{ item.unit }}
              </td>
              <td class="pt-2 pb-1 px-1.5 text-right font-semibold text-[9.3px]">
                {{ formatINR(lineAmount(item.quantity, item.rate)) }}
              </td>
            </tr>

            <tr v-for="tax in totals.taxRows" :key="tax.label" class="align-top">
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1 px-2 text-right font-semibold text-[9.2px]">
                {{ tax.label }}
              </td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1 text-center text-[8.2px] text-[#4B5563]">
                {{ tax.rate }}%
              </td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="py-1 px-1.5 text-right font-semibold text-[9.2px]">
                {{ formatINR(tax.amount) }}
              </td>
            </tr>

            <tr v-if="invoice.enableRoundOff && totals.roundOff !== 0" class="align-top">
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1 px-2 text-right text-[8.8px] text-[#4B5563]">
                Round Off
              </td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="border-r border-[#111827] py-1"></td>
              <td class="py-1 px-1.5 text-right text-[9px]">
                {{ totals.roundOff > 0 ? '+' : '' }}{{ formatINR(totals.roundOff) }}
              </td>
            </tr>

            <tr :style="{ height: spacerMinHeight }">
              <td class="border-r border-[#111827]"></td>
              <td class="border-r border-[#111827] align-bottom px-2 pb-2">
                <div v-if="invoice.notes" class="text-[8.2px] text-[#4B5563]">
                  Note: {{ invoice.notes }}
                </div>
              </td>
              <td class="border-r border-[#111827]"></td>
              <td class="border-r border-[#111827]"></td>
              <td class="border-r border-[#111827]"></td>
              <td class="border-r border-[#111827]"></td>
              <td class="border-r border-[#111827]"></td>
              <td></td>
            </tr>
          </tbody>

          <tfoot>
            <tr class="border-t border-b border-[#111827] font-semibold">
              <td class="border-r border-[#111827] py-1.5"></td>
              <td class="border-r border-[#111827] py-1.5 px-2 text-right text-[9.5px]">
                Total
              </td>
              <td class="border-r border-[#111827] py-1.5"></td>
              <td class="border-r border-[#111827] py-1.5"></td>
              <td class="border-r border-[#111827] py-1.5 px-1.5 text-right text-[9.2px] whitespace-nowrap">
                <template v-if="totals.uniformUnit">
                  {{ formatQty(totals.totalQuantity) }} {{ totals.uniformUnit }}
                </template>
                <template v-else>
                  {{ formatQty(totals.totalQuantity) }}
                </template>
              </td>
              <td class="border-r border-[#111827] py-1.5"></td>
              <td class="border-r border-[#111827] py-1.5"></td>
              <td class="py-1.5 px-1.5 text-right text-[10px] whitespace-nowrap">
                {{ formatINR(totals.grandTotal, true) }}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Amount Chargeable (in words) -->
        <div class="px-2.5 py-2 border-b border-[#111827] flex items-start justify-between gap-4">
          <div>
            <div class="text-[8.2px] text-[#4B5563]">Amount Chargeable (in words)</div>
            <div class="font-semibold text-[9.8px] text-[#111827] mt-0.5 leading-snug">
              {{ words }}
            </div>
          </div>
          <div class="text-[8.5px] text-[#4B5563] shrink-0 font-medium">
            E. &amp; O.E.
          </div>
        </div>

        <!-- Lower 2-Column Footer: PAN & Declaration | Bank & Signatory -->
        <div class="grid grid-cols-[1fr_1.05fr]">
          <div class="p-2.5 flex flex-col justify-between min-h-[120px]">
            <div class="text-[9.2px] mt-1 tabular-nums">
              <span class="text-[#374151]">Company's PAN</span>
              <span class="mx-3">:</span>
              <span class="font-semibold text-[#111827]">{{ company.pan }}</span>
            </div>

            <div class="mt-4">
              <div class="text-[8.6px] font-semibold underline underline-offset-2 mb-1">
                Declaration
              </div>
              <p class="text-[8.4px] leading-[1.42] text-[#374151]">
                {{ company.declaration }}
              </p>
            </div>
          </div>

          <div class="flex flex-col justify-between">
            <div class="p-2.5 text-[9px] leading-[1.45] tabular-nums">
              <div class="text-[8.6px] font-semibold text-[#374151] mb-0.5">
                Company's Bank Details
              </div>
              <table class="w-full border-collapse">
                <tbody>
                  <tr>
                    <td class="w-[104px] text-[#4B5563] py-0">A/c Holder's Name</td>
                    <td class="font-semibold text-[#111827] py-0">: {{ company.bankAccountHolder }}</td>
                  </tr>
                  <tr>
                    <td class="text-[#4B5563] py-0">Bank Name</td>
                    <td class="font-medium py-0">: {{ company.bankName }}</td>
                  </tr>
                  <tr>
                    <td class="text-[#4B5563] py-0">A/c No.</td>
                    <td class="font-medium py-0">: {{ company.bankAccountNo }}</td>
                  </tr>
                  <tr>
                    <td class="text-[#4B5563] py-0">Branch &amp; IFS Code</td>
                    <td class="font-medium py-0">: {{ company.bankBranchAndIfsc }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="border-t border-l border-[#111827] p-2 flex flex-col justify-between min-h-[70px] text-right">
              <div class="text-[8.8px] font-semibold text-[#111827]">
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
              <div class="text-[8.5px] font-medium text-[#374151]">
                Authorised Signatory
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer class="text-center pt-2 text-[8.6px] text-[#4B5563] font-medium">
        This is a Computer Generated Document
      </footer>
    </div>
  </article>
</template>
