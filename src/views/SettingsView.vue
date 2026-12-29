<script setup lang="ts">
import { ref } from 'vue'
import type { CompanyProfile } from '@/types/billing'
import { INDIAN_STATES } from '@/data/indianStates'
import { Save, Download, Upload, Trash2 } from 'lucide-vue-next'

const props = defineProps<{
  company: CompanyProfile
  exportJson: () => string
}>()

const emit = defineEmits<{
  (e: 'save', next: Partial<CompanyProfile>): void
  (e: 'import', jsonText: string): void
  (e: 'notify', msg: string): void
}>()

const draft = ref<CompanyProfile>({ ...props.company })

function onStateChange(e: Event) {
  const code = (e.target as HTMLSelectElement).value
  const st = INDIAN_STATES.find((s) => s.code === code)
  if (st) {
    draft.value.stateCode = st.code
    draft.value.stateName = st.name
  }
}

function handleImageUpload(e: Event, field: 'logoDataUrl' | 'signatureDataUrl') {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 1024 * 1024 * 1.5) {
    emit('notify', 'Image too large — please keep under 1.5 MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    draft.value[field] = String(reader.result)
  }
  reader.readAsDataURL(file)
}

function saveSettings() {
  emit('save', { ...draft.value })
}

function downloadBackup() {
  const json = props.exportJson()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `medfilm-billing-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  emit('notify', 'Backup JSON downloaded')
}

function handleImport(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      emit('import', String(reader.result))
      draft.value = { ...props.company }
    } catch (err) {
      emit('notify', err instanceof Error ? err.message : 'Failed to import backup')
    }
  }
  reader.readAsText(file)
}
</script>

<template>
  <div class="space-y-6 max-w-4xl">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl sm:text-3xl font-semibold text-clinical-ink">
          Company Profile &amp; Backup
        </h1>
        <p class="text-sm text-slate-600 mt-0.5">
          These details appear on every printed A4 bill letterhead, tax grid, and bank footer.
        </p>
      </div>
      <button type="button" class="mf-btn-primary" @click="saveSettings">
        <Save class="h-4 w-4" />
        <span>Save Profile</span>
      </button>
    </div>

    <!-- Business Identity -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-clinical space-y-4">
      <h2 class="font-display text-lg font-semibold text-clinical-ink">Business Letterhead</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="mf-label">Business Name</label>
          <input v-model="draft.name" type="text" class="mf-input font-semibold" />
        </div>
        <div>
          <label class="mf-label">Primary Tagline</label>
          <input v-model="draft.tagline" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Supply Descriptor</label>
          <input v-model="draft.subTagline" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Voucher Prefix &amp; Next Number</label>
          <div class="flex gap-2">
            <input v-model="draft.voucherPrefix" type="text" class="mf-input font-mono flex-1" />
            <input v-model.number="draft.nextSequence" type="number" min="1" class="mf-input font-mono w-24" />
          </div>
        </div>
        <div>
          <label class="mf-label">Address Line 1</label>
          <input v-model="draft.addressLine1" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Address Line 2 (City / PIN)</label>
          <input v-model="draft.addressLine2" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Branch Line (Optional)</label>
          <input v-model="draft.branchLine" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Home State &amp; GST Code</label>
          <select :value="draft.stateCode" class="mf-select font-mono text-xs" @change="onStateChange">
            <option v-for="st in INDIAN_STATES" :key="st.code" :value="st.code">
              {{ st.code }} — {{ st.name }}
            </option>
          </select>
        </div>
        <div>
          <label class="mf-label">GSTIN / UIN</label>
          <input v-model="draft.gstin" type="text" class="mf-input font-mono uppercase" />
        </div>
        <div>
          <label class="mf-label">Company PAN</label>
          <input v-model="draft.pan" type="text" class="mf-input font-mono uppercase" />
        </div>
        <div>
          <label class="mf-label">E-Mail</label>
          <input v-model="draft.email" type="email" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Phone</label>
          <input v-model="draft.phone" type="tel" class="mf-input font-mono" />
        </div>
      </div>
    </section>

    <!-- Bank Details & Declaration -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-clinical space-y-4">
      <h2 class="font-display text-lg font-semibold text-clinical-ink">Bank Details &amp; Declaration</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="mf-label">A/c Holder's Name</label>
          <input v-model="draft.bankAccountHolder" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Bank Name</label>
          <input v-model="draft.bankName" type="text" class="mf-input" />
        </div>
        <div>
          <label class="mf-label">Account Number</label>
          <input v-model="draft.bankAccountNo" type="text" class="mf-input font-mono" />
        </div>
        <div>
          <label class="mf-label">Branch &amp; IFS Code</label>
          <input v-model="draft.bankBranchAndIfsc" type="text" class="mf-input font-mono" />
        </div>
        <div class="sm:col-span-2">
          <label class="mf-label">Invoice Declaration</label>
          <textarea v-model="draft.declaration" rows="2" class="mf-input" />
        </div>
      </div>
    </section>

    <!-- Logo & Authorised Signature -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-clinical space-y-4">
      <h2 class="font-display text-lg font-semibold text-clinical-ink">Logo &amp; Authorised Signature</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="rounded-xl border border-dashed border-slate-300 p-4 space-y-2">
          <label class="mf-label">Company Logo (Optional)</label>
          <div v-if="draft.logoDataUrl" class="flex items-center gap-3">
            <img :src="draft.logoDataUrl" alt="Logo preview" class="h-12 w-12 object-contain border rounded p-1 bg-white" />
            <button type="button" class="text-xs text-red-600 flex items-center gap-1 hover:underline" @click="draft.logoDataUrl = null">
              <Trash2 class="h-3.5 w-3.5" /> Remove
            </button>
          </div>
          <input type="file" accept="image/*" class="text-xs text-slate-600" @change="handleImageUpload($event, 'logoDataUrl')" />
        </div>

        <div class="rounded-xl border border-dashed border-slate-300 p-4 space-y-2">
          <label class="mf-label">Signature / Stamp Image (Optional)</label>
          <div v-if="draft.signatureDataUrl" class="flex items-center gap-3">
            <img :src="draft.signatureDataUrl" alt="Signature preview" class="h-12 object-contain border rounded p-1 bg-white" />
            <button type="button" class="text-xs text-red-600 flex items-center gap-1 hover:underline" @click="draft.signatureDataUrl = null">
              <Trash2 class="h-3.5 w-3.5" /> Remove
            </button>
          </div>
          <input type="file" accept="image/*" class="text-xs text-slate-600" @change="handleImageUpload($event, 'signatureDataUrl')" />
        </div>
      </div>
    </section>

    <!-- Local Storage Backup -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-clinical space-y-3">
      <h2 class="font-display text-lg font-semibold text-clinical-ink">Data Backup &amp; Restore</h2>
      <p class="text-xs text-slate-600">
        Your bills, buyers, catalog, and settings are stored safely in this browser. Download a JSON backup periodically so you can restore anytime or move computers.
      </p>
      <div class="flex flex-wrap items-center gap-3 pt-1">
        <button type="button" class="mf-btn-secondary" @click="downloadBackup">
          <Download class="h-4 w-4" />
          <span>Export Backup JSON</span>
        </button>
        <label class="mf-btn-secondary cursor-pointer">
          <Upload class="h-4 w-4" />
          <span>Import Backup JSON</span>
          <input type="file" accept="application/json" class="hidden" @change="handleImport" />
        </label>
      </div>
    </section>
  </div>
</template>
