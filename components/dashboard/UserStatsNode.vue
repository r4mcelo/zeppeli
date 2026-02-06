<script setup lang="ts">
import { BarChart3 } from 'lucide-vue-next'
import type { DashNode, Task, Member } from '~/composables/useConstants'

interface Props {
  node: DashNode
  tasks: Task[]
  members: Member[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  mousedown: [event: MouseEvent, node: DashNode]
}>()

const handleMouseDown = (e: MouseEvent) => {
  e.stopPropagation()
  emit('mousedown', e, props.node)
}

// Calculate tasks per user
const userTaskStats = computed(() => {
  const stats = props.members.map(member => {
    const taskCount = props.tasks.filter(t => t.assigneeId === member.id).length
    return {
      id: member.id,
      name: member.name,
      avatar: member.avatar,
      count: taskCount
    }
  })
  // Sort by task count descending
  return stats.sort((a, b) => b.count - a.count)
})

const maxTasks = computed(() => {
  const max = Math.max(...userTaskStats.value.map(u => u.count), 1)
  return max
})

const unassignedCount = computed(() => {
  return props.tasks.filter(t => !t.assigneeId).length
})

const getBarWidth = (count: number) => {
  return `${(count / maxTasks.value) * 100}%`
}

const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}
</script>

<template>
  <div
    @mousedown="handleMouseDown"
    :style="{ transform: `translate(${node.x}px, ${node.y}px)`, width: '280px', zIndex: 10 }"
    class="absolute bg-[#18181B] border border-[#333] rounded-xl shadow-2xl flex flex-col cursor-move overflow-hidden group hover:border-gray-500 transition-colors"
  >
    <div class="bg-[#202023] p-3 border-b border-[#333] flex justify-between items-center">
      <div class="flex items-center gap-2">
        <BarChart3 :size="14" class="text-purple-400" />
        <span class="text-sm font-bold text-gray-200 select-none">Tasks por Membro</span>
      </div>
      <div class="text-[10px] text-gray-500 font-medium">
        {{ members.length }} membros
      </div>
    </div>

    <div class="p-3 space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
      <!-- No members state -->
      <div v-if="members.length === 0" class="py-4 text-center">
        <p class="text-xs text-gray-500">Nenhum membro no projeto</p>
      </div>

      <!-- User stats -->
      <div
        v-for="user in userTaskStats"
        :key="user.id"
        class="flex items-center gap-2"
      >
        <div class="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
          <span class="text-[8px] font-bold text-white">{{ getInitials(user.name) }}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between mb-0.5">
            <span class="text-[10px] text-gray-300 truncate">{{ user.name }}</span>
            <span class="text-[10px] font-bold text-gray-400 ml-2">{{ user.count }}</span>
          </div>
          <div class="h-1.5 bg-[#27272A] rounded-full overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
              :style="{ width: getBarWidth(user.count) }"
            />
          </div>
        </div>
      </div>

      <!-- Unassigned tasks -->
      <div v-if="unassignedCount > 0" class="flex items-center gap-2 pt-2 border-t border-[#27272A] mt-2">
        <div class="w-6 h-6 rounded-full bg-[#27272A] flex items-center justify-center flex-shrink-0">
          <span class="text-[8px] text-gray-500">?</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between mb-0.5">
            <span class="text-[10px] text-gray-500 truncate">Sem responsavel</span>
            <span class="text-[10px] font-bold text-gray-500 ml-2">{{ unassignedCount }}</span>
          </div>
          <div class="h-1.5 bg-[#27272A] rounded-full overflow-hidden">
            <div
              class="h-full bg-gray-600 rounded-full transition-all duration-300"
              :style="{ width: getBarWidth(unassignedCount) }"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Total footer -->
    <div class="bg-[#0F0F11] p-2 border-t border-[#27272A] flex justify-between items-center">
      <span class="text-[10px] text-gray-500">Total de tasks</span>
      <span class="text-sm font-bold text-white">{{ tasks.length }}</span>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #333;
  border-radius: 2px;
}
</style>
