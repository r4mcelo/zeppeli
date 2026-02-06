<script setup lang="ts">

interface Props {
  modelValue: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  close: []
  create: []
}>()

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    emit('create')
  }
}
</script>

<template>
  <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center">
    <div class="bg-[#1F1F22] border border-[#333] p-6 rounded-2xl shadow-2xl w-96 zoom-in-95">
      <h3 class="text-xl font-bold text-white mb-4">Criar Novo Projeto</h3>
      <input
        autofocus
        class="w-full bg-[#2A2A2E] border border-[#333] rounded-xl p-3 text-white outline-none focus:border-blue-500 transition-colors mb-4"
        placeholder="Nome do projeto..."
        :value="modelValue"
        @input="(e) => emit('update:modelValue', (e.target as HTMLInputElement).value)"
        @keydown="handleKeyDown"
      />
      <div class="flex justify-end gap-2">
        <button
          @click="emit('close')"
          class="px-4 py-2 rounded-xl text-gray-400 hover:bg-[#2A2A2E] transition-colors"
        >
          Cancelar
        </button>
        <button
          @click="emit('create')"
          class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
        >
          Criar Projeto
        </button>
      </div>
    </div>
  </div>
</template>
