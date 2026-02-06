<script setup lang="ts">
import type { DashNode } from '~/composables/useConstants'

interface Props {
  from: DashNode | undefined
  to: DashNode | undefined
}

const props = defineProps<Props>()

const getCenter = (node: DashNode) => {
  if (node.type === 'project') return { x: node.x + 64, y: node.y + 64 }
  if (node.type === 'team') return { x: node.x + 48, y: node.y + 48 }
  if (node.type === 'teamBoard') return { x: node.x + 170, y: node.y }
  return { x: node.x, y: node.y }
}

const path = computed(() => {
  if (!props.from || !props.to) return ''

  const p1 = getCenter(props.from)
  const p2 = getCenter(props.to)

  const dy = Math.abs(p2.y - p1.y)
  const curvature = Math.min(dy * 0.8, 150)

  return `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + curvature}, ${p2.x} ${p2.y - curvature}, ${p2.x} ${p2.y}`
})

const p1 = computed(() => props.from ? getCenter(props.from) : null)
const p2 = computed(() => props.to ? getCenter(props.to) : null)
</script>

<template>
  <svg
    v-if="from && to"
    class="absolute top-0 left-0 w-full h-full pointer-events-none overflow-visible"
    style="z-index: 0"
  >
    <path
      :d="path"
      fill="none"
      stroke="#4B5563"
      stroke-width="2"
      stroke-dasharray="4,4"
      class="opacity-40"
    />
    <circle v-if="p1" :cx="p1.x" :cy="p1.y" r="2" fill="#3B82F6" />
    <circle v-if="p2" :cx="p2.x" :cy="p2.y" r="2" fill="#3B82F6" />
  </svg>
</template>
