<script setup lang="ts">
/**
 * Inspira-inspired quiet dot-grid background pattern for clinical precision.
 * Hidden automatically during print via .no-print.
 */
interface Props {
  size?: number
  radius?: number
  color?: string
}

withDefaults(defineProps<Props>(), {
  size: 22,
  radius: 1.05,
  color: 'rgba(15, 118, 110, 0.14)'
})
</script>

<template>
  <svg
    aria-hidden="true"
    class="no-print pointer-events-none absolute inset-0 h-full w-full"
    style="mask-image: radial-gradient(ellipse 85% 75% at 50% 0%, #000 55%, transparent 100%);"
  >
    <defs>
      <pattern
        id="medfilm-dot-grid"
        :width="size"
        :height="size"
        patternUnits="userSpaceOnUse"
      >
        <circle :cx="radius + 1" :cy="radius + 1" :r="radius" :fill="color" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#medfilm-dot-grid)" />
  </svg>
</template>
