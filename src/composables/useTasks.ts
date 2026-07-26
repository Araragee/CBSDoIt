import { ref, computed } from 'vue';

export interface Task {
  id: string;
  title: string;
  category: 'feature' | 'bug' | 'task' | 'general';
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  createdAt: string;
}

export interface BackendHealth {
  status: 'online' | 'degraded' | 'offline';
  serverTime: string;
  version: string;
  memoryUsageMb: number;
  activeTasksCount: number;
}

export function useTasks() {
  const tasks = ref<Task[]>([]);
  const loading = ref<boolean>(false);
  const error = ref<string | null>(null);

  const health = ref<BackendHealth | null>(null);
  const healthLoading = ref<boolean>(false);

  const completedCount = computed(() => tasks.value.filter(t => t.completed).length);
  const pendingCount = computed(() => tasks.value.filter(t => !t.completed).length);
  const completionPercentage = computed(() => {
    if (tasks.value.length === 0) return 0;
    return Math.round((completedCount.value / tasks.value.length) * 100);
  });

  async function fetchTasks() {
    loading.value = true;
    error.value = null;
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      if (data.success) {
        tasks.value = data.tasks;
      } else {
        error.value = data.error || 'Failed to fetch tasks';
      }
    } catch (err) {
      error.value = 'Backend server unavailable';
      console.error(err);
    } finally {
      loading.value = false;
    }
  }

  async function fetchHealth() {
    healthLoading.value = true;
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (data.success) {
        health.value = data.data;
      }
    } catch (err) {
      health.value = null;
      console.error(err);
    } finally {
      healthLoading.value = false;
    }
  }

  async function addTask(title: string, category: Task['category'], priority: Task['priority']) {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, priority })
      });
      const data = await res.json();
      if (data.success) {
        tasks.value.unshift(data.task);
        fetchHealth();
      }
    } catch (err) {
      console.error('Error adding task:', err);
    }
  }

  async function toggleTask(id: string) {
    // Optimistic update
    const task = tasks.value.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
    }

    try {
      const res = await fetch(`/api/tasks/${id}/toggle`, { method: 'PATCH' });
      const data = await res.json();
      if (!data.success && task) {
        task.completed = !task.completed; // revert on failure
      }
    } catch (err) {
      if (task) task.completed = !task.completed;
      console.error('Error toggling task:', err);
    }
  }

  async function deleteTask(id: string) {
    const prev = [...tasks.value];
    tasks.value = tasks.value.filter(t => t.id !== id);

    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) {
        tasks.value = prev; // revert
      } else {
        fetchHealth();
      }
    } catch (err) {
      tasks.value = prev;
      console.error('Error deleting task:', err);
    }
  }

  return {
    tasks,
    loading,
    error,
    health,
    healthLoading,
    completedCount,
    pendingCount,
    completionPercentage,
    fetchTasks,
    fetchHealth,
    addTask,
    toggleTask,
    deleteTask
  };
}
