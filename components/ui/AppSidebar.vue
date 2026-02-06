<script setup lang="ts">
import { LayoutDashboard, FolderKanban, User, Moon, Sun } from 'lucide-vue-next'

interface Props {
  activeNav: 'dashboard' | 'projects'
  showProfile: boolean
  isDarkMode: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:activeNav': [value: 'dashboard' | 'projects']
  'update:showProfile': [value: boolean]
  'update:isDarkMode': [value: boolean]
}>()
</script>

<template>
  <div class="absolute left-4 top-1/2 transform -translate-y-1/2 w-[72px] bg-[#18181B] rounded-[36px] flex flex-col items-center py-6 gap-6 z-40 border border-[#27272A] shadow-2xl">
    <div class="w-10 h-10 rounded-full bg-[#27272A] flex items-center justify-center mb-2">
      <div class="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(234,0,50,0.8)]" />
    </div>
    <div class="flex flex-col gap-4 w-full items-center">
      <button
        @click="emit('update:activeNav', 'dashboard')"
        :class="[
          'p-3.5 rounded-2xl transition-all duration-300',
          activeNav === 'dashboard'
            ? 'bg-blue-500 text-white shadow-lg'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#27272A]'
        ]"
      >
        <LayoutDashboard :size="24" />
      </button>
      <button
        @click="emit('update:activeNav', 'projects')"
        :class="[
          'p-3.5 rounded-2xl transition-all duration-300',
          activeNav === 'projects'
            ? 'bg-blue-500 text-white'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#27272A]'
        ]"
      >
        <FolderKanban :size="24" />
      </button>
      <button
        @click="emit('update:showProfile', !showProfile)"
        :class="[
          'p-3.5 rounded-2xl transition-all duration-300',
          showProfile
            ? 'bg-blue-500 text-white'
            : 'text-gray-500 hover:text-gray-300 hover:bg-[#27272A]'
        ]"
      >
        <User :size="24" />
      </button>
    </div>
    <div class="flex-1" />
    <div class="flex flex-col gap-4 w-full items-center mb-2">
      <button
        @click="emit('update:isDarkMode', !isDarkMode)"
        class="p-3.5 rounded-2xl text-gray-500 hover:text-gray-300 hover:bg-[#27272A] transition-all"
      >
        <Moon v-if="isDarkMode" :size="24" />
        <Sun v-else :size="24" />
      </button>
    </div>
  </div>
</template>
