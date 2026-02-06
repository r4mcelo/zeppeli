<script setup lang="ts">
import { Users, Plus, X, Trash2, Pencil } from 'lucide-vue-next'

interface Props {
  selectedTeam: string
  teams: string[]
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:selectedTeam': [team: string]
  'addTeam': [name: string]
  'deleteTeam': [name: string]
  'updateTeam': [oldName: string, newName: string]
}>()

const showCreateModal = ref(false)
const newTeamName = ref('')
const showDeleteConfirm = ref<string | null>(null)
const showEditModal = ref<string | null>(null)
const editTeamName = ref('')

const handleCreateTeam = () => {
  if (!newTeamName.value.trim()) return
  emit('addTeam', newTeamName.value.trim())
  newTeamName.value = ''
  showCreateModal.value = false
}

const handleDeleteTeam = (team: string) => {
  emit('deleteTeam', team)
  showDeleteConfirm.value = null
}

const handleEditTeam = () => {
  if (!editTeamName.value.trim() || !showEditModal.value) return
  emit('updateTeam', showEditModal.value, editTeamName.value.trim())
  showEditModal.value = null
  editTeamName.value = ''
}

const openEditModal = (team: string) => {
  showEditModal.value = team
  editTeamName.value = team
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    handleCreateTeam()
  } else if (e.key === 'Escape') {
    showCreateModal.value = false
  }
}

const handleEditKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    handleEditTeam()
  } else if (e.key === 'Escape') {
    showEditModal.value = null
  }
}
</script>

<template>
  <!-- Team Filter Bar - Centered at bottom -->
  <div class="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-2 z-50">
    <div class="bg-[#1F1F22] border border-[#333] rounded-full px-2 py-2 flex items-center gap-1 shadow-2xl">
      <!-- All teams (including first team) -->
      <div
        v-for="(team, index) in teams"
        :key="team"
        class="relative group"
      >
        <button
          @click="emit('update:selectedTeam', team)"
          :class="[
            'px-4 py-2 rounded-full text-xs font-bold transition-all',
            selectedTeam === team
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
              : 'text-gray-400 hover:text-white hover:bg-[#2A2A2E]'
          ]"
        >
          <div v-if="index === 0" class="flex items-center gap-2">
            <Users :size="14" /> {{ team }}
          </div>
          <span v-else>{{ team }}</span>
        </button>
        <!-- Edit button on hover -->
        <button
          @click.stop="openEditModal(team)"
          class="absolute -top-1 -left-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-400"
        >
          <Pencil :size="8" class="text-white" />
        </button>
        <!-- Delete button on hover (only if more than 1 team) -->
        <button
          v-if="teams.length > 1"
          @click.stop="showDeleteConfirm = team"
          class="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-400"
        >
          <X :size="10" class="text-white" />
        </button>
      </div>

      <!-- Add team button -->
      <button
        @click="showCreateModal = true"
        class="px-3 py-2 rounded-full text-gray-500 hover:text-white hover:bg-[#2A2A2E] transition-all"
        title="Criar equipe"
      >
        <Plus :size="16" />
      </button>
    </div>
  </div>

  <!-- Create Team Modal -->
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="showCreateModal"
        class="fixed inset-0 z-[100] flex items-center justify-center"
      >
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          @click="showCreateModal = false"
        />
        <div class="relative bg-[#18181B] border border-[#333] rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
          <div class="p-5 border-b border-[#27272A] flex justify-between items-center">
            <h3 class="text-lg font-bold text-white">Criar Equipe</h3>
            <button
              @click="showCreateModal = false"
              class="p-1.5 rounded-full hover:bg-[#333] text-gray-400 transition-colors"
            >
              <X :size="18" />
            </button>
          </div>
          <div class="p-5">
            <label class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
              Nome da Equipe
            </label>
            <input
              v-model="newTeamName"
              type="text"
              placeholder="Ex: Marketing, Vendas..."
              class="w-full bg-[#202023] border border-[#333] rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
              @keydown="handleKeyDown"
              autofocus
            />
          </div>
          <div class="p-5 border-t border-[#27272A] flex gap-3">
            <button
              @click="showCreateModal = false"
              class="flex-1 py-2.5 bg-[#27272A] hover:bg-[#333] text-gray-300 rounded-xl font-medium text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              @click="handleCreateTeam"
              :disabled="!newTeamName.trim()"
              :class="[
                'flex-1 py-2.5 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2',
                newTeamName.trim()
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-[#333] text-gray-500 cursor-not-allowed'
              ]"
            >
              <Plus :size="16" /> Criar
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Delete Confirmation Modal -->
    <Transition name="modal">
      <div
        v-if="showDeleteConfirm"
        class="fixed inset-0 z-[100] flex items-center justify-center"
      >
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          @click="showDeleteConfirm = null"
        />
        <div class="relative bg-[#18181B] border border-[#333] rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
          <div class="p-5 border-b border-[#27272A]">
            <h3 class="text-lg font-bold text-white">Excluir Equipe</h3>
            <p class="text-sm text-gray-500 mt-1">
              Tem certeza que deseja excluir a equipe "{{ showDeleteConfirm }}"?
            </p>
          </div>
          <div class="p-5 border-t border-[#27272A] flex gap-3">
            <button
              @click="showDeleteConfirm = null"
              class="flex-1 py-2.5 bg-[#27272A] hover:bg-[#333] text-gray-300 rounded-xl font-medium text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              @click="handleDeleteTeam(showDeleteConfirm!)"
              class="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Trash2 :size="14" /> Excluir
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Edit Team Modal -->
    <Transition name="modal">
      <div
        v-if="showEditModal"
        class="fixed inset-0 z-[100] flex items-center justify-center"
      >
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          @click="showEditModal = null"
        />
        <div class="relative bg-[#18181B] border border-[#333] rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
          <div class="p-5 border-b border-[#27272A] flex justify-between items-center">
            <h3 class="text-lg font-bold text-white">Editar Equipe</h3>
            <button
              @click="showEditModal = null"
              class="p-1.5 rounded-full hover:bg-[#333] text-gray-400 transition-colors"
            >
              <X :size="18" />
            </button>
          </div>
          <div class="p-5">
            <label class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
              Nome da Equipe
            </label>
            <input
              v-model="editTeamName"
              type="text"
              placeholder="Nome da equipe"
              class="w-full bg-[#202023] border border-[#333] rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
              @keydown="handleEditKeyDown"
              autofocus
            />
          </div>
          <div class="p-5 border-t border-[#27272A] flex gap-3">
            <button
              @click="showEditModal = null"
              class="flex-1 py-2.5 bg-[#27272A] hover:bg-[#333] text-gray-300 rounded-xl font-medium text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              @click="handleEditTeam"
              :disabled="!editTeamName.trim() || editTeamName === showEditModal"
              :class="[
                'flex-1 py-2.5 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2',
                editTeamName.trim() && editTeamName !== showEditModal
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-[#333] text-gray-500 cursor-not-allowed'
              ]"
            >
              <Pencil :size="14" /> Salvar
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
