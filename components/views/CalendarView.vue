<script setup lang="ts">
import { ChevronLeft, ChevronRight, Plus } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { BoardElement, Task, ColorKey } from '~/composables/useConstants'
import { parseTaskDate } from '~/composables/useDateUtils'

interface Props {
  elements: BoardElement[]
  filterTeam: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  taskClick: [task: Task]
  addTask: [date: string]
}>()

const tasks = computed(() =>
  props.elements.filter(e => {
    if (e.type !== 'note') return false
    const task = e as Task
    const matchesTeam = props.filterTeam === 'Todos' || task.tags.includes(props.filterTeam)
    return matchesTeam && !!task.dueDate
  }) as Task[]
)

const today = new Date()
const currentMonth = ref(today.getMonth())
const currentYear = ref(today.getFullYear())

const daysInMonth = computed(() => new Date(currentYear.value, currentMonth.value + 1, 0).getDate())
const firstDay = computed(() => new Date(currentYear.value, currentMonth.value, 1).getDay())

const days = computed(() => Array.from({ length: daysInMonth.value }, (_, i) => i + 1))
const blanks = computed(() => Array.from({ length: firstDay.value }, (_, i) => i))

const monthYear = computed(() => {
  const date = new Date(currentYear.value, currentMonth.value)
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
})

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const isToday = (day: number) => {
  return day === today.getDate() &&
    currentMonth.value === today.getMonth() &&
    currentYear.value === today.getFullYear()
}

const getTasksForDay = (day: number) => {
  return tasks.value.filter(t => {
    const d = parseTaskDate(t.dueDate)
    if (!d) return false
    return d.getDate() === day &&
      d.getMonth() === currentMonth.value &&
      d.getFullYear() === currentYear.value
  })
}

const getTaskColor = (color: ColorKey) => {
  return COLORS[color]?.bg || COLORS.yellow.bg
}

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value--
  } else {
    currentMonth.value--
  }
}

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value++
  } else {
    currentMonth.value++
  }
}

const handleAddTask = (day: number) => {
  // Format date manually to avoid timezone issues
  const year = currentYear.value
  const month = String(currentMonth.value + 1).padStart(2, '0')
  const dayStr = String(day).padStart(2, '0')
  const dateStr = `${year}-${month}-${dayStr}`
  emit('addTask', dateStr)
}
</script>

<template>
  <div class="w-full h-full overflow-y-auto custom-scrollbar fade-in-up py-24">
    <div class="w-full max-w-5xl mx-auto px-6">
      <!-- Header -->
      <div class="mb-6 flex items-center justify-between">
        <h2 class="text-2xl font-bold text-white capitalize">{{ monthYear }}</h2>
        <div class="flex gap-2">
          <button
            @click="prevMonth"
            class="p-2.5 bg-[#27272A] rounded-xl text-gray-400 hover:text-white hover:bg-[#333] transition-colors"
          >
            <ChevronLeft :size="20" />
          </button>
          <button
            @click="nextMonth"
            class="p-2.5 bg-[#27272A] rounded-xl text-gray-400 hover:text-white hover:bg-[#333] transition-colors"
          >
            <ChevronRight :size="20" />
          </button>
        </div>
      </div>

      <!-- Calendar grid -->
      <div class="grid grid-cols-7 gap-px bg-[#27272A] border border-[#27272A] rounded-2xl overflow-hidden shadow-2xl">
        <!-- Week day headers -->
        <div
          v-for="d in weekDays"
          :key="d"
          class="bg-[#18181B] p-3 text-center text-xs font-bold text-gray-500 uppercase tracking-widest"
        >
          {{ d }}
        </div>

        <!-- Blank days -->
        <div
          v-for="b in blanks"
          :key="`blank-${b}`"
          class="bg-[#0F0F11] min-h-[130px]"
        />

        <!-- Days -->
        <div
          v-for="day in days"
          :key="day"
          class="bg-[#0F0F11] p-2 min-h-[130px] hover:bg-[#18181B] transition-colors group border-t border-[#27272A] flex flex-col"
        >
          <!-- Day number -->
          <span
            :class="[
              'text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full mb-2 flex-shrink-0',
              isToday(day) ? 'bg-blue-600 text-white' : 'text-gray-400'
            ]"
          >
            {{ day }}
          </span>

          <!-- Tasks -->
          <div class="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
            <div
              v-for="task in getTasksForDay(day)"
              :key="task.id"
              @click="emit('taskClick', task)"
              :style="{ backgroundColor: getTaskColor(task.color) }"
              class="px-2 py-1.5 rounded-md text-[10px] font-bold text-black/80 truncate cursor-pointer shadow-sm hover:scale-[1.02] transition-transform"
            >
              {{ task.content || 'Nova tarefa' }}
            </div>
          </div>

          <!-- Add button -->
          <button
            @click="handleAddTask(day)"
            class="w-full mt-1 py-1.5 rounded-lg text-gray-600 text-xs hover:bg-[#27272A] hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-1 flex-shrink-0"
          >
            <Plus :size="12" /> Adicionar
          </button>
        </div>
      </div>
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
