<script setup lang="ts">
import { COLORS, type BoardElement, type Column, type Task, type ColorKey } from '~/composables/useConstants'

interface Props {
  elements: BoardElement[]
}

const props = defineProps<Props>()

const tasks = computed(() => props.elements.filter(e => e.type === 'note') as Task[])
const columns = computed(() => props.elements.filter(e => e.type === 'column').sort((a, b) => a.x - b.x) as Column[])
const total = computed(() => tasks.value.length)

const getTaskCount = (col: Column) => {
  return tasks.value.filter(t => t.x > col.x && t.x < col.x + col.width).length
}

const getColorClass = (colorKey: ColorKey) => {
  return COLORS[colorKey]?.text || 'text-gray-400'
}
</script>

<template>
  <div class="flex items-center gap-6 fade-in-up">
    <div class="flex flex-col items-center">
      <span class="text-3xl font-extrabold text-white">{{ total }}</span>
      <span class="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">TOTAL</span>
    </div>
    <div
      v-for="col in columns"
      :key="col.id"
      class="flex flex-col items-center"
    >
      <span :class="['text-3xl font-extrabold', getColorClass(col.colorKey)]">{{ getTaskCount(col) }}</span>
      <span class="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1 max-w-[80px] truncate">{{ col.title.toUpperCase() }}</span>
    </div>
  </div>
</template>
