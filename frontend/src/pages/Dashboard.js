import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../hooks/useWebSocket';
import { useToast } from '../components/Toast';
import TaskModal from '../components/TaskModal';
import api from '../hooks/useApi';
import { format, isPast, parseISO } from 'date-fns';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };
const STATUS_LABELS = { 'todo': 'To Do', 'in-progress': 'In Progress', 'done': 'Done' };

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, todo: 0, inProgress: 0, done: 0, high: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | { task }
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [wsStatus, setWsStatus] = useState(false);

  const fetchTasks = useCallback(async () => {
    const params = {};
    if (filter !== 'all') params.status = filter;
    if (priorityFilter !== 'all') params.priority = priorityFilter;
    if (search) params.search = search;
    const r = await api.get('/api/tasks', { params });
    setTasks(r.data);
  }, [filter, priorityFilter, search]);

  const fetchStats = useCallback(async () => {
    const r = await api.get('/api/tasks/meta/stats');
    setStats(r.data);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTasks(), fetchStats()]).finally(() => setLoading(false));
  }, [fetchTasks, fetchStats]);

  const handleWsMessage = useCallback(({ event, data }) => {
    if (event === 'connected') { setWsStatus(true); return; }
    if (event === 'task:created') {
      setTasks(t => [data, ...t]);
      fetchStats();
      toast('Task created', 'success');
    } else if (event === 'task:updated') {
      setTasks(t => t.map(x => x.id === data.id ? data : x));
      fetchStats();
    } else if (event === 'task:deleted') {
      setTasks(t => t.filter(x => x.id !== data.id));
      fetchStats();
    }
  }, [fetchStats, toast]);

  const wsRef = useWebSocket(token, handleWsMessage);

  // Reconnect detection
  useEffect(() => {
    const interval = setInterval(() => {
      const ws = wsRef.current;
      setWsStatus(ws && ws.readyState === 1);
    }, 2000);
    return () => clearInterval(interval);
  }, [wsRef]);

  const createTask = async (data) => {
    await api.post('/api/tasks', data);
    // WS will update tasks
  };

  const updateTask = async (data) => {
    await api.put(`/api/tasks/${modal.task.id}`, data);
  };

  const toggleDone = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    await api.put(`/api/tasks/${task.id}`, { status: newStatus });
    setTasks(t => t.map(x => x.id === task.id ? { ...x, status: newStatus } : x));
    fetchStats();
  };

  const deleteTask = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    await api.delete(`/api/tasks/${id}`);
    toast('Task deleted', 'info');
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="dashboard">
      {/* Sidebar overlay for mobile */}
      <div className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">TaskFlow</div>
        <nav className="sidebar-nav">
          {FILTERS.map(f => (
            <button
              key={f.key}
              className={`nav-item ${filter === f.key ? 'active' : ''}`}
              onClick={() => { setFilter(f.key); setSidebarOpen(false); }}
            >
              <span>{f.key === 'all' ? '▦' : f.key === 'todo' ? '○' : f.key === 'in-progress' ? '◑' : '●'}</span>
              {f.label}
              <span className="nav-count">
                {f.key === 'all' ? stats.total : f.key === 'todo' ? stats.todo : f.key === 'in-progress' ? stats.inProgress : stats.done}
              </span>
            </button>
          ))}
          <div style={{ marginTop: 16, paddingLeft: 12, fontSize: 11, color: 'var(--text-dim)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Priority</div>
          {['all', 'high', 'medium', 'low'].map(p => (
            <button
              key={p}
              className={`nav-item ${priorityFilter === p ? 'active' : ''}`}
              onClick={() => { setPriorityFilter(p); setSidebarOpen(false); }}
            >
              <span style={{ fontSize: 10 }}>
                {p === 'high' ? '🔴' : p === 'medium' ? '🟡' : p === 'low' ? '🟢' : '⬜'}
              </span>
              {p === 'all' ? 'All priorities' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="user-avatar">{initials}</div>
          <div className="user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-email">{user?.email}</div>
          </div>
          <button className="logout-btn" onClick={logout} title="Sign out">⏻</button>
        </div>
      </aside>

      {/* Main */}
      <main className="main">
        <div className="topbar">
          <button className="btn btn-icon mobile-menu-btn" onClick={() => setSidebarOpen(o => !o)}>☰</button>
          <div className="topbar-title">
            {filter === 'all' ? 'All Tasks' : STATUS_LABELS[filter] || filter}
          </div>
          <div title={wsStatus ? 'Live updates connected' : 'Reconnecting…'} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-dim)' }}>
            <div className={`ws-dot ${wsStatus ? 'connected' : 'disconnected'}`} />
            <span className="hide-mobile" style={{ fontSize: 12 }}>{wsStatus ? 'Live' : 'Offline'}</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setModal({ task: null })}>
            + New Task
          </button>
        </div>

        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card todo">
            <div className="stat-label">To Do</div>
            <div className="stat-value">{stats.todo}</div>
          </div>
          <div className="stat-card inprogress">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats.inProgress}</div>
          </div>
          <div className="stat-card done">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats.done}</div>
          </div>
          <div className="stat-card high">
            <div className="stat-label">High Priority</div>
            <div className="stat-value">{stats.high}</div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="filter-bar">
          <div className="search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input className="input" placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {/* Task list */}
        <div className="task-area">
          {loading ? (
            <div className="empty-state"><div className="splash-spinner" /></div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No tasks found</h3>
              <p>{search ? 'Try a different search term.' : 'Create your first task to get started!'}</p>
              {!search && <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={() => setModal({ task: null })}>+ New Task</button>}
            </div>
          ) : (
            <div className="task-list">
              {tasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={() => toggleDone(task)}
                  onEdit={() => setModal({ task })}
                  onDelete={() => deleteTask(task.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      {modal !== null && (
        <TaskModal
          task={modal.task}
          onSave={modal.task ? updateTask : createTask}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const isDone = task.status === 'done';
  const isOverdue = task.dueDate && !isDone && isPast(parseISO(task.dueDate));

  return (
    <div className={`task-card ${isDone ? 'done-card' : ''}`} onClick={onEdit}>
      <button
        className={`task-check ${isDone ? 'checked' : ''}`}
        onClick={e => { e.stopPropagation(); onToggle(); }}
        title={isDone ? 'Mark incomplete' : 'Mark complete'}
      />
      <div className="task-body">
        <div className={`task-title ${isDone ? 'done-text' : ''}`}>{task.title}</div>
        {task.description && <div className="task-desc">{task.description}</div>}
        <div className="task-meta">
          <span className={`badge badge-${task.status.replace('-', '')}`}>{STATUS_LABELS[task.status]}</span>
          <span className={`badge badge-${task.priority}`}>{PRIORITY_LABELS[task.priority]}</span>
          {task.dueDate && (
            <span className={`task-date ${isOverdue ? 'overdue' : ''}`}>
              {isOverdue ? '⚠ ' : ''}Due {format(parseISO(task.dueDate), 'MMM d')}
            </span>
          )}
          {task.tags?.map(t => <span className="tag" key={t}>{t}</span>)}
        </div>
      </div>
      <div className="task-actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon btn-sm" onClick={onEdit} title="Edit">✎</button>
        <button className="btn btn-icon btn-sm btn-danger" onClick={onDelete} title="Delete">✕</button>
      </div>
    </div>
  );
}

const STATUS_LABELS = { 'todo': 'To Do', 'in-progress': 'In Progress', 'done': 'Done' };
const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };
