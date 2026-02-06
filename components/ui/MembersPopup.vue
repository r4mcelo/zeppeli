<script setup lang="ts">
import { X, Plus, Mail, Trash2, Users, Pencil, Check } from 'lucide-vue-next'
import { useBoard } from '~/composables/useBoard'

const emit = defineEmits<{
  close: []
}>()

const { members, addMember, deleteMember, updateMember, teams } = useBoard()

// Modal state
const showMemberModal = ref(false)
const newMemberName = ref('')
const newMemberRole = ref('')
const newMemberTeams = ref<string[]>([])
const editingMemberId = ref<string | null>(null)

// Available teams (excluding 'Todos')
const availableTeams = computed(() => teams.value.filter(t => t !== 'Todos'))
const isEditingMember = computed(() => editingMemberId.value !== null)
const modalTitle = computed(() => (isEditingMember.value ? 'Editar Membro' : 'Criar Membro'))
const submitLabel = computed(() => (isEditingMember.value ? 'Salvar' : 'Criar'))

const toggleTeam = (team: string) => {
  if (newMemberTeams.value.includes(team)) {
    newMemberTeams.value = newMemberTeams.value.filter(t => t !== team)
  } else {
    newMemberTeams.value = [...newMemberTeams.value, team]
  }
}

const openCreateMemberModal = () => {
  editingMemberId.value = null
  newMemberName.value = ''
  newMemberRole.value = ''
  newMemberTeams.value = []
  showMemberModal.value = true
}

const openEditMemberModal = (memberId: string) => {
  const member = members.value.find(m => m.id === memberId)
  if (!member) return
  editingMemberId.value = member.id
  newMemberName.value = member.name
  newMemberRole.value = member.role
  newMemberTeams.value = [...member.teams]
  showMemberModal.value = true
}

const resetMemberForm = () => {
  newMemberName.value = ''
  newMemberRole.value = ''
  newMemberTeams.value = []
  editingMemberId.value = null
}

watch(showMemberModal, (isOpen) => {
  if (!isOpen) {
    resetMemberForm()
  }
})

const handleSaveMember = () => {
  if (!newMemberName.value.trim() || !newMemberRole.value.trim()) return

  if (editingMemberId.value) {
    updateMember(editingMemberId.value, {
      name: newMemberName.value.trim(),
      role: newMemberRole.value.trim(),
      teams: [...newMemberTeams.value]
    })
  } else {
    addMember(newMemberName.value.trim(), newMemberRole.value.trim(), newMemberTeams.value)
  }

  showMemberModal.value = false
}

const handleDeleteMember = (id: string) => {
  deleteMember(id)
}

const getGradient = (index: number) => {
  const gradients = [
    'from-pink-500 to-purple-600',
    'from-blue-500 to-cyan-500',
    'from-green-500 to-emerald-600',
    'from-orange-500 to-red-600',
    'from-violet-500 to-purple-600',
    'from-teal-500 to-green-500',
  ]
  return gradients[index % gradients.length]
}
</script>

