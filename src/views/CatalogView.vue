<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { Product } from '@/types/billing'
import { formatINR } from '@/domain/formatters'
import { Plus, Trash2, Edit3, X } from 'lucide-vue-next'

defineProps<{
  products: Product[]
}>()

const emit = defineEmits<{
  (e: 'save', product: Omit<Product, 'id'> & { id?: string }): void
  (e: 'delete', id: string): void
}>()

const showForm = ref(false)
const editingId = ref<string | undefined>(undefined)

const form = reactive<Omit<Product, 'id'>>({
  name: '',
  subtitle: '',
  hsn: '37011010',
  gstRate: 5,
  unit: 'PKT',
  wholesaleRate: 0,
  retailRate: 0,
  category: 'X-Ray Films'
})

function openNew() {
  editingId.value = undefined
  Object.assign(form, {
    name: '',
    subtitle: '',
    hsn: '37011010',
    gstRate: 5,
    unit: 'PKT',
    wholesaleRate: 0,
    retailRate: 0,
    category: 'X-Ray Films'
  })
  showForm.value = true
}

function openEdit(p: Product) {
  editingId.value = p.id
  Object.assign(form, {
    name: p.name,
    subtitle: p.subtitle,
    hsn: p.hsn,
    gstRate: p.gstRate,
    unit: p.unit,
    wholesaleRate: p.wholesaleRate,
    retailRate: p.retailRate,
    category: p.category
  })
  showForm.value = true
}

function submit() {
  if (!form.name.trim()) return
  emit('save', { ...form, id: editingId.value })
  showForm.value = false
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-semibold text-clinical-ink">
          X-Ray Film &amp; Supply Catalog
        </h1>
        <p class="text-sm text-slate-600 mt-0.5">
          Maintain wholesale and retail rates, HSN codes, and GST slabs for instant billing.
        </p>
      </div>
      <button type="button" class="mf-btn-primary" @click="openNew">
        <Plus class="h-4 w-4" />
        <span>Add Product</span>
      </button>
    </div>

    <!-- Add/Edit Form -->
    <form
      v-if="showForm"
      class="rounded-2xl border border-teal-200 bg-white p-5 shadow-clinical space-y-4"
      @submit.prevent="submit"
    >
      <div class="flex items-center justify-between">
        <h2 class="font-display text-lg font-semibold">
          {{ editingId ? 'Edit Product' : 'New Medical Supply Item' }}
        </h2>
        <button type="button" class="text-slate-400 hover:text-slate-600" @click="showForm = false">
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="sm:col-span-2">
          <label class="mf-label">Product Name</label>
          <input v-model="form.name" required type="text" class="mf-input" placeholder="Medical X-Ray Film 8 × 10 Inch" />
        </div>
        <div class="sm:col-span-2">
          <label class="mf-label">Technical Subtitle</label>
          <input v-model="form.subtitle" type="text" class="mf-input" placeholder="Pack of 100 Sheets · Diagnostic Grade" />
        </div>
        <div>
          <label class="mf-label">Category</label>
          <input v-model="form.category" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">HSN / SAC</label>
          <input v-model="form.hsn" type="text" class="mf-input font-mono" />
        </div>
        <div>
          <label class="mf-label">GST Rate %</label>
          <select v-model.number="form.gstRate" class="mf-select font-mono">
            <option :value="0">0%</option>
            <option :value="5">5%</option>
            <option :value="12">12%</option>
            <option :value="18">18%</option>
            <option :value="28">28%</option>
          </select>
        </div>
        <div>
          <label class="mf-label">Unit</label>
          <input v-model="form.unit" type="text" class="mf-input font-mono uppercase" placeholder="PKT / BOX / CAN" />
        </div>
        <div>
          <label class="mf-label">Wholesale Rate (₹)</label>
          <input v-model.number="form.wholesaleRate" type="number" min="0" step="0.01" class="mf-input font-mono tabular-nums" />
        </div>
        <div>
          <label class="mf-label">Retail Rate (₹)</label>
          <input v-model.number="form.retailRate" type="number" min="0" step="0.01" class="mf-input font-mono tabular-nums" />
        </div>
      </div>

      <div class="flex justify-end gap-2">
        <button type="button" class="mf-btn-secondary" @click="showForm = false">Cancel</button>
        <button type="submit" class="mf-btn-primary">Save Product</button>
      </div>
    </form>

    <!-- Catalog Table -->
    <div class="rounded-2xl border border-slate-200 bg-white shadow-clinical overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left border-collapse">
          <thead class="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-4 py-3">Item Description</th>
              <th class="px-4 py-3">Category</th>
              <th class="px-4 py-3">HSN</th>
              <th class="px-4 py-3">GST</th>
              <th class="px-4 py-3 text-right">Wholesale</th>
              <th class="px-4 py-3 text-right">Retail</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="p in products" :key="p.id" class="hover:bg-slate-50/60">
              <td class="px-4 py-3">
                <div class="font-semibold text-clinical-ink">{{ p.name }}</div>
                <div class="text-xs text-slate-500">{{ p.subtitle }}</div>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600">{{ p.category }}</td>
              <td class="px-4 py-3 font-mono text-xs">{{ p.hsn }}</td>
              <td class="px-4 py-3 font-mono text-xs">{{ p.gstRate }}%</td>
              <td class="px-4 py-3 text-right font-mono font-semibold text-clinical-teal-dark tabular-nums whitespace-nowrap">
                {{ formatINR(p.wholesaleRate, true) }} <span class="text-[10px] text-slate-400">/{{ p.unit }}</span>
              </td>
              <td class="px-4 py-3 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                {{ formatINR(p.retailRate, true) }} <span class="text-[10px] text-slate-400">/{{ p.unit }}</span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button type="button" class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" @click="openEdit(p)">
                  <Edit3 class="h-4 w-4" />
                </button>
                <button type="button" class="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" @click="emit('delete', p.id)">
                  <Trash2 class="h-4 w-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
