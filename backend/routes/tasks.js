const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const store = require('../models/store');

const broadcast = (wss, userId, event, data) => {
  if (!wss) return;
  wss.clients.forEach(client => {
    if (client.readyState === 1 && client.userId === userId) {
      client.send(JSON.stringify({ event, data }));
    }
  });
};

module.exports = (wss) => {
  // GET all tasks for user
  router.get('/', auth, (req, res) => {
    const { status, priority, search } = req.query;
    let tasks = store.tasks.filter(t => t.userId === req.user.id);
    if (status && status !== 'all') tasks = tasks.filter(t => t.status === status);
    if (priority && priority !== 'all') tasks = tasks.filter(t => t.priority === priority);
    if (search) tasks = tasks.filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description || '').toLowerCase().includes(search.toLowerCase())
    );
    tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(tasks);
  });

  // GET single task
  router.get('/:id', auth, (req, res) => {
    const task = store.tasks.find(t => t.id === req.params.id && t.userId === req.user.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  });

  // CREATE task
  router.post('/', auth, [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('status').optional().isIn(['todo', 'in-progress', 'done']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
  ], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const task = {
      id: uuidv4(),
      userId: req.user.id,
      title: req.body.title,
      description: req.body.description || '',
      status: req.body.status || 'todo',
      priority: req.body.priority || 'medium',
      dueDate: req.body.dueDate || null,
      tags: req.body.tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.tasks.push(task);
    broadcast(wss, req.user.id, 'task:created', task);
    res.status(201).json(task);
  });

  // UPDATE task
  router.put('/:id', auth, (req, res) => {
    const idx = store.tasks.findIndex(t => t.id === req.params.id && t.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Task not found' });

    const updated = {
      ...store.tasks[idx],
      ...req.body,
      id: store.tasks[idx].id,
      userId: req.user.id,
      updatedAt: new Date().toISOString(),
    };
    store.tasks[idx] = updated;
    broadcast(wss, req.user.id, 'task:updated', updated);
    res.json(updated);
  });

  // DELETE task
  router.delete('/:id', auth, (req, res) => {
    const idx = store.tasks.findIndex(t => t.id === req.params.id && t.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Task not found' });
    store.tasks.splice(idx, 1);
    broadcast(wss, req.user.id, 'task:deleted', { id: req.params.id });
    res.json({ message: 'Task deleted' });
  });

  // STATS
  router.get('/meta/stats', auth, (req, res) => {
    const tasks = store.tasks.filter(t => t.userId === req.user.id);
    res.json({
      total: tasks.length,
      todo: tasks.filter(t => t.status === 'todo').length,
      inProgress: tasks.filter(t => t.status === 'in-progress').length,
      done: tasks.filter(t => t.status === 'done').length,
      high: tasks.filter(t => t.priority === 'high').length,
    });
  });

  return router;
};
