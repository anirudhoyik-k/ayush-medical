<script setup lang="ts">
/**
 * Inspira-inspired eased NumberTicker with reduced-motion respect.
 */
import { ref, watch, onMounted } from 'vue'

interface Props {
  value: number
  duration?: number
  prefix?: string
  suffix?: string
  decimals?: number
  indianFormat?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  duration: 650,
  prefix: '',
  suffix: '',
  decimals: 0,
  indianFormat: false
})

const displayValue = ref(props.value)
let rafId: number | null = null

function formatOut(v: number): string {
  if (props.indianFormat) {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: props.decimals,
      maximumFractionDigits: props.decimals
    }).format(v)
  }
  return v.toFixed(props.decimals)
}

function animateTo(target: number) {
  if (rafId !== null) cancelAnimationFrame(rafId)

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (prefersReduced || props.duration <= 0) {
    displayValue.value = target
    return
  }

  const start = displayValue.value
  const delta = target - start
  const startTime = performance.now()

  const step = (now: number) => {
    const elapsed = now - startTime
    const t = Math.min(elapsed / props.duration, 1)
    // Cubic ease-out
    const eased = 1 - Math.pow(1 - t, 3)
    displayValue.value = start + delta * eased
    if (t < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      displayValue.value = target
    }
  }
  rafId = requestAnimationFrame(step)
}

onMounted(() => {
  const target = props.value
  displayValue.value = 0
  animateTo(target)
})

watch(
  () => props.value,
  (val) => animateTo(val)
)
</script>

<template>
  <span class="tabular-nums">{{ prefix }}{{ formatOut(displayValue) }}{{ suffix }}</span>
</template>
