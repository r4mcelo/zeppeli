<script setup lang="ts">
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  User,
  X,
} from "lucide-vue-next";
import { useBoard } from "~/composables/useBoard";
import {
  COLORS,
  type Column,
  type Member,
  type Task,
} from "~/composables/useConstants";
import { parseTaskDate } from "~/composables/useDateUtils";

const { members, teams } = useBoard();

interface Props {
  task: Task;
  newComment: string;
  columns: Column[];
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  updateTask: [id: string, updates: Partial<Task>];
  deleteTask: [id: string];
  "update:newComment": [value: string];
  addComment: [];
}>();

const showMemberSelector = ref(false);
const memberSelectorRef = ref<HTMLElement | null>(null);
const showDatePicker = ref(false);
const datePickerRef = ref<HTMLElement | null>(null);

// Compute days remaining until due date
const daysRemaining = computed(() => {
  const due = parseTaskDate(props.task.dueDate);
  if (!due) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const diff = Math.ceil(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
  return diff;
});

// Format date for display
const formattedDueDate = computed(() => {
  const d = parseTaskDate(props.task.dueDate);
  if (!d) return null;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
});

// Format date for input
const inputDateValue = computed(() => {
  if (!props.task.dueDate) return "";
  return props.task.dueDate.includes("T")
    ? props.task.dueDate.split("T")[0]
    : props.task.dueDate;
});

const updateDueDate = (dateStr: string) => {
  if (dateStr) {
    emit("updateTask", props.task.id, {
      dueDate: dateStr,
    });
  } else {
    emit("updateTask", props.task.id, { dueDate: null });
  }
  showDatePicker.value = false;
};

const clearDueDate = () => {
  emit("updateTask", props.task.id, { dueDate: null });
  showDatePicker.value = false;
};

// Checklist progress
const checklistProgress = computed(() => {
  if (!props.task.checklist || props.task.checklist.length === 0) return null;
  const completed = props.task.checklist.filter((item) => item.done).length;
  const total = props.task.checklist.length;
  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
  };
});

// Find the column this task belongs to
const taskColumn = computed(() => {
  return props.columns.find(
    (col) => props.task.x > col.x && props.task.x < col.x + col.width,
  );
});

// Get current assignee
const currentAssignee = computed(() => {
  if (!props.task.assigneeId) return null;
  return members.value.find((m) => m.id === props.task.assigneeId) || null;
});

// Teams for tag selection (excluding 'Todos')
const availableTeams = computed(() => teams.value.filter((t) => t !== "Todos"));

const handleContentChange = (e: Event) => {
  const target = e.target as HTMLTextAreaElement;
  emit("updateTask", props.task.id, { content: target.value });
};

const toggleChecklistItem = (index: number) => {
  const newCheck = [...props.task.checklist];
  newCheck[index].done = !newCheck[index].done;
  emit("updateTask", props.task.id, { checklist: newCheck });
};

const updateChecklistItemText = (index: number, text: string) => {
  const newCheck = [...props.task.checklist];
  newCheck[index].text = text;
  emit("updateTask", props.task.id, { checklist: newCheck });
};

const removeChecklistItem = (index: number) => {
  const newCheck = props.task.checklist.filter((_, idx) => idx !== index);
  emit("updateTask", props.task.id, { checklist: newCheck });
};

const addChecklistItem = () => {
  emit("updateTask", props.task.id, {
    checklist: [...(props.task.checklist || []), { text: "", done: false }],
  });
};

const toggleTag = (team: string) => {
  const currentTags = props.task.tags || [];
  if (currentTags.includes(team)) {
    emit("updateTask", props.task.id, {
      tags: currentTags.filter((t) => t !== team),
    });
  } else {
    emit("updateTask", props.task.id, { tags: [...currentTags, team] });
  }
};

const selectAssignee = (member: Member | null) => {
  emit("updateTask", props.task.id, { assigneeId: member?.id || null });
  showMemberSelector.value = false;
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === "Enter") {
    emit("addComment");
  }
};

// Click outside to close popups
onMounted(() => {
  const clickOutside = (e: MouseEvent) => {
    if (
      memberSelectorRef.value &&
      !memberSelectorRef.value.contains(e.target as Node)
    ) {
      showMemberSelector.value = false;
    }
    if (
      datePickerRef.value &&
      !datePickerRef.value.contains(e.target as Node)
    ) {
      showDatePicker.value = false;
    }
  };
  document.addEventListener("mousedown", clickOutside);
  onUnmounted(() => document.removeEventListener("mousedown", clickOutside));
});
</script>

