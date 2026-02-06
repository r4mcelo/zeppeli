<script setup lang="ts">
import { Columns, List as ListIcon, GanttChartSquare, Calendar as CalendarIcon } from 'lucide-vue-next'

type ViewMode = 'board' | 'list' | 'timeline' | 'calendar'

interface Props {
  viewMode: ViewMode
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:viewMode': [mode: ViewMode]
}>()

const views = [
  { id: 'board' as const, label: 'Quadro', icon: Columns },
  { id: 'list' as const, label: 'Lista', icon: ListIcon },
  { id: 'timeline' as const, label: 'Timeline', icon: GanttChartSquare },
  { id: 'calendar' as const, label: 'Calendário', icon: CalendarIcon },
]
</script>

<template>
  <div class="bg-[#1F1F22] p-1 rounded-xl border border-[#333] flex items-center shadow-lg fade-in-up">
    <button
      v-for="view in views"
      :key="view.id"
      @click="emit('update:viewMode', view.id)"
      :class="[
        'flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all',
        viewMode === view.id
          ? 'bg-[#333] text-white shadow-md'
          : 'text-gray-500 hover:text-gray-300 hover:bg-[#2A2A2E]'
      ]"
    >
      <component :is="view.icon" :size="14" />
      {{ view.label }}
    </button>
  </div>
</template>
