<script setup lang="ts">
import type { CompanyProfile, Invoice } from '@/types/billing'
import BillSheetPrint from './BillSheetPrint.vue'
import { Printer, X } from 'lucide-vue-next'

defineProps<{
  open: boolean
  invoice: Invoice
  company: CompanyProfile
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function triggerPrint() {
  window.print()
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="no-print fixed inset-0 z-50 flex flex-col bg-[#1F2329]"
        role="dialog"
        aria-modal="true"
        aria-label="A4 Print Preview"
      >
        <!-- Quiet Top Bar -->
        <div class="flex items-center justify-between border-b border-white/10 bg-[#181B20] px-6 py-3 text-white">
          <div class="flex items-center gap-3">
            <span class="text-[14px] font-semibold">Print preview</span>
            <span class="text-[12px] text-[#9CA3AF] tabular-nums">{{ invoice.voucherNo }}</span>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="mf-btn-primary py-1.5"
              @click="triggerPrint"
            >
              <Printer class="h-4 w-4" :stroke-width="1.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#D1D5DB] transition-colors duration-150 hover:bg-white/10 hover:text-white"
              aria-label="Close preview"
              @click="emit('close')"
            >
              <X class="h-4 w-4" :stroke-width="1.5" />
            </button>
          </div>
        </div>

        <!-- Centered A4 Sheet -->
        <div class="flex-1 overflow-auto p-3 sm:p-8 flex justify-start sm:justify-center">
          <div class="shrink-0">
            <BillSheetPrint :invoice="invoice" :company="company" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
