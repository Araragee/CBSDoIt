export interface TaskItem {
  id: string;
  title: string;
  category: 'feature' | 'bug' | 'task' | 'general';
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  createdAt: string;
}

export interface ApiStatusResponse {
  status: 'online' | 'degraded' | 'offline';
  serverTime: string;
  version: string;
  memoryUsageMb: number;
  activeTasksCount: number;
}
