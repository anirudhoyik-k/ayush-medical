<script setup lang="ts">
import type { Buyer, CompanyProfile, Invoice, Product } from '@/types/billing'
import InvoiceEditor from '@/components/billing/InvoiceEditor.vue'
import BillSheetPrint from '@/components/billing/BillSheetPrint.vue'

defineProps<{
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
</script>

<template>
  <div class="grid grid-cols-1 2xl:grid-cols-[minmax(520px,1fr)_540px] gap-6 items-start">
    <!-- Left: Interactive Form -->
    <InvoiceEditor
      :invoice="invoice"
      :company="company"
      :buyers="buyers"
      :products="products"
      @save="(s) => emit('save', s)"
      @preview="emit('preview')"
      @print="emit('print')"
    />

    <!-- Right: Live Scaled A4 Preview (sticky on wide screens) -->
    <div class="hidden 2xl:block sticky top-6">
      <div class="mb-2 flex items-center justify-between px-1">
        <span class="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          Live A4 Print Preview
        </span>
        <span class="font-mono text-[11px] text-slate-400">210 × 297 mm</span>
      </div>
      <div
        class="rounded-2xl border border-slate-200 bg-slate-200/60 p-4 overflow-hidden flex justify-center"
        style="height: calc(100vh - 88px);"
      >
        <div
          class="origin-top"
          style="transform: scale(0.62); width: 210mm;"
        >
          <BillSheetPrint :invoice="invoice" :company="company" />
        </div>
      </div>
    </div>
  </div>
</template>
