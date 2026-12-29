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
    compact?: boolean
    alignRight?: boolean
  }>(),
  {
    placeholder: 'Select',
    searchable: false,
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
  <div ref="rootRef" class="relative w-full" :class="isOpen ? 'z-40' : 'z-10'">
    <button
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="toggle"
      class="flex w-full items-center justify-between gap-2 rounded-lg border bg-white text-left font-sans transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
      :class="[
        compact ? 'px-2.5 py-2 sm:py-1.5 text-[13px] sm:text-[12px]' : 'px-3 py-2 text-[14px] sm:text-[13px]',
        isOpen
          ? 'border-[#0F766E] ring-2 focus:ring-[#0F766E]/15 ring-[#0F766E]/15'
          : 'border-black/10 hover:border-black/20'
      ]"
    >
      <span
        class="truncate tabular-nums"
        :class="selectedOption ? 'text-[#111827] font-medium' : 'text-[#9CA3AF]'"
      >
        {{ selectedOption ? selectedOption.label : placeholder }}
      </span>
      <ChevronDown
        class="h-4 w-4 shrink-0 text-[#6B7280] transition-transform duration-150"
        :stroke-width="1.5"
        :class="isOpen ? 'rotate-180 text-[#0F766E]' : ''"
      />
    </button>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="isOpen"
        role="listbox"
        class="absolute z-50 mt-1 min-w-full w-max max-w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-black/10 bg-white shadow-[0_8px_24px_-4px_rgba(17,24,39,0.12),0_2px_6px_-2px_rgba(17,24,39,0.06)]"
        :class="alignRight ? 'right-0' : 'left-0'"
      >
        <div v-if="searchable" class="border-b border-black/5 p-2">
          <div class="relative">
            <Search
              class="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9CA3AF]"
              :stroke-width="1.5"
            />
            <input
              ref="searchInputRef"
              v-model="query"
              type="text"
              placeholder="Search"
              class="w-full rounded-md border border-black/10 bg-[#F9FAFB] py-1.5 pl-8 pr-2.5 text-[12px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <ul class="max-h-60 overflow-y-auto p-1 space-y-0.5">
          <li v-if="filteredOptions.length === 0" class="px-3 py-2 text-[12px] text-[#6B7280] text-center">
            No matches
          </li>
          <li v-for="opt in filteredOptions" :key="String(opt.value)">
            <button
              type="button"
              role="option"
              :aria-selected="opt.value === modelValue"
              @click="choose(opt)"
              class="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors duration-150 tabular-nums"
              :class="
                opt.value === modelValue
                  ? 'bg-[#0F766E]/8 text-[#0F766E] font-medium'
                  : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827]'
              "
            >
              <div class="min-w-0">
                <div class="truncate">{{ opt.label }}</div>
                <div v-if="opt.sublabel" class="truncate text-[11px] font-normal text-[#6B7280] mt-0.5">
                  {{ opt.sublabel }}
                </div>
              </div>
              <Check
                v-if="opt.value === modelValue"
                class="h-3.5 w-3.5 shrink-0 text-[#0F766E]"
                :stroke-width="2"
              />
            </button>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>
