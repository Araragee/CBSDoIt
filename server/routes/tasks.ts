import { Router, Request, Response } from 'express';
import { TaskItem } from '../types.js';

const router = Router();

// In-memory data store for MVP
let tasks: TaskItem[] = [
  {
    id: '1',
    title: 'Setup Vue 3 + TypeScript Frontend',
    category: 'feature',
    priority: 'high',
    completed: true,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: '2',
    title: 'Configure Tailwind CSS v4 & Modern UI tokens',
    category: 'feature',
    priority: 'high',
    completed: true,
    createdAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
  },
  {
    id: '3',
    title: 'Implement Express TS Backend API',
    category: 'task',
    priority: 'medium',
    completed: true,
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
  {
    id: '4',
    title: 'Push repository to GitHub account',
    category: 'task',
    priority: 'high',
    completed: false,
    createdAt: new Date().toISOString(),
  }
];

// GET /api/tasks
router.get('/', (_req: Request, res: Response) => {
  res.json({ success: true, tasks });
});

// POST /api/tasks
router.post('/', (req: Request, res: Response) => {
  const { title, category, priority } = req.body;

  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ success: false, error: 'Title is required' });
    return;
  }

  const newTask: TaskItem = {
    id: Date.now().toString(),
    title: title.trim(),
    category: category || 'general',
    priority: priority || 'medium',
    completed: false,
    createdAt: new Date().toISOString(),
  };

  tasks.unshift(newTask);
  res.status(201).json({ success: true, task: newTask });
});

// PATCH /api/tasks/:id/toggle
router.patch('/:id/toggle', (req: Request, res: Response) => {
  const { id } = req.params;
  const task = tasks.find(t => t.id === id);

  if (!task) {
    res.status(404).json({ success: false, error: 'Task not found' });
    return;
  }

  task.completed = !task.completed;
  res.json({ success: true, task });
});

// DELETE /api/tasks/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const initialLength = tasks.length;
  tasks = tasks.filter(t => t.id !== id);

  if (tasks.length === initialLength) {
    res.status(404).json({ success: false, error: 'Task not found' });
    return;
  }

  res.json({ success: true, message: 'Task deleted successfully' });
});

export default router;
