import { useState, useEffect } from 'react';

interface TaskFormProps {
  onSubmit: (data: { title: string; description?: string; status?: string }) => void;
  onCancel: () => void;
  initialData?: {
    title: string;
    description: string | null;
    status: string;
  } | null;
  isLoading?: boolean;
}

export default function TaskForm({ onSubmit, onCancel, initialData, isLoading }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('TODO');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setStatus(initialData.status);
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      ...(description && { description }),
      status,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-40 animate-fade-in p-4">
      <div className="glass-panel w-full max-w-lg mx-auto animate-slide-up rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <h2 className="text-xl font-bold text-dark-100 mb-6">
          {initialData ? 'Edit Task' : 'Create New Task'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-dark-300 mb-1">
              Title *
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Enter task title..."
              required
              maxLength={255}
            />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-dark-300 mb-1">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field min-h-[100px] resize-none"
              placeholder="Enter task description..."
              maxLength={2000}
            />
          </div>
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-dark-300 mb-1">
              Status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input-field"
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={isLoading || !title.trim()} className="btn-primary flex-1">
              {isLoading ? 'Saving...' : initialData ? 'Update Task' : 'Create Task'}
            </button>
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
