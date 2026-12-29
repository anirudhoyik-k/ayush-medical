<script setup lang="ts">
import { computed } from 'vue'
import type { ActiveTab, CompanyProfile, Invoice } from '@/types/billing'
import { calculateInvoiceTotals } from '@/domain/taxEngine'
import { formatINR, formatInvoiceDate } from '@/domain/formatters'
import SpotlightCard from '@/components/ui/SpotlightCard.vue'
import NumberTicker from '@/components/ui/NumberTicker.vue'
import {
  FilePlus2,
  ReceiptText,
  IndianRupee,
  Clock,
  CheckCircle2,
  Printer,
  ArrowRight,
  Package,
  Building2
} from 'lucide-vue-next'

const props = defineProps<{
  company: CompanyProfile
  invoices: Invoice[]
  productCount: number
  buyerCount: number
}>()

const emit = defineEmits<{
  (e: 'new-bill'): void
  (e: 'navigate', tab: ActiveTab): void
  (e: 'edit-invoice', id: string): void
  (e: 'print-invoice', invoice: Invoice): void
}>()

const totalBilled = computed(() =>
  props.invoices.reduce(
    (sum, inv) => sum + calculateInvoiceTotals(inv, props.company.stateCode).grandTotal,
    0
  )
)

const paidTotal = computed(() =>
  props.invoices
    .filter((i) => i.status === 'paid')
    .reduce(
      (sum, inv) => sum + calculateInvoiceTotals(inv, props.company.stateCode).grandTotal,
      0
    )
)

const pendingCount = computed(
  () => props.invoices.filter((i) => i.status !== 'paid').length
)

const recentInvoices = computed(() => props.invoices.slice(0, 6))

const needsCompanySetup = computed(() =>
  props.company.gstin.includes('UPDATE') || props.company.pan.includes('UPDATE')
)
</script>

