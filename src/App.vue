<script setup lang="ts">
import { onMounted } from 'vue';
import { useTasks } from './composables/useTasks';
import BackendStatusCard from './components/BackendStatusCard.vue';
import TaskBoard from './components/TaskBoard.vue';
import { Layers, GitBranch, ExternalLink, CheckCircle2, Sparkles } from '@lucide/vue';

const {
  tasks,
  loading,
  health,
  healthLoading,
  completedCount,
  completionPercentage,
  fetchTasks,
  fetchHealth,
  addTask,
  toggleTask,
  deleteTask
} = useTasks();

onMounted(() => {
  fetchTasks();
  fetchHealth();
});
</script>

<template>
  <div class="min-h-screen bg-slate-950 bg-grid-pattern text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
    <!-- Top Header Navigation -->
    <header class="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Layers class="w-5 h-5 text-white" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                CBS Do It
              </h1>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                MVP Stack
              </span>
            </div>
            <p class="text-xs text-slate-400">Vue 3 • TS • Tailwind v4 • Vite • TS Backend</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <a 
            href="https://github.com/Araragee/CBSDoIt" 
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all shadow-sm"
          >
            <GitBranch class="w-4 h-4 text-indigo-400" />
            <span class="hidden sm:inline">GitHub Repository</span>
            <ExternalLink class="w-3 h-3 text-slate-500" />
          </a>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-8">
      <!-- Hero Banner -->
      <section class="relative rounded-3xl overflow-hidden glass-card p-6 sm:p-10 border border-slate-800/80">
        <div class="absolute -right-20 -bottom-20 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -left-20 -top-20 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl pointer-events-none"></div>

        <div class="relative z-10 max-w-2xl space-y-4">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium">
            <Sparkles class="w-3.5 h-3.5" />
            <span>Fullstack TypeScript Template</span>
          </div>

          <h2 class="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Lightweight MVP Architecture with In-Memory TS Backend
          </h2>

          <p class="text-sm sm:text-base text-slate-400 leading-relaxed">
            Built with Vue 3 Composition API, Vite build system, Tailwind CSS v4 styling, and a clean Node TypeScript backend server ready for fast iteration without database overhead.
          </p>

          <!-- Quick Stats Row -->
          <div class="pt-2 flex flex-wrap gap-4 text-xs font-medium">
            <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <CheckCircle2 class="w-4 h-4 text-indigo-400" />
              <span class="text-slate-300">{{ completedCount }} / {{ tasks.length }} Completed</span>
            </div>
            <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <div class="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
                <div class="bg-indigo-500 h-full transition-all duration-500" :style="{ width: `${completionPercentage}%` }"></div>
              </div>
              <span class="text-slate-300 font-mono">{{ completionPercentage }}%</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Grid Layout for Dashboard Widgets -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Sidebar / Status Panel -->
        <div class="lg:col-span-1 space-y-6">
          <BackendStatusCard 
            :health="health" 
            :loading="healthLoading"
            @refresh="fetchHealth"
          />

          <!-- Architecture Info Card -->
          <div class="glass-card rounded-2xl p-6 space-y-3">
            <h3 class="text-sm font-semibold text-slate-200">Tech Stack Overview</h3>
            <ul class="text-xs space-y-2 text-slate-400">
              <li class="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span>Frontend Framework</span>
                <span class="text-slate-200 font-semibold">Vue 3.5 (Composition API)</span>
              </li>
              <li class="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span>Styling Engine</span>
                <span class="text-slate-200 font-semibold">Tailwind CSS v4</span>
              </li>
              <li class="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span>Build Tool</span>
                <span class="text-slate-200 font-semibold">Vite 6</span>
              </li>
              <li class="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span>Backend Server</span>
                <span class="text-slate-200 font-semibold">Node.js Express + TS</span>
              </li>
              <li class="flex items-center justify-between py-1">
                <span>Version Control</span>
                <span class="text-slate-200 font-semibold">Git & GitHub CLI</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Task Management Area -->
        <div class="lg:col-span-2">
          <TaskBoard 
            :tasks="tasks"
            :loading="loading"
            @add-task="addTask"
            @toggle-task="toggleTask"
            @delete-task="deleteTask"
          />
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
      <div class="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>CBS Do It MVP • Built with Vue 3, Vite, Tailwind CSS & TypeScript</p>
        <p class="font-mono text-[11px] text-slate-600">CBSDoIt Repository</p>
      </div>
    </footer>
  </div>
</template>
