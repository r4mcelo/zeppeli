<script setup lang="ts">
import { FolderKanban } from 'lucide-vue-next'
import type { DashNode } from '~/composables/useConstants'

interface Props {
  node: DashNode
}

const props = defineProps<Props>()
const emit = defineEmits<{
  mousedown: [event: MouseEvent, node: DashNode]
}>()

const handleMouseDown = (e: MouseEvent) => {
  e.stopPropagation()
  emit('mousedown', e, props.node)
}
</script>

<template>
  <div
    @mousedown="handleMouseDown"
    :style="{ transform: `translate(${node.x}px, ${node.y}px)`, zIndex: 30 }"
    class="absolute w-32 h-32 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 shadow-[0_0_40px_rgba(37,99,235,0.4)] flex flex-col items-center justify-center cursor-move border-4 border-[#18181B] group"
  >
    <div class="flex flex-col items-center transition-transform duration-200 group-hover:scale-110">
      <FolderKanban :size="32" class="text-white mb-1" />
      <span class="text-white font-bold text-center text-xs px-2 leading-tight select-none">{{ node.title }}</span>
    </div>
    <div class="absolute -bottom-2 bg-blue-500 text-[10px] font-bold px-2 py-0.5 rounded-full text-white border border-[#18181B]">PROJECT</div>
  </div>
</template>
