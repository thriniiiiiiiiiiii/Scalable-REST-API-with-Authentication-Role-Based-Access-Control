import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import { showToast } from '../components/Toast';

interface UserWithCount {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  taskCount: number;
  createdAt: string;
}

export default function Admin() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState<UserWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data.data);
    } catch {
      showToast('Failed to load users', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await api.patch(`/admin/users/${userId}`, { role: newRole });
      showToast(`Role updated to ${newRole}`, 'success');
      fetchUsers();
    } catch {
      showToast('Failed to update role', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-dark-950">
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
              <Link to="/dashboard" className="text-sm text-dark-400 hover:text-primary-400 transition-colors font-medium">
                Dashboard
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-sm text-dark-400">{user?.email}</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  ADMIN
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-dark-100">Admin Panel</h1>
          <p className="text-dark-400 mt-1">Manage users and roles</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-dark-300">Email</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-dark-300">Role</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-dark-300">Tasks</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-dark-300">Joined</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-dark-300">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-dark-700/50 hover:bg-dark-700/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className="text-sm text-dark-100 font-medium">{u.email}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          u.role === 'ADMIN'
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                            : 'bg-primary-500/20 text-primary-400 border-primary-500/30'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-dark-300">{u.taskCount}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-dark-400">
                          {new Date(u.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric', month: 'short', day: 'numeric',
                          })}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => toggleRole(u.id, u.role)}
                          className="text-sm text-primary-400 hover:text-primary-300 font-medium transition-colors"
                        >
                          {u.role === 'ADMIN' ? 'Demote to User' : 'Promote to Admin'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