<template>
  <div
    class="absolute right-6 top-20 bottom-6 w-[420px] bg-[#18181B] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.6)] border border-[#27272A] flex flex-col z-[60] slide-in-panel overflow-hidden"
  >
    <!-- Header with Column Badge -->
    <div
      class="px-8 py-5 border-b border-[#27272A] flex justify-between items-center"
    >
      <div class="flex items-center gap-3">
        <!-- Column Badge -->
        <div
          v-if="taskColumn"
          class="flex items-center gap-2 px-3 py-1.5 rounded-lg border"
          :style="{
            backgroundColor: COLORS[taskColumn.colorKey].bg + '15',
            borderColor: COLORS[taskColumn.colorKey].bg + '40',
          }"
        >
          <div
            class="w-2.5 h-2.5 rounded-full"
            :style="{ backgroundColor: COLORS[taskColumn.colorKey].bg }"
          />
          <span
            class="text-xs font-semibold"
            :style="{ color: COLORS[taskColumn.colorKey].bg }"
          >
            {{ taskColumn.title }}
          </span>
        </div>
      </div>
      <button
        @click="emit('close')"
        class="text-gray-500 hover:text-white transition-colors"
      >
        <X :size="20" />
      </button>
    </div>

    <div
      class="flex-1 overflow-y-auto custom-scrollbar px-8 py-8 flex flex-col gap-7"
    >
      <!-- Title -->
      <div>
        <textarea
          class="w-full bg-transparent text-2xl font-bold text-white outline-none resize-none h-auto leading-tight"
          :value="task.content"
          @input="handleContentChange"
          rows="1"
          placeholder="Título da tarefa"
        />

        <!-- Progress Bar -->
        <div v-if="checklistProgress" class="mt-4">
          <div class="flex items-center justify-between mb-2">
            <span
              class="text-[10px] font-bold text-gray-500 uppercase tracking-wider"
              >Progresso</span
            >
            <span
              class="text-xs font-bold"
              :class="
                checklistProgress.percentage === 100
                  ? 'text-green-400'
                  : 'text-gray-400'
              "
            >
              {{ checklistProgress.completed }}/{{ checklistProgress.total }}
            </span>
          </div>
          <div class="h-2 bg-[#202023] rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500 ease-out progress-bar-animated"
              :class="
                checklistProgress.percentage === 100
                  ? 'bg-green-500'
                  : 'bg-blue-500'
              "
              :style="{ width: `${checklistProgress.percentage}%` }"
            />
          </div>
        </div>
      </div>

      <!-- Assignee Section -->
      <div class="relative" ref="memberSelectorRef">
        <label
          class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block"
          >Responsável</label
        >
        <button
          @click="showMemberSelector = !showMemberSelector"
          class="flex items-center gap-3 w-full p-2.5 rounded-xl bg-[#202023] border border-[#333] hover:border-[#444] transition-colors"
        >
          <div
            v-if="currentAssignee"
            class="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center"
          >
            <img
              :src="`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentAssignee.avatar}`"
              :alt="currentAssignee.name"
              class="w-full h-full object-cover"
            />
          </div>
          <div
            v-else
            class="w-8 h-8 rounded-full bg-[#333] flex items-center justify-center"
          >
            <User :size="16" class="text-gray-500" />
          </div>
          <span
            class="flex-1 text-left text-sm"
            :class="currentAssignee ? 'text-white' : 'text-gray-500'"
          >
            {{ currentAssignee?.name || "Selecionar responsável" }}
          </span>
          <ChevronDown :size="16" class="text-gray-500" />
        </button>

        <!-- Member Selector Popup -->
        <Transition name="popup">
          <div
            v-if="showMemberSelector"
            class="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1d] border border-[#333] rounded-2xl shadow-2xl overflow-hidden z-50"
          >
            <div class="p-2">
              <button
                @click="selectAssignee(null)"
                class="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#252528] transition-colors"
              >
                <div
                  class="w-8 h-8 rounded-full bg-[#333] flex items-center justify-center"
                >
                  <X :size="14" class="text-gray-500" />
                </div>
                <span class="text-sm text-gray-400">Nenhum responsável</span>
              </button>
              <div class="h-px bg-[#333] my-1" />
              <!-- Empty state -->
              <div v-if="members.length === 0" class="p-4 text-center">
                <p class="text-xs text-gray-500">Nenhum membro criado.</p>
                <p class="text-[10px] text-gray-600 mt-1">
                  Acesse o painel de membros para criar.
                </p>
              </div>
              <button
                v-for="member in members"
                :key="member.id"
                @click="selectAssignee(member)"
                class="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#252528] transition-colors"
                :class="{ 'bg-blue-500/10': task.assigneeId === member.id }"
              >
                <div class="w-8 h-8 rounded-full overflow-hidden">
                  <img
                    :src="`https://api.dicebear.com/7.x/avataaars/svg?seed=${member.avatar}`"
                    :alt="member.name"
                    class="w-full h-full object-cover"
                  />
                </div>
                <div class="flex-1 text-left">
                  <p class="text-sm text-white">{{ member.name }}</p>
                  <p class="text-[10px] text-gray-500">{{ member.role }}</p>
                </div>
                <Check
                  v-if="task.assigneeId === member.id"
                  :size="16"
                  class="text-blue-400"
                />
              </button>
            </div>
          </div>
        </Transition>
      </div>

      <!-- Due Date Section -->
      <div class="relative" ref="datePickerRef">
        <label
          class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block"
          >Data de Conclusão</label
        >
        <button
          @click="showDatePicker = !showDatePicker"
          class="flex items-center gap-3 w-full p-2.5 rounded-xl bg-[#202023] border border-[#333] hover:border-[#444] transition-colors"
        >
          <div
            :class="[
              'w-8 h-8 rounded-full flex items-center justify-center',
              task.dueDate
                ? daysRemaining !== null && daysRemaining < 0
                  ? 'bg-red-500/20'
                  : daysRemaining !== null && daysRemaining <= 3
                    ? 'bg-orange-500/20'
                    : 'bg-blue-500/20'
                : 'bg-[#333]',
            ]"
          >
            <Calendar
              :size="16"
              :class="
                task.dueDate
                  ? daysRemaining !== null && daysRemaining < 0
                    ? 'text-red-400'
                    : daysRemaining !== null && daysRemaining <= 3
                      ? 'text-orange-400'
                      : 'text-blue-400'
                  : 'text-gray-500'
              "
            />
          </div>
          <div class="flex-1 text-left">
            <span v-if="task.dueDate" class="text-sm text-white">{{
              formattedDueDate
            }}</span>
            <span v-else class="text-sm text-gray-500">Definir prazo</span>
            <p
              v-if="task.dueDate && daysRemaining !== null"
              class="text-[10px]"
              :class="
                daysRemaining < 0
                  ? 'text-red-400'
                  : daysRemaining <= 3
                    ? 'text-orange-400'
                    : 'text-gray-500'
              "
            >
              {{
                daysRemaining < 0
                  ? `${Math.abs(daysRemaining)} dia${Math.abs(daysRemaining) !== 1 ? "s" : ""} atrasado`
                  : daysRemaining === 0
                    ? "Vence hoje"
                    : `${daysRemaining} dia${daysRemaining !== 1 ? "s" : ""} restante${daysRemaining !== 1 ? "s" : ""}`
              }}
            </p>
          </div>
          <ChevronDown :size="16" class="text-gray-500" />
        </button>

        <!-- Date Picker Popup -->
        <Transition name="popup">
          <div
            v-if="showDatePicker"
            class="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1d] border border-[#333] rounded-2xl shadow-2xl overflow-hidden z-50 p-4"
          >
            <div class="flex flex-col gap-3">
              <p class="text-xs text-gray-400 font-medium">
                Selecione a data de conclusão
              </p>
              <input
                type="date"
                :value="inputDateValue"
                @change="
                  (e) => updateDueDate((e.target as HTMLInputElement).value)
                "
                class="w-full bg-[#252528] border border-[#444] rounded-xl p-3 text-sm text-white outline-none focus:border-blue-500 transition-colors [color-scheme:dark]"
              />
              <div class="flex gap-2">
                <button
                  v-if="task.dueDate"
                  @click="clearDueDate"
                  class="flex-1 py-2 px-3 rounded-xl bg-red-500/10 text-red-400 text-xs font-medium hover:bg-red-500/20 transition-colors"
                >
                  Remover prazo
                </button>
                <button
                  @click="showDatePicker = false"
                  class="flex-1 py-2 px-3 rounded-xl bg-[#333] text-gray-300 text-xs font-medium hover:bg-[#444] transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </div>

      <!-- Teams/Tags -->
      <div>
        <label
          class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 block"
          >Equipes</label
        >
        <div class="flex flex-wrap gap-2">
          <button
            v-for="team in availableTeams"
            :key="team"
            @click="toggleTag(team)"
            :class="[
              'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
              task.tags.includes(team)
                ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                : 'bg-[#2A2A2E] text-gray-400 border-[#333] hover:border-[#444]',
            ]"
          >
            {{ team }}
          </button>
        </div>
      </div>

      <!-- Checklist -->
      <div>
        <label
          class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"
        >
          <CheckSquare :size="12" /> Checklist
        </label>
        <div class="flex flex-col gap-1">
          <div
            v-for="(item, i) in task.checklist"
            :key="i"
            class="flex items-center gap-2 group py-1"
          >
            <button
              @click="toggleChecklistItem(i)"
              :class="[
                'w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0',
                item.done
                  ? 'bg-blue-600 border-blue-600'
                  : 'border-gray-600 hover:border-gray-400',
              ]"
            >
              <Check v-if="item.done" :size="10" class="text-white" />
            </button>
            <input
              :class="[
                'bg-transparent outline-none text-xs w-full py-0.5',
                item.done ? 'text-gray-500 line-through' : 'text-gray-300',
              ]"
              :value="item.text"
              @input="
                (e) =>
                  updateChecklistItemText(
                    i,
                    (e.target as HTMLInputElement).value,
                  )
              "
              placeholder="Item da checklist"
            />
            <button
              @click="removeChecklistItem(i)"
              class="opacity-0 group-hover:opacity-100 text-red-500/70 hover:text-red-400 transition-opacity"
            >
              <X :size="12" />
            </button>
          </div>
          <button
            @click="addChecklistItem"
            class="text-gray-500 hover:text-gray-300 text-xs flex items-center gap-1.5 mt-1 transition-colors py-1"
          >
            <Plus :size="12" /> Adicionar item
          </button>
        </div>
      </div>

      <!-- Comments -->
      <div>
        <label
          class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"
        >
          <MessageSquare :size="12" /> Comentários
        </label>
        <div
          class="flex flex-col gap-2 mb-3 max-h-32 overflow-y-auto custom-scrollbar"
        >
          <template v-if="task.comments && task.comments.length > 0">
            <div
              v-for="comment in task.comments"
              :key="comment.id"
              class="bg-[#202023] p-2.5 rounded-xl border border-[#333]"
            >
              <div class="flex justify-between items-center mb-1">
                <span class="text-[10px] font-bold text-gray-400">Usuário</span>
                <span class="text-[9px] text-gray-600">{{ comment.date }}</span>
              </div>
              <p class="text-xs text-gray-300">{{ comment.text }}</p>
            </div>
          </template>
          <p v-else class="text-xs text-gray-600 italic">
            Nenhum comentário ainda.
          </p>
        </div>
        <div class="flex gap-2">
          <input
            class="bg-[#202023] border border-[#333] rounded-xl p-2.5 text-xs text-gray-300 w-full focus:border-blue-500 outline-none transition-colors"
            placeholder="Escreva um comentário..."
            :value="newComment"
            @input="
              (e) =>
                emit('update:newComment', (e.target as HTMLInputElement).value)
            "
            @keydown="handleKeyDown"
          />
          <button
            @click="emit('addComment')"
            class="bg-blue-600 hover:bg-blue-500 text-white p-2.5 rounded-xl transition-colors"
          >
            <Send :size="14" />
          </button>
        </div>
      </div>
    </div>

    <div class="p-5 border-t border-[#27272A] mt-auto">
      <button
        @click="emit('deleteTask', task.id)"
        class="w-full flex items-center justify-center gap-2 text-red-500/80 hover:text-red-400 hover:bg-red-500/10 py-2.5 rounded-xl transition-all text-xs font-medium"
      >
        <Trash2 :size="14" /> Excluir Tarefa
      </button>
    </div>
  </div>
</template>

<style scoped>
.popup-enter-active,
.popup-leave-active {
  transition: all 0.2s ease;
}
.popup-enter-from,
.popup-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.progress-bar-animated {
  background-image: linear-gradient(
    -45deg,
    rgba(255, 255, 255, 0.15) 25%,
    transparent 25%,
    transparent 50%,
    rgba(255, 255, 255, 0.15) 50%,
    rgba(255, 255, 255, 0.15) 75%,
    transparent 75%,
    transparent
  );
  background-size: 20px 20px;
  animation: progress-stripes 1s linear infinite;
}

@keyframes progress-stripes {
  0% {
    background-position: 20px 0;
  }
  100% {
    background-position: 0 0;
  }
}
</style>
