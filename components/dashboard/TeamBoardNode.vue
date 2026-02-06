<script setup lang="ts">
import { Layers } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { DashNode, Column, Task, ColorKey } from '~/composables/useConstants'

interface Props {
  node: DashNode
  columns: Column[]
  tasks: Task[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  mousedown: [event: MouseEvent, node: DashNode]
  taskClick: [task: Task]
}>()

const handleMouseDown = (e: MouseEvent) => {
  e.stopPropagation()
  emit('mousedown', e, props.node)
}

const handleTaskClick = (e: MouseEvent, task: Task) => {
  e.stopPropagation()
  emit('taskClick', task)
}

const sortedColumns = computed(() => [...props.columns].sort((a, b) => a.x - b.x))

const getColumnTasks = (col: Column) => {
  return props.tasks.filter(t =>
    t.x > col.x &&
    t.x < col.x + col.width &&
    (props.node.team === 'Todos' || t.tags.includes(props.node.team || ''))
  )
}

const getColorDot = (colorKey: ColorKey | undefined) => {
  return COLORS[colorKey || 'gray'].dot
}
</script>

<template>
  <div
    @mousedown="handleMouseDown"
    :style="{ transform: `translate(${node.x}px, ${node.y}px)`, zIndex: 10 }"
    class="absolute bg-[#18181B] border border-[#333] rounded-xl shadow-2xl flex flex-col cursor-move overflow-hidden group hover:border-gray-500 transition-colors"
  >
    <div class="bg-[#202023] p-3 border-b border-[#333] flex justify-between items-center">
      <div class="flex items-center gap-2">
        <Layers :size="14" class="text-gray-500" />
        <span class="text-sm font-bold text-gray-200 select-none">{{ node.title }} Board</span>
      </div>
      <div class="flex gap-1">
        <div class="w-2 h-2 rounded-full bg-red-500/50" />
        <div class="w-2 h-2 rounded-full bg-yellow-500/50" />
        <div class="w-2 h-2 rounded-full bg-green-500/50" />
      </div>
    </div>

    <div class="p-3 flex gap-2">
      <div
        v-for="col in sortedColumns"
        :key="col.id"
        class="bg-[#0F0F11] rounded-lg p-2 border border-[#27272A] flex flex-col gap-1.5 min-h-[70px] min-w-[100px] flex-1"
      >
        <div class="flex items-center gap-1 mb-1 pb-1 border-b border-[#27272A]">
          <div :class="['w-1.5', 'h-1.5', 'rounded-full', getColorDot(col.colorKey)]" />
          <span class="text-[9px] font-bold text-gray-400 uppercase truncate flex-1 select-none">{{ col.title }}</span>
          <span class="ml-auto text-[9px] text-gray-600">{{ getColumnTasks(col).length }}</span>
        </div>
        <div class="space-y-1">
          <div
            v-for="task in getColumnTasks(col).slice(0, 3)"
            :key="task.id"
            @click="(e) => handleTaskClick(e, task)"
            class="bg-[#202023] p-1.5 rounded text-[9px] text-gray-300 truncate border-l-2 border-transparent hover:border-blue-500 transition-colors cursor-pointer select-none hover:bg-[#2A2A2E]"
            :title="task.content"
          >
            {{ task.content || 'Sem título' }}
          </div>
          <div
            v-if="getColumnTasks(col).length > 3"
            class="text-[8px] text-gray-600 text-center italic select-none"
          >
            + {{ getColumnTasks(col).length - 3 }} mais
          </div>
          <div
            v-if="getColumnTasks(col).length === 0"
            class="text-[8px] text-gray-700 text-center py-2 italic opacity-50 select-none"
          >
            Vazio
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