<template>
  <div class="absolute right-6 top-20 bottom-6 w-96 bg-[#18181B] border border-[#333] rounded-3xl shadow-2xl overflow-hidden z-[70] slide-in-panel flex flex-col">
    <div class="p-5 border-b border-[#27272A] bg-[#202023] flex justify-between items-center">
      <div>
        <h3 class="text-lg font-bold text-white">Membros</h3>
        <p class="text-xs text-gray-500">Time do Projeto</p>
      </div>
      <button @click="emit('close')" class="p-1 rounded-full hover:bg-[#333] text-gray-400 transition-colors">
        <X :size="20" />
      </button>
    </div>

    <div class="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
      <!-- Empty state -->
      <div v-if="members.length === 0" class="flex flex-col items-center justify-center py-12 text-center">
        <div class="w-16 h-16 rounded-full bg-[#27272A] flex items-center justify-center mb-4">
          <Users :size="28" class="text-gray-600" />
        </div>
        <h4 class="text-gray-400 font-medium mb-1">Nenhum membro</h4>
        <p class="text-xs text-gray-600 max-w-[200px]">Crie membros para atribuí-los às tarefas do projeto.</p>
      </div>

      <!-- Members list -->
      <div
        v-for="(member, index) in members"
        :key="member.id"
        class="bg-[#1F1F22] border border-[#27272A] rounded-2xl p-4 flex flex-col relative overflow-hidden group hover:border-blue-500/30 transition-all"
      >
        <div :class="['absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r', getGradient(index)]" />
        <div class="flex items-center gap-4 mb-3 pt-2">
          <div class="relative">
            <div class="w-12 h-12 rounded-full p-0.5 bg-[#27272A]">
              <img :src="`https://api.dicebear.com/7.x/avataaars/svg?seed=${member.avatar}`" class="w-full h-full rounded-full" />
            </div>
          </div>
          <div class="flex-1">
            <h4 class="font-bold text-gray-200">{{ member.name }}</h4>
            <span class="text-xs text-gray-500">{{ member.role }}</span>
          </div>
          <div class="flex items-center gap-1">
            <button
              @click="openEditMemberModal(member.id)"
              class="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-[#333] text-gray-500 hover:text-blue-400 transition-all"
            >
              <Pencil :size="14" />
            </button>
            <button
              @click="handleDeleteMember(member.id)"
              class="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>
        <div class="flex justify-between items-center text-xs text-gray-400 border-t border-[#27272A] pt-3">
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="team in member.teams"
              :key="team"
              class="bg-[#27272A] px-1.5 py-0.5 rounded border border-[#333]"
            >
              {{ team }}
            </span>
            <span v-if="member.teams.length === 0" class="text-gray-600 italic">Sem equipe</span>
          </div>
          <button class="hover:text-white"><Mail :size="14" /></button>
        </div>
      </div>
    </div>

    <div class="p-4 border-t border-[#27272A] bg-[#202023]">
      <button
        @click="openCreateMemberModal"
        class="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"
      >
        <Plus :size="16" /> Criar Membro
      </button>
    </div>
  </div>

  <!-- Create Member Modal (Centered Overlay) -->
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="showMemberModal"
        class="fixed inset-0 z-[100] flex items-center justify-center"
      >
        <!-- Backdrop -->
        <div
          class="absolute inset-0 bg-black/70 backdrop-blur-sm"
          @click="showMemberModal = false"
        />

        <!-- Modal Content -->
        <div class="relative bg-[#18181B] border border-[#333] rounded-3xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
          <!-- Header -->
          <div class="p-6 border-b border-[#27272A] flex justify-between items-center">
            <div>
              <h3 class="text-xl font-bold text-white">{{ modalTitle }}</h3>
              <p class="text-xs text-gray-500 mt-1">
                {{ isEditingMember ? 'Atualize os dados do membro selecionado' : 'Adicione um novo membro ao projeto' }}
              </p>
            </div>
            <button
              @click="showMemberModal = false"
              class="p-2 rounded-full hover:bg-[#333] text-gray-400 transition-colors"
            >
              <X :size="20" />
            </button>
          </div>

          <!-- Form -->
          <div class="p-6 space-y-5">
            <!-- Name -->
            <div>
              <label class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                Nome
              </label>
              <input
                v-model="newMemberName"
                type="text"
                placeholder="Digite o nome do membro"
                class="w-full bg-[#202023] border border-[#333] rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
              />
            </div>

            <!-- Role -->
            <div>
              <label class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                Função
              </label>
              <input
                v-model="newMemberRole"
                type="text"
                placeholder="Ex: Designer, Developer, PM..."
                class="w-full bg-[#202023] border border-[#333] rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-colors"
              />
            </div>

            <!-- Teams -->
            <div>
              <label class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                Equipes
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="team in availableTeams"
                  :key="team"
                  @click="toggleTeam(team)"
                  :class="[
                    'px-3 py-2 rounded-xl text-xs font-medium border transition-all',
                    newMemberTeams.includes(team)
                      ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                      : 'bg-[#27272A] text-gray-400 border-[#333] hover:border-[#444]'
                  ]"
                >
                  {{ team }}
                </button>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="p-6 border-t border-[#27272A] flex gap-3">
            <button
              @click="showMemberModal = false"
              class="flex-1 py-3 bg-[#27272A] hover:bg-[#333] text-gray-300 rounded-xl font-medium text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              @click="handleSaveMember"
              :disabled="!newMemberName.trim() || !newMemberRole.trim()"
              :class="[
                'flex-1 py-3 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2',
                newMemberName.trim() && newMemberRole.trim()
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-[#333] text-gray-500 cursor-not-allowed'
              ]"
            >
              <template v-if="isEditingMember">
                <Check :size="16" /> {{ submitLabel }}
              </template>
              <template v-else>
                <Plus :size="16" /> {{ submitLabel }}
              </template>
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
  transition: all 0.3s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from > div:last-child,
.modal-leave-to > div:last-child {
  transform: scale(0.95) translateY(20px);
}
</style>
