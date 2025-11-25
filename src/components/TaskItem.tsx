import React, { useState, useEffect } from 'react';
import type { Task, Category } from '../hooks/usePlanner';

interface Props {
  day?: string;
  task: Task;
  onUpdate: (title: string, time: string, category?: Category, recurrence?: 'none' | 'daily' | 'weekly') => void;
  onDelete: () => void;
}

export default function TaskItem({ day, task, onUpdate, onDelete }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editTime, setEditTime] = useState(task.time);
  const [editCategory, setEditCategory] = useState<Category>(task.category || 'personal');
  const [editRecurrence, setEditRecurrence] = useState<'none' | 'daily' | 'weekly'>(task.recurrence || 'none');

  useEffect(() => {
    const onCancel = () => setIsEditing(false);
    window.addEventListener('planner:cancel', onCancel as EventListener);
    return () => window.removeEventListener('planner:cancel', onCancel as EventListener);
  }, []);

  const handleSave = () => {
    if (editTitle.trim()) {
      onUpdate(editTitle, editTime, editCategory, editRecurrence);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <div className="task-item task-editing">
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="task-input"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave();
            if (e.key === 'Escape') setIsEditing(false);
          }}
        />
        <input
          type="time"
          value={editTime}
          onChange={(e) => setEditTime(e.target.value)}
          className="task-time-input"
        />
        <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as Category)} className="task-category-select">
          <option value="personal">Personal</option>
          <option value="work">Work</option>
          <option value="urgent">Urgent</option>
        </select>
        <select value={editRecurrence} onChange={(e) => setEditRecurrence(e.target.value as any)} className="task-recurrence-select">
          <option value="none">No recurrence</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
        <div className="form-actions">
          <button className="btn-save" onClick={handleSave}>
            Save
          </button>
          <button className="btn-cancel" onClick={() => setIsEditing(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const handleDragStart = (e: React.DragEvent) => {
    const payload = { id: task.id, fromDay: day || '', category: task.category || 'personal' };
    try {
      e.dataTransfer.setData('text/plain', JSON.stringify(payload));
      // allow copy/move
      e.dataTransfer.effectAllowed = 'move';

      // Improve drag ghost: create a lightweight drag image
      try {
        const clone = document.createElement('div');
        clone.style.padding = '8px 12px';
        clone.style.background = 'white';
        clone.style.border = '1px solid rgba(0,0,0,0.08)';
        clone.style.borderRadius = '8px';
        clone.style.boxShadow = '0 6px 18px rgba(11,37,69,0.12)';
        clone.style.fontSize = '13px';
        clone.style.color = getComputedStyle(document.body).color || '#000';
        clone.innerText = task.title;
        document.body.appendChild(clone);
        // setDragImage expects an element and offset
        e.dataTransfer.setDragImage(clone, 10, 10);
        // remove clone after a short delay
        setTimeout(() => clone.remove(), 0);
      } catch (err) {
        void err;
      }
    } catch (err) {
      void err;
    }
  };

  return (
    <div className={`task-item category-${task.category || 'personal'}`} draggable onDragStart={handleDragStart}>
      <div className="task-content">
        <div className="task-title">{task.title}</div>
        {task.time && <div className="task-time">{task.time}</div>}
        <div className="task-category-badge">{(task.category || 'personal').toUpperCase()}</div>
      </div>
      <div className="task-actions">
        <button className="btn-edit" onClick={() => setIsEditing(true)} title="Edit">
          ✎
        </button>
        <button className="btn-delete" onClick={onDelete} title="Delete">
          ✕
        </button>
      </div>
    </div>
  );
}
