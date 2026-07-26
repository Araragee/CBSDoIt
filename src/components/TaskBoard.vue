<script setup lang="ts">
import { ref } from 'vue';
import { Task } from '../composables/useTasks';
import TaskItem from './TaskItem.vue';
import { Plus, ListTodo, CheckCircle } from '@lucide/vue';

defineProps<{
  tasks: Task[];
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'add-task', title: string, category: Task['category'], priority: Task['priority']): void;
  (e: 'toggle-task', id: string): void;
  (e: 'delete-task', id: string): void;
}>();

const newTitle = ref('');
const newCategory = ref<Task['category']>('feature');
const newPriority = ref<Task['priority']>('medium');

function handleCreate() {
  if (!newTitle.value.trim()) return;
  emit('add-task', newTitle.value, newCategory.value, newPriority.value);
  newTitle.value = '';
}
</script>

<template>
  <div class="glass-card rounded-2xl p-6 shadow-xl space-y-6">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <ListTodo class="w-5 h-5" />
        </div>
        <div>
          <h2 class="text-base font-bold text-slate-100">Tasks & Roadmap</h2>
          <p class="text-xs text-slate-400">Manage MVP items connected to TS Backend</p>
        </div>
      </div>
      <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
        {{ tasks.length }} {{ tasks.length === 1 ? 'Task' : 'Tasks' }}
      </span>
    </div>

    <!-- Add Task Form -->
    <form @submit.prevent="handleCreate" class="flex flex-col sm:flex-row gap-3">
      <input 
        v-model="newTitle"
        type="text" 
        placeholder="Add a new task..."
        class="flex-1 bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
      />

      <div class="flex gap-2">
        <select 
          v-model="newCategory"
          class="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="feature">Feature</option>
          <option value="task">Task</option>
          <option value="bug">Bug</option>
          <option value="general">General</option>
        </select>

        <select 
          v-model="newPriority"
          class="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <button 
          type="submit"
          :disabled="!newTitle.trim()"
          class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm flex items-center gap-1.5 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus class="w-4 h-4" />
          <span>Add</span>
        </button>
      </div>
    </form>

    <!-- Task List -->
    <div class="space-y-3">
      <div v-if="loading" class="text-center py-8 text-slate-500 text-sm">
        Loading tasks...
      </div>

      <div v-else-if="tasks.length === 0" class="text-center py-10 border border-dashed border-slate-800 rounded-xl">
        <CheckCircle class="w-8 h-8 mx-auto text-slate-600 mb-2" />
        <p class="text-sm font-medium text-slate-400">All tasks completed!</p>
        <p class="text-xs text-slate-600 mt-0.5">Add a task above to get started.</p>
      </div>

      <TaskItem 
        v-for="task in tasks" 
        :key="task.id" 
        :task="task" 
        @toggle="(id) => emit('toggle-task', id)"
        @delete="(id) => emit('delete-task', id)"
      />
    </div>
  </div>
</template>
