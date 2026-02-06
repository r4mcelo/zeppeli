<script setup lang="ts">
import { Check, CheckSquare, Clock, MessageSquare, User } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { Task } from '~/composables/useConstants'
import { useBoard } from '~/composables/useBoard'
import { parseTaskDate } from '~/composables/useDateUtils'

const { members } = useBoard()

interface Props {
  element: Task
  isChildOfDragging?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isChildOfDragging: false
})

const emit = defineEmits<{
  click: [element: Task]
  mousedown: [event: MouseEvent, element: Task]
}>()

const handleMouseDown = (e: MouseEvent) => {
  e.stopPropagation()
  emit('mousedown', e, props.element)
}

const handleClick = (e: MouseEvent) => {
  e.stopPropagation()
  emit('click', props.element)
}

const noteColor = computed(() => COLORS[props.element.color]?.bg || COLORS.yellow.bg)

const completedChecklist = computed(() =>
  props.element.checklist ? props.element.checklist.filter(i => i.done).length : 0
)

const totalChecklist = computed(() =>
  props.element.checklist ? props.element.checklist.length : 0
)

const commentsCount = computed(() =>
  props.element.comments ? props.element.comments.length : 0
)

const daysRemaining = computed(() => {
  const due = parseTaskDate(props.element.dueDate)
  if (!due) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  const diff = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  return diff
})

const dueDateDisplay = computed(() => {
  if (daysRemaining.value === null) return null
  const days = daysRemaining.value
  if (days < 0) return `${Math.abs(days)}d`
  if (days === 0) return 'Hoje'
  return `${days}d`
})

const isOverdue = computed(() => {
  return daysRemaining.value !== null && daysRemaining.value < 0
})

const isUrgent = computed(() => {
  return daysRemaining.value !== null && daysRemaining.value >= 0 && daysRemaining.value <= 3
})

const assignee = computed(() => {
  if (!props.element.assigneeId) return null
  return members.value.find(m => m.id === props.element.assigneeId) || null
})
</script>

<template>
  <div
    @mousedown="handleMouseDown"
    @click="handleClick"
    :style="{
      width: `${element.width}px`,
      height: `${element.height}px`,
      transform: `translate(${element.x}px, ${element.y}px)`,
      zIndex: isChildOfDragging ? 51 : 10
    }"
    class="absolute top-0 left-0 cursor-grab active:cursor-grabbing task-wrapper group"
  >
    <div class="stickynote tilted">
      <div class="pushpin tilted">
        <div class="pinhead" />
        <div class="pinbase" />
        <div class="pinshaft" />
        <div class="pinpoint" />
      </div>
      <div class="note" :style="{ backgroundColor: noteColor }">
        <div class="flex flex-wrap gap-1 mb-2 px-1 relative z-10">
          <span
            v-for="(tag, i) in element.tags"
            :key="i"
            class="bg-black/10 text-black/70 px-2 py-0.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-wide"
          >
            {{ tag }}
          </span>
        </div>
        <p class="leading-none break-words text-gray-900 font-medium mb-3 px-1" style="font-size: 24px">
          {{ element.content || "Nova tarefa..." }}
        </p>
        <div v-if="element.checklist && element.checklist.length > 0" class="flex flex-col gap-1 mb-auto px-1">
          <div
            v-for="(item, i) in element.checklist.slice(0, 3)"
            :key="i"
            class="flex items-center gap-1.5"
          >
            <div
              :class="[
                'w-3 h-3 rounded-full border border-black/30 flex items-center justify-center',
                item.done ? 'bg-black/20' : ''
              ]"
            >
              <Check v-if="item.done" :size="8" class="text-black/70" />
            </div>
            <span
              :class="[
                'text-[14px] font-sans text-gray-700 truncate',
                item.done ? 'line-through opacity-50' : ''
              ]"
            >
              {{ item.text }}
            </span>
          </div>
        </div>
        <div class="mt-auto pt-3 border-t border-black/5 flex items-center justify-between px-1">
          <div class="flex items-center gap-3">
            <div
              v-if="totalChecklist > 0"
              class="flex items-center gap-1 text-gray-600"
              title="Checklist"
            >
              <CheckSquare :size="14" :stroke-width="2.5" />
              <span class="text-[12px] font-sans font-bold">{{ completedChecklist }}/{{ totalChecklist }}</span>
            </div>
            <div
              v-if="element.dueDate"
              :class="['flex items-center gap-1', isOverdue ? 'text-red-600' : isUrgent ? 'text-orange-600' : 'text-gray-600']"
            >
              <Clock :size="14" :stroke-width="2.5" />
              <span class="text-[12px] font-sans font-bold">{{ dueDateDisplay }}</span>
            </div>
            <div v-if="commentsCount > 0" class="flex items-center gap-1 text-gray-600">
              <MessageSquare :size="14" :stroke-width="2.5" />
              <span class="text-[12px] font-sans font-bold">{{ commentsCount }}</span>
            </div>
          </div>
          <div
            v-if="assignee"
            class="w-6 h-6 rounded-full overflow-hidden border border-white/40 shadow-sm"
            :title="assignee.name"
          >
            <img
              :src="`https://api.dicebear.com/7.x/avataaars/svg?seed=${assignee.avatar}`"
              :alt="assignee.name"
              class="w-full h-full"
            />
          </div>
          <div
            v-else
            class="w-6 h-6 rounded-full bg-white/30 border border-white/40 flex items-center justify-center shadow-sm"
            title="Sem responsável"
          >
            <User :size="12" class="text-gray-600" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
