<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronDown, Check, Search } from 'lucide-vue-next'

export interface SelectOption {
  value: string | number
  label: string
  sublabel?: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: SelectOption[]
    placeholder?: string
    searchable?: boolean
    mono?: boolean
    compact?: boolean
    alignRight?: boolean
  }>(),
  {
    placeholder: 'Select…',
    searchable: false,
    mono: false,
    compact: false,
    alignRight: false
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number): void
}>()

const isOpen = ref(false)
const query = ref('')
const rootRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)

const selectedOption = computed(() =>
  props.options.find((opt) => opt.value === props.modelValue)
)

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(q) ||
      (opt.sublabel?.toLowerCase().includes(q) ?? false)
  )
})

function toggle() {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    query.value = ''
    if (props.searchable) {
      nextTick(() => searchInputRef.value?.focus())
    }
  }
}

function choose(opt: SelectOption) {
  emit('update:modelValue', opt.value)
  isOpen.value = false
  query.value = ''
}

function handleClickOutside(e: MouseEvent) {
  if (!isOpen.value) return
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    isOpen.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="rootRef" class="relative w-full">
    <button
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="toggle"
      class="flex w-full items-center justify-between gap-2 rounded-lg border bg-white text-left transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
      :class="[
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        mono ? 'font-mono' : 'font-sans',
        isOpen
          ? 'border-clinical-teal ring-4 ring-teal-500/10'
          : 'border-slate-200/90 hover:border-slate-300'
      ]"
    >
      <span
        class="truncate"
        :class="selectedOption ? 'text-clinical-ink font-medium' : 'text-slate-400'"
      >
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <ChevronDown
        class="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200"
        :class="isOpen ? 'rotate-180 text-clinical-teal' : ''"
      />
    </button>

    <Transition
      enter-active-class="transition duration-180 ease-out"
      enter-from-class="opacity-0 -translate-y-1.5 scale-[0.98]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-120 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-1 scale-[0.98]"
    >
      <div
        v-if="isOpen"
        role="listbox"
        class="absolute z-50 mt-1.5 min-w-full overflow-hidden rounded-xl border border-slate-200/90 bg-white/98 backdrop-blur-xl shadow-[0_14px_36px_-10px_rgba(11,21,38,0.18),0_2px_6px_-1px_rgba(11,21,38,0.06)]"
        :class="alignRight ? 'right-0' : 'left-0'"
      >
        <div v-if="searchable" class="border-b border-slate-100 p-2">
          <div class="relative">
            <Search class="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              ref="searchInputRef"
              v-model="query"
              type="text"
              placeholder="Search…"
              class="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-2.5 text-xs text-clinical-ink placeholder:text-slate-400 focus:border-clinical-teal focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <ul class="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
          <li v-if="filteredOptions.length === 0" class="px-3 py-2 text-xs text-slate-400 text-center">
            No matches found
          </li>
          <li v-for="opt in filteredOptions" :key="String(opt.value)">
            <button
              type="button"
              role="option"
              :aria-selected="opt.value === modelValue"
              @click="choose(opt)"
              class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors"
              :class="[
                mono ? 'font-mono' : 'font-sans',
                opt.value === modelValue
                  ? 'bg-teal-50 text-clinical-teal-dark font-semibold'
                  : 'text-slate-700 hover:bg-slate-100/80 hover:text-clinical-ink'
              ]"
            >
              <div class="min-w-0">
                <div class="truncate">{{ opt.label }}</div>
                <div v-if="opt.sublabel" class="truncate text-[10.5px] font-normal text-slate-400 mt-0.5">
                  {{ opt.sublabel }}
                </div>
              </div>
              <Check
                v-if="opt.value === modelValue"
                class="h-3.5 w-3.5 shrink-0 text-clinical-teal"
              />
            </button>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>
