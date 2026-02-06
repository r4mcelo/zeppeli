<script setup lang="ts">
import { ChevronDown, Folder, FolderKanban, PlusCircle } from "lucide-vue-next";
import type { Project } from "~/composables/useConstants";

interface Props {
  currentProject: Project | null;
  projects: Project[];
  showProjectMenu: boolean;
  activeNav: "dashboard" | "projects";
  viewMode: "board" | "list" | "timeline" | "calendar";
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "update:showProjectMenu": [value: boolean];
  "update:currentProject": [project: Project];
  "update:viewMode": [mode: "board" | "list" | "timeline" | "calendar"];
  openNewProjectModal: [];
}>();

const projectMenuRef = ref<HTMLElement | null>(null);

defineExpose({ projectMenuRef });
</script>

<template>
  <div
    class="absolute top-0 left-0 w-full h-16 z-50 flex items-center justify-between px-6 bg-[#18181B]/90 backdrop-blur-xl border-b border-[#27272A]"
  >
    <div class="flex items-center gap-4 w-1/4">
      <div v-if="currentProject" class="flex items-center gap-2">
        <Folder :size="18" class="text-blue-500" />
        <span class="font-bold text-gray-100 text-lg">{{
          currentProject.name
        }}</span>
      </div>
      <div v-else class="flex items-center gap-2">
        <span class="font-bold text-gray-400 text-lg">Zeppeli</span>
      </div>
    </div>
    <div class="flex-1 flex justify-center" ref="projectMenuRef">
      <div class="relative">
        <button
          @click="emit('update:showProjectMenu', !showProjectMenu)"
          class="flex items-center gap-3 px-5 py-2.5 rounded-full border border-[#333] bg-[#1F1F22] hover:bg-[#27272A] transition-all w-64 justify-between"
        >
          <div class="flex items-center gap-3">
            <div class="relative">
              <FolderKanban class="text-blue-500" :size="16" />
              <span
                v-if="projects.length > 0"
                class="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] bg-blue-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center px-0.5"
              >
                {{ projects.length }}
              </span>
            </div>
            <span class="font-medium text-sm text-gray-200">
              {{ currentProject?.name || "Selecionar projeto" }}
            </span>
          </div>
          <ChevronDown class="text-gray-500" :size="16" />
        </button>
        <div
          v-if="showProjectMenu"
          class="absolute top-full mt-2 left-0 w-72 bg-[#1F1F22] border border-[#333] rounded-2xl shadow-2xl p-2 z-50 fade-in-up"
        >
          <div
            v-if="projects.length > 0"
            class="max-h-48 overflow-y-auto custom-scrollbar"
          >
            <button
              v-for="proj in projects"
              :key="proj.id"
              @click="
                emit('update:currentProject', proj);
                emit('update:showProjectMenu', false);
              "
              class="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-[#2A2A2E] text-sm text-gray-200"
              :class="{ 'bg-blue-500/10': currentProject?.id === proj.id }"
            >
              <Folder :size="14" :class="proj.color.replace('bg-', 'text-')" />
              {{ proj.name }}
            </button>
          </div>
          <div v-else class="px-3 py-4 text-center">
            <p class="text-sm text-gray-500">Nenhum projeto ainda</p>
          </div>
          <div class="h-px bg-[#333] my-2" />
          <button
            @click="
              emit('openNewProjectModal');
              emit('update:showProjectMenu', false);
            "
            class="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-[#27272A] text-blue-400 font-medium text-sm"
          >
            <PlusCircle :size="16" /> Criar novo projeto
          </button>
        </div>
      </div>
    </div>
    <div class="w-1/4 flex justify-end">
      <slot name="right" />
    </div>
  </div>
</template>
