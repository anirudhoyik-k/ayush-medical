<script setup lang="ts">
/**
 * Inspira-inspired subtle SpotlightCard with cursor-tracking radiograph teal glow.
 */
import { ref } from 'vue'
import { cn } from '@/lib/utils'

interface Props {
  class?: string
}

const props = defineProps<Props>()
const mouseX = ref(0)
const mouseY = ref(0)
const isHovered = ref(false)

function handleMouseMove(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  mouseX.value = e.clientX - rect.left
  mouseY.value = e.clientY - rect.top
}
</script>

<template>
  <div
    :class="
      cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-clinical transition-colors duration-200 hover:border-teal-200',
        props.class
      )
    "
    @mousemove="handleMouseMove"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <div
      class="no-print pointer-events-none absolute -inset-px transition-opacity duration-300"
      :style="{
        opacity: isHovered ? 1 : 0,
        background: `radial-gradient(320px circle at ${mouseX}px ${mouseY}px, rgba(15, 118, 110, 0.08), transparent 65%)`
      }"
    />
    <div class="relative z-10 h-full">
      <slot />
    </div>
  </div>
</template>
