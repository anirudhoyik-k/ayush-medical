<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'

defineProps<{
  message: string | null
}>()
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="translate-y-3 opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-2 opacity-0"
  >
    <div
      v-if="message"
      role="status"
      aria-live="polite"
      class="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-teal-200 bg-clinical-ink px-4 py-2.5 text-sm font-medium text-white shadow-lg"
    >
      <CheckCircle2 class="h-4 w-4 text-teal-400 shrink-0" />
      <span>{{ message }}</span>
    </div>
  </Transition>
</template>
