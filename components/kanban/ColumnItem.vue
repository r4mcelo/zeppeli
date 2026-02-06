<script setup lang="ts">
import { MoreHorizontal, Plus, Check } from 'lucide-vue-next'
import { COLORS } from '~/composables/useConstants'
import type { Column, ColorKey } from '~/composables/useConstants'

interface Props {
  element: Column
  taskCount: number
  isDragging?: boolean
  isResizing?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isDragging: false,
  isResizing: false
})

const emit = defineEmits<{
  addClick: [colId: string]
  mousedownHeader: [event: MouseEvent, element: Column]
  updateColumn: [id: string, updates: Partial<Column>]
  resizeStart: [event: MouseEvent, element: Column, direction: 'right' | 'bottom' | 'corner']
}>()

const showColorPicker = ref(false)
const isEditingTitle = ref(false)
const editedTitle = ref('')
const titleInputRef = ref<HTMLInputElement | null>(null)
const colorButtonRef = ref<HTMLButtonElement | null>(null)
const pickerPosition = ref({ top: 0, left: 0 })

const columnZIndex = computed(() => {
  if (props.isDragging || props.isResizing) return 50
  return undefined
})

const handleHeaderMouseDown = (e: MouseEvent) => {
  if (isEditingTitle.value) return
  e.stopPropagation()
  emit('mousedownHeader', e, props.element)
}

const handleAddClick = (e: MouseEvent) => {
  e.stopPropagation()
  emit('addClick', props.element.id)
}

const updatePickerPosition = () => {
  if (typeof window === 'undefined' || !colorButtonRef.value) return
  const rect = colorButtonRef.value.getBoundingClientRect()
  const padding = 12
  const dropdownWidth = 260
  const dropdownHeight = 260
  const availableWidth = window.innerWidth - dropdownWidth - padding
  const availableHeight = window.innerHeight - dropdownHeight - padding

  const left = Math.min(rect.left, availableWidth)
  const top = Math.min(rect.bottom + 8, availableHeight)
  pickerPosition.value = { top: Math.max(padding, top), left: Math.max(padding, left) }
}

const handleColorClick = (e: MouseEvent) => {
  e.stopPropagation()
  if (showColorPicker.value) {
    showColorPicker.value = false
    return
  }
  updatePickerPosition()
  showColorPicker.value = true
}

const selectColor = (colorKey: ColorKey) => {
  emit('updateColumn', props.element.id, { colorKey })
  showColorPicker.value = false
}

const handleTitleDoubleClick = (e: MouseEvent) => {
  e.stopPropagation()
  editedTitle.value = props.element.title
  isEditingTitle.value = true
  nextTick(() => {
    titleInputRef.value?.focus()
    titleInputRef.value?.select()
  })
}

const saveTitle = () => {
  if (editedTitle.value.trim()) {
    emit('updateColumn', props.element.id, { title: editedTitle.value.trim() })
  }
  isEditingTitle.value = false
}

const handleTitleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    saveTitle()
  } else if (e.key === 'Escape') {
    isEditingTitle.value = false
  }
}

const handleResizeStart = (e: MouseEvent, direction: 'right' | 'bottom' | 'corner') => {
  e.stopPropagation()
  e.preventDefault()
  emit('resizeStart', e, props.element, direction)
}

const colorDot = computed(() => COLORS[props.element.colorKey || 'gray'].dot)

const colorOptions = computed(() => Object.entries(COLORS).map(([key, value]) => ({
  key: key as ColorKey,
  ...value
})))

// Close color picker when clicking outside
onMounted(() => {
  const handleClickOutside = () => {
    if (showColorPicker.value) {
      showColorPicker.value = false
    }
  }
  document.addEventListener('click', handleClickOutside)

  const handleViewportChange = () => {
    if (showColorPicker.value) {
      updatePickerPosition()
    }
  }
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('scroll', handleViewportChange, true)

  onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside)
    window.removeEventListener('resize', handleViewportChange)
    window.removeEventListener('scroll', handleViewportChange, true)
  })
})
</script>

