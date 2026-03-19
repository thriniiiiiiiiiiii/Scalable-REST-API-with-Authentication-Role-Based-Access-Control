import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from '../hooks/useTasks';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import { showToast } from '../components/Toast';
import { Link } from 'react-router-dom';

interface EditTask {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<EditTask | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const { data, isLoading, error } = useTasks(page, 10);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const handleCreate = async (taskData: { title: string; description?: string; status?: string }) => {
    try {
      await createTask.mutateAsync(taskData);
      setShowForm(false);
      showToast('Task created successfully!', 'success');
    } catch {
      showToast('Failed to create task', 'error');
    }
  };

  const handleUpdate = async (taskData: { title: string; description?: string; status?: string }) => {
    if (!editingTask) return;
    try {
      await updateTask.mutateAsync({ id: editingTask.id, ...taskData });
      setEditingTask(null);
      showToast('Task updated successfully!', 'success');
    } catch {
      showToast('Failed to update task', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteTask.mutateAsync(id);
      showToast('Task deleted successfully!', 'success');
    } catch {
      showToast('Failed to delete task', 'error');
    }
  };

  const tasks = data?.data || [];
  const pagination = data?.pagination;

  const filteredTasks = statusFilter === 'ALL'
    ? tasks
    : tasks.filter((t: { status: string }) => t.status === statusFilter);

  const statusCounts = {
    ALL: tasks.length,
    TODO: tasks.filter((t: { status: string }) => t.status === 'TODO').length,
    IN_PROGRESS: tasks.filter((t: { status: string }) => t.status === 'IN_PROGRESS').length,
    DONE: tasks.filter((t: { status: string }) => t.status === 'DONE').length,
  };

  return (
    <div className="min-h-screen bg-dark-950 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-primary-900/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-primary-800/10 rounded-full blur-[100px] pointer-events-none"></div>
      {/* Navbar */}
      <nav className="sticky top-0 z-30 bg-dark-900/80 backdrop-blur-md border-b border-dark-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="font-bold text-lg bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
                PrimeTrade
              </span>
            </div>
            <div className="flex items-center gap-4">
              {user?.role === 'ADMIN' && (
                <Link to="/admin" className="text-sm text-dark-400 hover:text-primary-400 transition-colors font-medium">
                  Admin Panel
                </Link>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm text-dark-400">{user?.email}</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  user?.role === 'ADMIN'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                }`}>
                  {user?.role}
                </span>
              </div>
              <button onClick={logout} className="text-sm text-dark-400 hover:text-red-400 transition-colors font-medium">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header + Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-dark-100">Dashboard</h1>
            <p className="text-dark-400 mt-1">
              {user?.role === 'ADMIN' ? 'Managing all tasks' : 'Your task overview'}
            </p>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Task
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total', value: statusCounts.ALL, color: 'from-primary-500/20 to-primary-600/10 border-primary-500/20', filter: 'ALL' },
            { label: 'To Do', value: statusCounts.TODO, color: 'from-amber-500/20 to-amber-600/10 border-amber-500/20', filter: 'TODO' },
            { label: 'In Progress', value: statusCounts.IN_PROGRESS, color: 'from-blue-500/20 to-blue-600/10 border-blue-500/20', filter: 'IN_PROGRESS' },
            { label: 'Done', value: statusCounts.DONE, color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/20', filter: 'DONE' },
          ].map((stat) => (
            <button
              key={stat.filter}
              onClick={() => setStatusFilter(stat.filter)}
              className={`glass-card ${stat.color} border rounded-2xl p-5 text-left transition-all duration-300 ${
                statusFilter === stat.filter 
                  ? 'ring-2 ring-primary-500/50 scale-[1.02] shadow-primary-900/20' 
                  : 'hover:scale-[1.02] hover:border-primary-500/30'
              }`}
            >
              <p className="text-[10px] text-dark-400 font-bold uppercase tracking-wider">{stat.label}</p>
              <p className="text-3xl font-bold text-dark-100 mt-1">{stat.value}</p>
            </button>
          ))}
        </div>

        {/* Task List */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : error ? (
          <div className="card text-center py-12">
            <p className="text-red-400 font-medium">Failed to load tasks</p>
            <p className="text-dark-500 text-sm mt-1">Please try refreshing the page</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="card text-center py-12">
            <div className="w-16 h-16 rounded-full bg-dark-700 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-dark-300 font-medium">No tasks found</p>
            <p className="text-dark-500 text-sm mt-1">Create your first task to get started</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredTasks.map((task: EditTask & { createdAt: string; user?: { email: string } }) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={(t) => setEditingTask(t as EditTask)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-8">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary text-sm disabled:opacity-30"
            >
              Previous
            </button>
            <span className="text-sm text-dark-400 px-4">
              Page {page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              disabled={page === pagination.pages}
              className="btn-secondary text-sm disabled:opacity-30"
            >
              Next
            </button>
          </div>
        )}
      </main>

      {/* Modals */}
      {showForm && (
        <TaskForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          isLoading={createTask.isPending}
        />
      )}
      {editingTask && (
        <TaskForm
          onSubmit={handleUpdate}
          onCancel={() => setEditingTask(null)}
          initialData={editingTask}
          isLoading={updateTask.isPending}
        />
      )}
    </div>
  );
}
