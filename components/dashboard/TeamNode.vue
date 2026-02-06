<script setup lang="ts">
import { Users } from 'lucide-vue-next'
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
    :style="{ transform: `translate(${node.x}px, ${node.y}px)`, zIndex: 20 }"
    class="absolute w-24 h-24 rounded-full bg-[#27272A] border-2 border-gray-600 shadow-xl flex flex-col items-center justify-center cursor-move group hover:border-blue-400 transition-colors"
  >
    <Users :size="20" class="text-gray-400 group-hover:text-blue-400 mb-1" />
    <span class="text-gray-200 font-bold text-xs text-center select-none">{{ node.title }}</span>
  </div>
</template>
