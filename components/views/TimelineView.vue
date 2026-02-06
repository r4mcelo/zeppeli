<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { BoardElement, Column, Task, ColorKey } from '~/composables/useConstants'
import { parseTaskDate } from '~/composables/useDateUtils'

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

const today = new Date()
const currentMonth = ref(today.getMonth())
const currentYear = ref(today.getFullYear())

const daysInMonth = computed(() => new Date(currentYear.value, currentMonth.value + 1, 0).getDate())

const tasks = computed(() =>
  props.elements.filter(e => {
    if (e.type !== 'note') return false
    const task = e as Task
    const matchesTeam = props.filterTeam === 'Todos' || task.tags.includes(props.filterTeam)
    const due = parseTaskDate(task.dueDate)
    if (!due) return false
    return matchesTeam &&
      due.getMonth() === currentMonth.value &&
      due.getFullYear() === currentYear.value
  }) as Task[]
)

const getTasksInColumn = (col: Column) => {
  return tasks.value.filter(t => t.x >= col.x && t.x < col.x + col.width && t.dueDate)
}

const days = computed(() => {
  return Array.from({ length: daysInMonth.value }, (_, i) => {
    const d = new Date(currentYear.value, currentMonth.value, i + 1)
    return {
      day: i + 1,
      weekday: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      isToday: d.toDateString() === today.toDateString(),
      isWeekend: d.getDay() === 0 || d.getDay() === 6
    }
  })
})

const monthYear = computed(() =>
  new Date(currentYear.value, currentMonth.value).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
)

const todayIndicatorPosition = computed(() => {
  const todayDay = days.value.find(d => d.isToday)?.day
  if (!todayDay) return null
  return ((todayDay - 1) * DAY_WIDTH) + DAY_WIDTH / 2
})

const getColorDot = (colorKey: ColorKey | undefined) => {
  return COLORS[colorKey || 'gray'].dot
}

const getTaskColor = (color: ColorKey) => {
  return COLORS[color]?.bg || COLORS.yellow.bg
}

// Calculate task position based on due date
const getTaskPosition = (task: Task) => {
  const dueDate = parseTaskDate(task.dueDate)
  if (!dueDate) return { startDay: 1, duration: 1 }
  const startDay = dueDate.getDate()
  const duration = 1
  return { startDay, duration }
}

const DAY_WIDTH = 40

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
</script>

<template>
  <div class="w-full h-full overflow-y-auto custom-scrollbar fade-in-up">
    <div class="min-h-full flex flex-col justify-center px-6 py-12">
      <div class="w-full max-w-6xl mx-auto flex flex-col gap-6">
        <!-- Header with month -->
        <div class="flex items-center justify-between gap-4">
          <div class="flex-1 flex justify-center">
            <h2 class="text-xl font-bold text-white capitalize">{{ monthYear }}</h2>
          </div>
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

        <!-- Timeline container -->
        <div class="w-full bg-[#18181B] border border-[#27272A] rounded-2xl overflow-hidden shadow-lg">
          <!-- Days header -->
          <div class="flex border-b border-[#27272A] bg-[#202023] sticky top-0 z-10">
            <div class="w-40 p-3 border-r border-[#27272A] font-bold text-gray-400 text-xs uppercase tracking-wider flex-shrink-0">
              Quadro
            </div>
            <div class="flex overflow-x-auto custom-scrollbar">
              <div
                v-for="d in days"
                :key="d.day"
                :class="[
                  'flex flex-col items-center justify-center border-r border-[#27272A] flex-shrink-0',
                  d.isWeekend ? 'bg-[#1a1a1d]' : ''
                ]"
                :style="{ width: DAY_WIDTH + 'px', minWidth: DAY_WIDTH + 'px' }"
              >
                <div class="text-[9px] text-gray-500 uppercase">{{ d.weekday }}</div>
                <div
                  :class="[
                    'text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full',
                    d.isToday ? 'bg-blue-600 text-white' : 'text-gray-400'
                  ]"
                >
                  {{ d.day }}
                </div>
              </div>
            </div>
          </div>

          <!-- Rows (columns/quadros) -->
          <div>
            <div
              v-for="col in columns"
              :key="col.id"
              class="flex border-b border-[#27272A] hover:bg-[#1a1a1d]/50 transition-colors"
            >
              <!-- Column name -->
              <div class="w-40 p-3 border-r border-[#27272A] flex items-center gap-2 flex-shrink-0 bg-[#18181B]">
                <div :class="['w-2', 'h-2', 'rounded-full', getColorDot(col.colorKey)]" />
                <span class="text-sm text-gray-300 font-medium truncate">{{ col.title }}</span>
                <span class="text-[10px] text-gray-500 font-mono">({{ getTasksInColumn(col).length }})</span>
              </div>

              <!-- Timeline area -->
              <div class="flex-1 relative h-16 overflow-x-auto custom-scrollbar" :style="{ minWidth: (daysInMonth * DAY_WIDTH) + 'px' }">
                <!-- Day grid lines -->
                <div
                  v-for="d in days"
                  :key="'grid-' + d.day"
                  :class="[
                    'absolute top-0 bottom-0 border-r border-[#27272A]/30',
                    d.isWeekend ? 'bg-[#1a1a1d]/30' : ''
                  ]"
                  :style="{ left: ((d.day - 1) * DAY_WIDTH) + 'px', width: DAY_WIDTH + 'px' }"
                />

                <!-- Today indicator -->
                <div
                v-if="todayIndicatorPosition !== null"
                class="absolute top-0 bottom-0 w-0.5 bg-blue-500/50 z-10"
                :style="{ left: todayIndicatorPosition + 'px' }"
              />

                <!-- Tasks -->
                <div
                  v-for="task in getTasksInColumn(col)"
                  :key="task.id"
                  @click="emit('taskClick', task)"
                  :style="{
                    left: ((getTaskPosition(task).startDay - 1) * DAY_WIDTH + 4) + 'px',
                    width: (getTaskPosition(task).duration * DAY_WIDTH - 8) + 'px',
                    backgroundColor: getTaskColor(task.color)
                  }"
                  class="absolute top-3 h-10 rounded-lg border border-white/20 shadow-sm cursor-pointer hover:brightness-110 hover:scale-[1.02] transition-all flex items-center px-2 z-20"
                  :title="task.content || 'Sem título'"
                >
                  <span class="text-[10px] font-bold text-black/80 truncate w-full">{{ task.content || 'Sem título' }}</span>
                </div>
              </div>
            </div>

            <!-- Empty state -->
            <div v-if="columns.length === 0" class="p-8 text-center text-gray-500">
              Nenhum quadro encontrado
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #333;
  border-radius: 3px;
}
</style>
