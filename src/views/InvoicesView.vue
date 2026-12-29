<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CompanyProfile, Invoice, InvoiceStatus } from '@/types/billing'
import { calculateInvoiceTotals } from '@/domain/taxEngine'
import { formatINR, formatInvoiceDate } from '@/domain/formatters'
import { Search, FilePlus2, Printer, Copy, Trash2, Edit3, CheckCircle2 } from 'lucide-vue-next'

const props = defineProps<{
  company: CompanyProfile
  invoices: Invoice[]
}>()

const emit = defineEmits<{
  (e: 'new-bill'): void
  (e: 'edit', id: string): void
  (e: 'clone', id: string): void
  (e: 'delete', id: string): void
  (e: 'status', id: string, status: InvoiceStatus): void
  (e: 'print', invoice: Invoice): void
}>()

const search = ref('')
const statusFilter = ref<'all' | InvoiceStatus>('all')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return props.invoices.filter((inv) => {
    if (statusFilter.value !== 'all' && inv.status !== statusFilter.value) return false
    if (!q) return true
    return (
      inv.voucherNo.toLowerCase().includes(q) ||
      inv.buyer.name.toLowerCase().includes(q) ||
      inv.documentType.toLowerCase().includes(q)
    )
  })
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-semibold text-clinical-ink">
          Invoices &amp; Orders
        </h1>
        <p class="text-sm text-slate-600 mt-0.5">
          Search, duplicate, mark paid, or reprint any saved bill.
        </p>
      </div>
      <button type="button" class="mf-btn-primary" @click="emit('new-bill')">
        <FilePlus2 class="h-4 w-4" />
        <span>New Bill</span>
      </button>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative flex-1 min-w-[220px] max-w-md">
        <Search class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          v-model="search"
          type="text"
          class="mf-input pl-9"
          placeholder="Search voucher no., buyer, or doc type…"
        />
      </div>
      <select v-model="statusFilter" class="mf-select w-40">
        <option value="all">All Statuses</option>
        <option value="draft">Draft</option>
        <option value="issued">Issued</option>
        <option value="paid">Paid</option>
      </select>
    </div>

    <!-- Table -->
    <div class="rounded-2xl border border-slate-200 bg-white shadow-clinical overflow-hidden">
      <div v-if="filtered.length === 0" class="py-14 text-center text-sm text-slate-500">
        No matching invoices found.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm text-left border-collapse">
          <thead class="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-4 py-3">Voucher No.</th>
              <th class="px-4 py-3">Type</th>
              <th class="px-4 py-3">Buyer</th>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Grand Total</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="inv in filtered"
              :key="inv.id"
              class="hover:bg-slate-50/70 transition-colors"
            >
              <td class="px-4 py-3 font-mono font-semibold text-clinical-ink whitespace-nowrap">
                {{ inv.voucherNo }}
              </td>
              <td class="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                {{ inv.documentType }}
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-clinical-ink">{{ inv.buyer.name || 'Unnamed' }}</div>
                <div class="text-xs text-slate-500">{{ inv.buyer.stateName }} ({{ inv.buyer.stateCode }})</div>
              </td>
              <td class="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                {{ formatInvoiceDate(inv.date) }}
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize"
                  :class="
                    inv.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : inv.status === 'issued'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-amber-50 text-amber-700'
                  "
                >
                  {{ inv.status }}
                </span>
              </td>
              <td class="px-4 py-3 text-right font-mono font-semibold text-clinical-ink tabular-nums whitespace-nowrap">
                {{ formatINR(calculateInvoiceTotals(inv, company.stateCode).grandTotal, true) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end gap-1">
                  <button
                    v-if="inv.status !== 'paid'"
                    type="button"
                    class="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                    title="Mark Paid"
                    @click="emit('status', inv.id, 'paid')"
                  >
                    <CheckCircle2 class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-clinical-ink"
                    title="Edit"
                    @click="emit('edit', inv.id)"
                  >
                    <Edit3 class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-clinical-teal"
                    title="Print A4"
                    @click="emit('print', inv)"
                  >
                    <Printer class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-clinical-ink"
                    title="Duplicate"
                    @click="emit('clone', inv.id)"
                  >
                    <Copy class="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                    @click="emit('delete', inv.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
