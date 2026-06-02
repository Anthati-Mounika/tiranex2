import React, { useState, useEffect } from 'react';

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

export default function TaskModal({ task, onSave, onClose }) {
  const isEdit = !!task?.id;
  const [form, setForm] = useState({
    title: '', description: '', status: 'todo', priority: 'medium', dueDate: '', tags: [],
  });
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'todo',
        priority: task.priority || 'medium',
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
        tags: task.tags || [],
      });
    }
  }, [task]);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const addTag = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const tag = tagInput.trim().replace(',', '');
      if (!form.tags.includes(tag)) setForm(f => ({ ...f, tags: [...f.tags, tag] }));
      setTagInput('');
    }
  };
  const removeTag = (t) => setForm(f => ({ ...f, tags: f.tags.filter(x => x !== t) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    setLoading(true); setError('');
    try {
      await onSave({ ...form, dueDate: form.dueDate || null });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3>{isEdit ? 'Edit Task' : 'New Task'}</h3>
        {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>Title *</label>
            <input className="input" value={form.title} onChange={set('title')} placeholder="What needs to be done?" autoFocus />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea className="input" value={form.description} onChange={set('description')} placeholder="Add more details…" />
          </div>
          <div className="modal-row">
            <div className="field">
              <label>Status</label>
              <select className="input" value={form.status} onChange={set('status')}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Priority</label>
              <select className="input" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Due Date</label>
            <input className="input" type="date" value={form.dueDate} onChange={set('dueDate')} />
          </div>
          <div className="field">
            <label>Tags (press Enter)</label>
            <input className="input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={addTag} placeholder="Add a tag…" />
            {form.tags.length > 0 && (
              <div className="tags-list">
                {form.tags.map(t => (
                  <span className="tag" key={t}>
                    {t}
                    <button className="tag-remove" type="button" onClick={() => removeTag(t)}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
