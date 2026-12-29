<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { Buyer } from '@/types/billing'
import { INDIAN_STATES } from '@/data/indianStates'
import { Plus, Trash2, Edit3, X } from 'lucide-vue-next'

defineProps<{
  buyers: Buyer[]
}>()

const emit = defineEmits<{
  (e: 'save', buyer: Omit<Buyer, 'id'> & { id?: string }): void
  (e: 'delete', id: string): void
}>()

const showForm = ref(false)
const editingId = ref<string | undefined>(undefined)

const form = reactive<Omit<Buyer, 'id'>>({
  name: '',
  facility: '',
  address: '',
  cityPin: '',
  stateName: 'Madhya Pradesh',
  stateCode: '23',
  gstin: '',
  idNumber: '',
  contactPerson: '',
  phone: '',
  defaultTier: 'wholesale'
})

function onStateChange(e: Event) {
  const code = (e.target as HTMLSelectElement).value
  const st = INDIAN_STATES.find((s) => s.code === code)
  if (st) {
    form.stateCode = st.code
    form.stateName = st.name
  }
}

function openNew() {
  editingId.value = undefined
  Object.assign(form, {
    name: '',
    facility: '',
    address: '',
    cityPin: '',
    stateName: 'Madhya Pradesh',
    stateCode: '23',
    gstin: '',
    idNumber: '',
    contactPerson: '',
    phone: '',
    defaultTier: 'wholesale'
  })
  showForm.value = true
}

function openEdit(b: Buyer) {
  editingId.value = b.id
  Object.assign(form, {
    name: b.name,
    facility: b.facility,
    address: b.address,
    cityPin: b.cityPin,
    stateName: b.stateName,
    stateCode: b.stateCode,
    gstin: b.gstin,
    idNumber: b.idNumber,
    contactPerson: b.contactPerson,
    phone: b.phone,
    defaultTier: b.defaultTier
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
          Buyers &amp; Hospitals
        </h1>
        <p class="text-sm text-slate-600 mt-0.5">
          Save diagnostic centres, hospitals, clinics, and doctors for faster invoicing.
        </p>
      </div>
      <button type="button" class="mf-btn-primary" @click="openNew">
        <Plus class="h-4 w-4" />
        <span>Add Buyer</span>
      </button>
    </div>

    <form
      v-if="showForm"
      class="rounded-2xl border border-teal-200 bg-white p-5 shadow-clinical space-y-4"
      @submit.prevent="submit"
    >
      <div class="flex items-center justify-between">
        <h2 class="font-display text-lg font-semibold">
          {{ editingId ? 'Edit Buyer' : 'New Buyer Account' }}
        </h2>
        <button type="button" class="text-slate-400 hover:text-slate-600" @click="showForm = false">
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label class="mf-label">Buyer / Hospital Name</label>
          <input v-model="form.name" required type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Department / Facility</label>
          <input v-model="form.facility" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Default Price Tier</label>
          <select v-model="form.defaultTier" class="mf-select">
            <option value="wholesale">Wholesale</option>
            <option value="retail">Retail</option>
          </select>
        </div>
        <div>
          <label class="mf-label">Street Address</label>
          <input v-model="form.address" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">City &amp; PIN</label>
          <input v-model="form.cityPin" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">State &amp; GST Code</label>
          <select :value="form.stateCode" class="mf-select font-mono text-xs" @change="onStateChange">
            <option v-for="st in INDIAN_STATES" :key="st.code" :value="st.code">
              {{ st.code }} — {{ st.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="mf-label">GSTIN / UIN</label>
          <input v-model="form.gstin" type="text" class="mf-input font-mono uppercase" />
        </div>
        <div>
          <label class="mf-label">Contact Person</label>
          <input v-model="form.contactPerson" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Phone</label>
          <input v-model="form.phone" type="tel" class="mf-input font-mono" />
        </div>
      </div>

      <div class="flex justify-end gap-2">
        <button type="button" class="mf-btn-secondary" @click="showForm = false">Cancel</button>
        <button type="submit" class="mf-btn-primary">Save Buyer</button>
      </div>
    </form>

    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div
        v-for="b in buyers"
        :key="b.id"
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-clinical flex flex-col justify-between gap-3"
      >
        <div>
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="font-semibold text-clinical-ink">{{ b.name }}</h3>
              <p v-if="b.facility" class="text-xs text-slate-500">{{ b.facility }}</p>
            </div>
            <span class="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-clinical-teal-dark">
              {{ b.defaultTier }}
            </span>
          </div>
          <div class="mt-2.5 text-xs text-slate-600 space-y-0.5">
            <p v-if="b.address">{{ b.address }}</p>
            <p v-if="b.cityPin">{{ b.cityPin }}</p>
            <p class="font-mono text-[11px] text-slate-500">
              {{ b.stateName }} (Code {{ b.stateCode }})
            </p>
            <p v-if="b.contactPerson || b.phone" class="pt-1 text-slate-700">
              {{ b.contactPerson }} <span v-if="b.phone" class="font-mono">· {{ b.phone }}</span>
            </p>
          </div>
        </div>
        <div class="flex justify-end gap-1 border-t border-slate-100 pt-2">
          <button type="button" class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" @click="openEdit(b)">
            <Edit3 class="h-4 w-4" />
          </button>
          <button type="button" class="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" @click="emit('delete', b.id)">
            <Trash2 class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
