import { useState } from 'react';
import { CheckSquare, Square, Plus, X, ClipboardList } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function TaskList({ project, onTasksChange, isAdmin }) {
  const [newTask, setNewTask] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    try {
      const res = await fetch(`${API_URL}/create_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projet_id: project.id, titre: newTask.trim() })
      });
      const data = await res.json();
      if (data.success) {
        onTasksChange([...(project.tasks || []), data.task]);
        setNewTask('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (task) => {
    try {
      const res = await fetch(`${API_URL}/update_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, completed: !task.completed })
      });
      const data = await res.json();
      if (data.success) {
        onTasksChange((project.tasks || []).map(t =>
          t.id === task.id ? { ...t, completed: !t.completed } : t
        ));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (taskId) => {
    try {
      const res = await fetch(`${API_URL}/delete_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId })
      });
      const data = await res.json();
      if (data.success) {
        onTasksChange((project.tasks || []).filter(t => t.id !== taskId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const tasks = project.tasks || [];
  const done = tasks.filter(t => t.completed).length;

  return (
    <div className="mb-4">
      <h4 style={{ marginBottom: '0.5rem' }}>
        <ClipboardList size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
        Tâches ({done}/{tasks.length})
      </h4>
      <div style={{ background: 'var(--bg-color-secondary)', padding: '0.8rem', borderRadius: '8px', margin: '0.5rem 0' }}>
        {tasks.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.9rem' }}>Aucune tâche.</p>
        ) : (
          tasks.map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
              <span onClick={() => handleToggle(t)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: t.completed ? 'var(--secondary-pastel)' : 'var(--text-muted)', flexShrink: 0 }}>
                {t.completed ? <CheckSquare size={18} /> : <Square size={18} />}
              </span>
              <span style={{ flex: 1, fontSize: '0.9rem', textDecoration: t.completed ? 'line-through' : 'none', color: t.completed ? 'var(--text-muted)' : 'var(--text-main)' }}>{t.titre}</span>
              {isAdmin && (
                <span onClick={() => handleDelete(t.id)} style={{ cursor: 'pointer', color: 'var(--danger-pastel)', flexShrink: 0, opacity: 0.6, fontSize: '0.9rem' }}>
                  <X size={14} />
                </span>
              )}
            </div>
          ))
        )}
        {isAdmin && (
          <form style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }} onSubmit={handleAdd}>
            <input type="text" value={newTask} onChange={e => setNewTask(e.target.value)} className="form-control" placeholder="Nouvelle tâche..." style={{ padding: '0.4rem', fontSize: '0.9rem', background: 'white' }} />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}><Plus size={14} /> Ajouter</button>
          </form>
        )}
      </div>
    </div>
  );
}