<script setup lang="ts">
import { BackendHealth } from '../composables/useTasks';
import { Server, Activity, Cpu, Clock, RefreshCw } from '@lucide/vue';

defineProps<{
  health: BackendHealth | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'refresh'): void;
}>();
</script>

<template>
  <div class="glass-card rounded-2xl p-6 shadow-xl relative overflow-hidden group">
    <div class="absolute -right-12 -top-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all"></div>
    
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-3">
        <div class="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Server class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-sm font-semibold text-slate-200">TS Express Backend</h3>
          <p class="text-xs text-slate-400">Node API (Port 3280)</p>
        </div>
      </div>
      <button 
        @click="emit('refresh')"
        :disabled="loading"
        class="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors disabled:opacity-50"
        title="Refresh health check"
      >
        <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
      </button>
    </div>

    <div v-if="health" class="grid grid-cols-2 gap-3 pt-2">
      <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
        <div class="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
          <Activity class="w-3.5 h-3.5 text-emerald-400" />
          <span>Status</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span class="text-sm font-bold capitalize text-emerald-400">{{ health.status }}</span>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
        <div class="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
          <Cpu class="w-3.5 h-3.5 text-indigo-400" />
          <span>Heap Memory</span>
        </div>
        <p class="text-sm font-bold text-slate-100">{{ health.memoryUsageMb }} MB</p>
      </div>

      <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 col-span-2 flex items-center justify-between">
        <div class="flex items-center gap-1.5 text-xs text-slate-400">
          <Clock class="w-3.5 h-3.5 text-slate-400" />
          <span>Server Version</span>
        </div>
        <span class="text-xs font-mono text-indigo-300 bg-indigo-950/60 border border-indigo-800/40 px-2 py-0.5 rounded">
          {{ health.version }}
        </span>
      </div>
    </div>

    <div v-else class="py-6 text-center text-xs text-slate-500">
      Backend offline or initializing...
    </div>
  </div>
</template>
