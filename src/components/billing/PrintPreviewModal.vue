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
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="no-print fixed inset-0 z-50 flex flex-col bg-[#080f1a]/88 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-label="A4 Print Preview"
      >
        <!-- Top Bar -->
        <div class="flex items-center justify-between border-b border-white/10 bg-[#0b1526]/90 px-5 py-3 text-white">
          <div class="flex items-center gap-3">
            <span class="font-display text-base font-semibold tracking-tight">A4 Print Preview</span>
            <span class="rounded-md border border-teal-400/25 bg-teal-400/10 px-2 py-0.5 font-mono text-xs text-teal-200">
              {{ invoice.voucherNo }}
            </span>
          </div>
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              class="mf-btn-teal py-1.5 text-sm"
              @click="triggerPrint"
            >
              <Printer class="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-xl border border-white/15 p-2 text-slate-200 transition-colors hover:bg-white/10"
              aria-label="Close preview"
              @click="emit('close')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Scrollable Lightbox A4 Sheet -->
        <div class="flex-1 overflow-auto p-6 sm:p-10 flex justify-center lightbox-desk">
          <Transition
            appear
            enter-active-class="transition duration-500 cubic-bezier(0.22,1,0.36,1)"
            enter-from-class="opacity-0 scale-95 translate-y-4"
            enter-to-class="opacity-100 scale-100 translate-y-0"
          >
            <div class="shrink-0">
              <BillSheetPrint :invoice="invoice" :company="company" />
            </div>
          </Transition>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
