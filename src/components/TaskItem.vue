<script setup lang="ts">
import { Task } from '../composables/useTasks';
import { CheckCircle2, Circle, Trash2, Tag } from '@lucide/vue';

defineProps<{
  task: Task;
}>();

const emit = defineEmits<{
  (e: 'toggle', id: string): void;
  (e: 'delete', id: string): void;
}>();

function getPriorityClass(priority: Task['priority']) {
  switch (priority) {
    case 'high':
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    case 'medium':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    default:
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  }
}
</script>

<template>
  <div 
    class="group flex items-center justify-between p-4 rounded-xl glass-card transition-all hover:border-slate-700/80 hover:bg-slate-900/60"
    :class="{ 'opacity-60 bg-slate-950/40': task.completed }"
  >
    <div class="flex items-center gap-3.5 flex-1 min-w-0">
      <button 
        @click="emit('toggle', task.id)"
        class="text-slate-500 hover:text-indigo-400 transition-colors focus:outline-none"
      >
        <CheckCircle2 v-if="task.completed" class="w-5 h-5 text-indigo-500 fill-indigo-500/20" />
        <Circle v-else class="w-5 h-5" />
      </button>

      <div class="flex-1 min-w-0">
        <p 
          class="text-sm font-medium text-slate-200 truncate transition-all"
          :class="{ 'line-through text-slate-500': task.completed }"
        >
          {{ task.title }}
        </p>
        
        <div class="flex items-center gap-2 mt-1">
          <span class="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Tag class="w-3 h-3 text-slate-500" />
            <span class="capitalize">{{ task.category }}</span>
          </span>

          <span 
            class="px-2 py-0.5 rounded text-[10px] font-semibold border uppercase tracking-wider"
            :class="getPriorityClass(task.priority)"
          >
            {{ task.priority }}
          </span>
        </div>
      </div>
    </div>

    <button 
      @click="emit('delete', task.id)"
      class="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
      title="Delete task"
    >
      <Trash2 class="w-4 h-4" />
    </button>
  </div>
</template>
