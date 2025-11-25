import React, { useState, useEffect } from 'react';
import TaskItem from './TaskItem';
import type { Task } from '../hooks/usePlanner';

interface Props {
  day: string;
  tasks: Task[];
  onAddTask: (day: string, title: string, time: string, category?: string, recurrence?: 'none' | 'daily' | 'weekly') => void;
  onUpdateTask: (day: string, id: string, title: string, time: string, category?: string, recurrence?: 'none' | 'daily' | 'weekly') => void;
  onDeleteTask: (day: string, id: string) => void;
  onMoveTask: (fromDay: string, toDay: string, id: string, toIndex?: number) => void;
}

export default function DayColumn({ day, tasks, onAddTask, onUpdateTask, onDeleteTask, onMoveTask }: Props) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newCategory, setNewCategory] = useState('personal');
  const [newRecurrence, setNewRecurrence] = useState<'none' | 'daily' | 'weekly'>('none');

  useEffect(() => {
    const onCancel = () => setShowAddForm(false);
    window.addEventListener('planner:cancel', onCancel as EventListener);
    return () => window.removeEventListener('planner:cancel', onCancel as EventListener);
  }, []);

  // Drag/reorder state
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const tasksListRef = React.useRef<HTMLDivElement | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    const list = tasksListRef.current;
    if (!list) return;
    const rect = list.getBoundingClientRect();
    const children = Array.from(list.querySelectorAll('.task-item')) as HTMLElement[];
    const y = e.clientY;
    let idx = children.length; // default to end
    for (let i = 0; i < children.length; i++) {
      const cRect = children[i].getBoundingClientRect();
      const mid = cRect.top + cRect.height / 2;
      if (y < mid) {
        idx = i;
        break;
      }
    }
    setDragOverIndex(idx);
  };

  const clearDragOver = () => setDragOverIndex(null);

  const handleAddTask = () => {
    if (newTitle.trim()) {
      onAddTask(day, newTitle, newTime, newCategory as any, newRecurrence);
      setNewTitle('');
      setNewTime('09:00');
      setShowAddForm(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    try {
      const txt = e.dataTransfer.getData('text/plain');
      const payload = JSON.parse(txt);
      if (payload && payload.id && payload.fromDay) {
        const index = dragOverIndex ?? undefined;
        onMoveTask(payload.fromDay, day, payload.id, index);
      }
    } catch (err) {
      void err;
    }
  };

  return (
    <div className="day-column" role="region" aria-label={day}>
      <div className="day-header">{day}</div>
      <div
        className="tasks-list"
        ref={tasksListRef}
        onDragOver={handleDragOver}
        onDragLeave={clearDragOver}
        onDrop={(e) => {
          handleDrop(e);
          clearDragOver();
        }}
      >
        {tasks.map((t, i) => (
          <React.Fragment key={t.id}>
            {dragOverIndex === i && <div className="drop-placeholder" />}
            <TaskItem
              day={day}
              task={t}
                onUpdate={(title, time, category, recurrence) => onUpdateTask(day, t.id, title, time, category, recurrence)}
              onDelete={() => onDeleteTask(day, t.id)}
            />
          </React.Fragment>
        ))}
        {dragOverIndex === tasks.length && <div className="drop-placeholder" />}
      </div>
      {showAddForm ? (
        <div className="add-task-form">
          <input
            type="text"
            placeholder="Task title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask();
              if (e.key === 'Escape') setShowAddForm(false);
            }}
            className="task-input"
          />
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="task-time-input"
          />
          <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="task-category-select">
            <option value="personal">Personal</option>
            <option value="work">Work</option>
            <option value="urgent">Urgent</option>
          </select>
            <select value={newRecurrence} onChange={(e) => setNewRecurrence(e.target.value as any)} className="task-recurrence-select">
              <option value="none">No recurrence</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          <div className="form-actions">
            <button className="btn-save" onClick={handleAddTask}>
              Save
            </button>
            <button className="btn-cancel" onClick={() => setShowAddForm(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button className="btn-add-task" onClick={() => setShowAddForm(true)}>
          + Add Task
        </button>
      )}
    </div>
  );
}
