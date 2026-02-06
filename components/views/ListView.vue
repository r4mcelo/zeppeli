<script setup lang="ts">
import { Clock, CheckSquare, MessageSquare } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { BoardElement, Column, Task, ColorKey } from '~/composables/useConstants'
import { useBoard } from '~/composables/useBoard'
import { parseTaskDate } from '~/composables/useDateUtils'

const { members } = useBoard()

interface Props {
  elements: BoardElement[]
  filterTeam: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  taskClick: [task: Task]
}>()

const columns = computed(() =>
  props.elements.filter(e => e.type === 'column').sort((a, b) => a.x - b.x) as Column[]
)

const tasks = computed(() =>
  props.elements.filter(e =>
    e.type === 'note' &&
    (props.filterTeam === 'Todos' || (e as Task).tags.includes(props.filterTeam))
  ) as Task[]
)

const getTasksInColumn = (col: Column) => {
  return tasks.value.filter(t => t.x >= col.x && t.x < col.x + col.width)
}

const getColorDot = (colorKey: ColorKey | undefined) => {
  return COLORS[colorKey || 'gray'].dot
}

const getTaskColorDot = (color: ColorKey) => {
  return COLORS[color].dot
}

const formatDate = (dateStr: string | null) => {
  const date = parseTaskDate(dateStr)
  if (!date) return null
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

const getAssignee = (assigneeId: string | null) => {
  if (!assigneeId) return null
  return members.value.find(m => m.id === assigneeId) || null
}

const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

const getChecklistStats = (task: Task) => {
  if (!task.checklist || task.checklist.length === 0) return null
  const completed = task.checklist.filter(i => i.done).length
  return { completed, total: task.checklist.length }
}

const isOverdue = (dateStr: string | null) => {
  const due = parseTaskDate(dateStr)
  if (!due) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  return due < today
}
</script>

<template>
  <div class="w-full h-full flex justify-center overflow-y-auto custom-scrollbar fade-in-up pt-24 pb-24">
    <div class="w-full max-w-4xl px-6 space-y-6">
      <template v-for="col in columns" :key="col.id">
        <div
          v-if="getTasksInColumn(col).length > 0"
          class="bg-[#18181B] border border-[#27272A] rounded-2xl overflow-hidden shadow-lg"
        >
          <div class="px-5 py-3 border-b border-[#27272A] bg-[#202023] flex items-center gap-3">
            <div :class="['w-3', 'h-3', 'rounded-full', getColorDot(col.colorKey)]" />
            <h3 class="font-bold text-gray-200">{{ col.title }}</h3>
            <span class="text-xs text-gray-500 font-mono bg-[#27272A] px-2 py-0.5 rounded-full">{{ getTasksInColumn(col).length }}</span>
          </div>
          <div class="divide-y divide-[#27272A]">
            <div
              v-for="task in getTasksInColumn(col)"
              :key="task.id"
              @click="emit('taskClick', task)"
              class="group flex items-center justify-between px-5 py-4 hover:bg-[#202023] transition-colors cursor-pointer"
            >
              <div class="flex items-center gap-4 flex-1 min-w-0">
                <div :class="['w-1', 'h-10', 'rounded-full', getTaskColorDot(task.color), 'flex-shrink-0']" />
                <div class="min-w-0">
                  <h4 class="text-gray-200 font-medium text-sm group-hover:text-blue-400 transition-colors truncate">
                    {{ task.content || 'Sem título' }}
                  </h4>
                  <div class="flex gap-1.5 mt-1 flex-wrap">
                    <span
                      v-for="tag in task.tags"
                      :key="tag"
                      class="text-[10px] bg-[#333] px-1.5 py-0.5 rounded text-gray-400"
                    >
                      {{ tag }}
                    </span>
                  </div>
                </div>
              </div>
              <!-- Metadata on right side -->
              <div class="flex items-center gap-4 text-xs text-gray-500 flex-shrink-0 ml-4">
                <!-- Due date -->
                <div
                  v-if="task.dueDate"
                  :class="['flex items-center gap-1.5', isOverdue(task.dueDate) ? 'text-red-400' : '']"
                  :title="'Prazo: ' + formatDate(task.dueDate)"
                >
                  <Clock :size="14" />
                  <span class="font-medium">{{ formatDate(task.dueDate) }}</span>
                </div>
                <!-- Checklist/subtasks -->
                <div
                  v-if="getChecklistStats(task)"
                  class="flex items-center gap-1.5"
                  title="Subtarefas"
                >
                  <CheckSquare :size="14" />
                  <span class="font-medium">{{ getChecklistStats(task)!.completed }}/{{ getChecklistStats(task)!.total }}</span>
                </div>
                <!-- Comments -->
                <div
                  v-if="task.comments && task.comments.length > 0"
                  class="flex items-center gap-1.5"
                  title="Comentários"
                >
                  <MessageSquare :size="14" />
                  <span class="font-medium">{{ task.comments.length }}</span>
                </div>
                <!-- Assignee -->
                <div
                  v-if="getAssignee(task.assigneeId)"
                  class="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#18181B]"
                  :title="getAssignee(task.assigneeId)!.name"
                >
                  {{ getInitials(getAssignee(task.assigneeId)!.name) }}
                </div>
                <div
                  v-else
                  class="w-7 h-7 rounded-full bg-[#333] flex items-center justify-center text-[10px] text-gray-500 border-2 border-[#18181B]"
                  title="Sem responsável"
                >
                  ?
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Empty state -->
      <div v-if="tasks.length === 0" class="text-center py-16">
        <p class="text-gray-500">Nenhuma tarefa encontrada</p>
      </div>
    </div>
  </div>
</template>