<template>
  <div class="space-y-6">
    <!-- Hero Header -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-clinical-teal">
          {{ company.tagline }}
        </p>
        <h1 class="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-clinical-ink mt-1">
          {{ company.name }}
        </h1>
        <p class="text-sm text-slate-600 mt-1">
          {{ company.subTagline }} · Clinical GST billing &amp; print-ready invoice desk.
        </p>
      </div>
      <div class="flex items-center gap-2.5">
        <button type="button" class="mf-btn-secondary" @click="emit('navigate', 'settings')">
          Company Profile
        </button>
        <button type="button" class="mf-btn-primary" @click="emit('new-bill')">
          <FilePlus2 class="h-4 w-4" />
          <span>Create New Bill</span>
        </button>
      </div>
    </div>

    <!-- Setup Callout -->
    <div
      v-if="needsCompanySetup"
      class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/80 px-5 py-3.5 text-sm"
    >
      <div>
        <p class="font-semibold text-clinical-teal-dark">
          Complete your MEDFILM DISTRIBUTOR profile before printing live GST invoices
        </p>
        <p class="text-teal-800/80 text-xs mt-0.5">
          Add your real address, GSTIN, PAN, bank details, and optional signature/stamp in Settings.
        </p>
      </div>
      <button type="button" class="mf-btn-primary py-1.5 text-xs" @click="emit('navigate', 'settings')">
        <span>Open Settings</span>
        <ArrowRight class="h-3.5 w-3.5" />
      </button>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <SpotlightCard class="p-5">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-semibold uppercase tracking-wider">Total Billed</span>
          <IndianRupee class="h-4 w-4 text-clinical-teal" />
        </div>
        <div class="mt-2 font-display text-2xl font-semibold text-clinical-ink">
          <NumberTicker :value="totalBilled" prefix="₹ " :decimals="2" indian-format />
        </div>
        <p class="mt-1 text-xs text-slate-500">Across {{ invoices.length }} saved documents</p>
      </SpotlightCard>

      <SpotlightCard class="p-5">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-semibold uppercase tracking-wider">Collected (Paid)</span>
          <CheckCircle2 class="h-4 w-4 text-emerald-600" />
        </div>
        <div class="mt-2 font-display text-2xl font-semibold text-clinical-ink">
          <NumberTicker :value="paidTotal" prefix="₹ " :decimals="2" indian-format />
        </div>
        <p class="mt-1 text-xs text-slate-500">Marked settled</p>
      </SpotlightCard>

      <SpotlightCard class="p-5">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-semibold uppercase tracking-wider">Pending / Drafts</span>
          <Clock class="h-4 w-4 text-amber-600" />
        </div>
        <div class="mt-2 font-display text-2xl font-semibold text-clinical-ink">
          <NumberTicker :value="pendingCount" />
        </div>
        <p class="mt-1 text-xs text-slate-500">Awaiting payment or print</p>
      </SpotlightCard>

      <SpotlightCard class="p-5">
        <div class="flex items-center justify-between text-slate-500">
          <span class="text-xs font-semibold uppercase tracking-wider">Catalog &amp; Buyers</span>
          <Package class="h-4 w-4 text-blue-600" />
        </div>
        <div class="mt-2 font-display text-2xl font-semibold text-clinical-ink">
          <NumberTicker :value="productCount" /> <span class="text-base font-sans font-normal text-slate-400">/</span>
          <NumberTicker :value="buyerCount" />
        </div>
        <p class="mt-1 text-xs text-slate-500">Supplies · Hospital buyers</p>
      </SpotlightCard>
    </div>

    <!-- Quick Links + Recent Bills -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Recent Invoices -->
      <div class="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-clinical overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 class="font-display text-lg font-semibold text-clinical-ink">Recent Bills</h2>
          <button
            type="button"
            class="text-xs font-semibold text-clinical-teal hover:underline"
            @click="emit('navigate', 'invoices')"
          >
            View all
          </button>
        </div>

        <div v-if="recentInvoices.length === 0" class="px-6 py-12 text-center">
          <ReceiptText class="mx-auto h-9 w-9 text-slate-300" :stroke-width="1.5" />
          <p class="mt-3 text-sm font-medium text-slate-700">No bills created yet</p>
          <p class="mt-1 text-xs text-slate-500">
            Create your first X-ray film invoice or sales order using your saved catalog.
          </p>
          <button type="button" class="mf-btn-primary mt-4 text-xs" @click="emit('new-bill')">
            <FilePlus2 class="h-3.5 w-3.5" />
            <span>Create First Bill</span>
          </button>
        </div>

        <div v-else class="divide-y divide-slate-100">
          <div
            v-for="inv in recentInvoices"
            :key="inv.id"
            class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="font-mono text-sm font-semibold text-clinical-ink hover:text-clinical-teal"
                  @click="emit('edit-invoice', inv.id)"
                >
                  {{ inv.voucherNo }}
                </button>
                <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 uppercase">
                  {{ inv.documentType }}
                </span>
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize"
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
              </div>
              <p class="text-xs text-slate-500 truncate mt-0.5">
                {{ inv.buyer.name || 'Unnamed Buyer' }} · {{ formatInvoiceDate(inv.date) }}
              </p>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-mono text-sm font-semibold text-clinical-ink tabular-nums">
                {{ formatINR(calculateInvoiceTotals(inv, company.stateCode).grandTotal, true) }}
              </span>
              <button
                type="button"
                class="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-teal-300 hover:text-clinical-teal"
                title="Print A4"
                @click="emit('print-invoice', inv)"
              >
                <Printer class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="space-y-3">
        <SpotlightCard
          class="p-4 cursor-pointer"
          @click="emit('navigate', 'catalog')"
        >
          <div class="flex items-start gap-3">
            <div class="rounded-lg bg-teal-50 p-2 text-clinical-teal">
              <Package class="h-5 w-5" />
            </div>
            <div>
              <h3 class="font-semibold text-sm text-clinical-ink">Manage Film Catalog</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Set wholesale &amp; retail prices, HSN codes, and GST rates for X-ray films &amp; chemicals.
              </p>
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard
          class="p-4 cursor-pointer"
          @click="emit('navigate', 'buyers')"
        >
          <div class="flex items-start gap-3">
            <div class="rounded-lg bg-blue-50 p-2 text-blue-700">
              <Building2 class="h-5 w-5" />
            </div>
            <div>
              <h3 class="font-semibold text-sm text-clinical-ink">Hospital &amp; Clinic Buyers</h3>
              <p class="text-xs text-slate-500 mt-0.5">
                Save repeat diagnostic centres, radiology clinics, and doctors for one-click billing.
              </p>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </div>
  </div>
</template>