<template>
  <div
    :style="{
      width: `${element.width}px`,
      height: `${element.height}px`,
      transform: `translate(${element.x}px, ${element.y}px)`,
      zIndex: columnZIndex ?? undefined
    }"
    :class="[
      'absolute top-0 left-0 flex flex-col rounded-[24px] overflow-visible select-none bg-[#121212] border border-[#2a2a2a] shadow-2xl',
      isDragging ? 'shadow-[0_20px_50px_rgba(0,0,0,0.5)] scale-[1.02]' : ''
    ]"
  >
    <!-- Header -->
    <div
      @mousedown="handleHeaderMouseDown"
      class="bg-[#1e1e1e] p-5 flex items-center justify-between border-b border-[#2a2a2a] cursor-grab active:cursor-grabbing group relative rounded-t-[24px]"
    >
      <div class="flex items-center gap-3">
        <div class="p-1 rounded bg-[#2a2a2a] group-hover:bg-[#333] transition-colors">
          <MoreHorizontal :size="16" class="text-gray-500" />
        </div>

        <!-- Color Picker -->
        <div class="relative">
          <button
            ref="colorButtonRef"
            @click="handleColorClick"
            :class="['w-3', 'h-3', 'rounded-full', colorDot, 'shadow-[0_0_8px_rgba(0,0,0,0.5)] cursor-pointer hover:scale-125 transition-transform']"
          />

          <!-- Color Popup -->
          <Teleport to="body">
            <div
              v-if="showColorPicker"
              @click.stop
              class="fixed bg-[#1F1F22]/95 border border-[#444] rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] z-[1200] fade-in-up min-w-[240px] max-w-[260px] backdrop-blur-sm"
              :style="{ top: `${pickerPosition.top}px`, left: `${pickerPosition.left}px` }"
            >
              <div class="text-[10px] text-gray-500 uppercase font-bold mb-2">Cor do Quadro</div>
              <div class="grid grid-cols-5 gap-3 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                <button
                  v-for="color in colorOptions"
                  :key="color.key"
                  @click="selectColor(color.key)"
                  :class="[
                    'w-7 h-7 rounded-full transition-all hover:scale-110 flex items-center justify-center',
                    color.dot,
                    element.colorKey === color.key ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1F1F22]' : ''
                  ]"
                >
                  <Check v-if="element.colorKey === color.key" :size="12" class="text-black/70" />
                </button>
              </div>
            </div>
          </Teleport>
        </div>

        <!-- Title (editable) -->
        <input
          v-if="isEditingTitle"
          ref="titleInputRef"
          v-model="editedTitle"
          @blur="saveTitle"
          @keydown="handleTitleKeydown"
          @click.stop
          @mousedown.stop
          class="bg-[#2a2a2a] text-gray-100 font-bold text-lg tracking-tight font-sans px-2 py-1 rounded outline-none border border-blue-500 w-40"
        />
        <span
          v-else
          @dblclick="handleTitleDoubleClick"
          class="text-gray-100 font-bold text-lg tracking-tight font-sans cursor-text hover:bg-[#2a2a2a] px-2 py-1 rounded transition-colors"
        >
          {{ element.title }}
        </span>

        <span class="bg-[#2a2a2a] text-gray-500 text-[11px] font-mono px-2 py-0.5 rounded-full border border-[#333] min-w-[24px] text-center">
          {{ taskCount }}
        </span>
      </div>
      <button
        @click="handleAddClick"
        class="text-gray-500 hover:text-white hover:bg-[#333] p-1.5 rounded-lg transition-all"
      >
        <Plus :size="18" />
      </button>
    </div>

    <!-- Content area -->
    <div class="flex-1 w-full h-full relative overflow-hidden rounded-b-[24px]">
      <div
        class="absolute inset-0 opacity-[0.03]"
        :style="{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '16px 16px' }"
      />
    </div>

    <!-- Resize handle: Right -->
    <div
      @mousedown="(e) => handleResizeStart(e, 'right')"
      class="absolute top-0 right-0 w-2 h-full cursor-ew-resize group/resize hover:bg-blue-500/20 transition-colors"
      style="transform: translateX(50%)"
    >
      <div class="absolute top-1/2 right-0 w-1 h-12 -translate-y-1/2 bg-gray-600/0 group-hover/resize:bg-blue-500 rounded-full transition-colors" />
    </div>

    <!-- Resize handle: Bottom -->
    <div
      @mousedown="(e) => handleResizeStart(e, 'bottom')"
      class="absolute bottom-0 left-0 w-full h-2 cursor-ns-resize group/resize hover:bg-blue-500/20 transition-colors rounded-b-[24px]"
      style="transform: translateY(50%)"
    >
      <div class="absolute bottom-0 left-1/2 w-12 h-1 -translate-x-1/2 bg-gray-600/0 group-hover/resize:bg-blue-500 rounded-full transition-colors" />
    </div>

    <!-- Resize handle: Corner -->
    <div
      @mousedown="(e) => handleResizeStart(e, 'corner')"
      class="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize group/resize z-10"
      style="transform: translate(25%, 25%)"
    >
      <div class="w-full h-full flex items-center justify-center">
        <div class="w-2 h-2 rounded-sm bg-gray-600/50 group-hover/resize:bg-blue-500 transition-colors" />
      </div>
    </div>
  </div>
</template>
