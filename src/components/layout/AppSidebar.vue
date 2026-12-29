<script setup lang="ts">
import type { ActiveTab, CompanyProfile } from '@/types/billing'
import {
  LayoutDashboard,
  FilePlus2,
  ReceiptText,
  Package,
  Building2,
  Settings,
  ScanLine
} from 'lucide-vue-next'

defineProps<{
  activeTab: ActiveTab
  company: CompanyProfile
  invoiceCount: number
}>()

const emit = defineEmits<{
  (e: 'navigate', tab: ActiveTab): void
  (e: 'new-bill'): void
}>()

const navItems: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'editor', label: 'Bill Studio', icon: FilePlus2 },
  { id: 'invoices', label: 'Invoices', icon: ReceiptText },
  { id: 'catalog', label: 'Film Catalog', icon: Package },
  { id: 'buyers', label: 'Buyers', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: Settings }
]
</script>

<template>
  <aside
    class="no-print flex flex-col border-b border-slate-200/90 bg-white lg:h-screen lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:border-b-0 lg:border-r"
  >
    <!-- Brand masthead -->
    <div class="flex items-center gap-3 px-5 py-4 lg:py-5 border-b border-slate-100">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clinical-ink text-teal-300 shadow-sm"
      >
        <ScanLine class="h-5 w-5" :stroke-width="1.8" />
      </div>
      <div class="min-w-0">
        <p class="font-display text-[15px] font-semibold leading-tight tracking-tight text-clinical-ink truncate">
          {{ company.name }}
        </p>
        <p class="text-[11px] font-medium text-clinical-teal truncate">
          Medical Imaging Billing
        </p>
      </div>
    </div>

    <!-- Primary CTA -->
    <div class="hidden lg:block px-4 pt-4 pb-2">
      <button type="button" class="mf-btn-primary w-full py-2.5" @click="emit('new-bill')">
        <FilePlus2 class="h-4 w-4" />
        <span>New Bill</span>
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex lg:flex-col gap-1 overflow-x-auto px-3 py-2 lg:py-3 flex-1">
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        @click="emit('navigate', item.id)"
        class="flex items-center justify-between gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors"
        :class="
          activeTab === item.id
            ? 'bg-teal-50 text-clinical-teal-dark ring-1 ring-inset ring-teal-200/70'
            : 'text-slate-600 hover:bg-slate-50 hover:text-clinical-ink'
        "
      >
        <span class="flex items-center gap-2.5">
          <component
            :is="item.icon"
            class="h-4 w-4 shrink-0"
            :stroke-width="activeTab === item.id ? 2 : 1.75"
          />
          {{ item.label }}
        </span>
        <span
          v-if="item.id === 'invoices' && invoiceCount > 0"
          class="hidden lg:inline-flex items-center justify-center rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 tabular-nums"
        >
          {{ invoiceCount }}
        </span>
      </button>
    </nav>

    <!-- Footer status -->
    <div class="hidden lg:block border-t border-slate-100 px-4 py-3.5 text-[11px] text-slate-500">
      <div class="flex items-center gap-2 font-medium text-slate-700">
        <span class="h-2 w-2 rounded-full bg-emerald-500" />
        <span>Local-First · Offline Ready</span>
      </div>
      <p class="mt-1 font-mono text-[10px] text-slate-400">
        State {{ company.stateCode }} · {{ company.stateName }}
      </p>
    </div>
  </aside>
</template>
