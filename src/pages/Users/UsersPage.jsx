import { useEffect, useState, useCallback } from 'react';
import { Plus, Edit3, KeyRound, UserX, Users, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../services/api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { EntityImage, StatusBadge, ErrorState, EmptyState } from '../../components/common/UIComponents';
import { TableSkeleton } from '../../components/loaders/Skeletons';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { formatDateTime } from '../../utils/format';

export function UsersPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [disableTarget, setDisableTarget] = useState(null);

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    mobile_number: '',
    password: '',
    role: 'Staff',
    status: true,
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getAll();
      setUsers(res?.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadUsers();
    });
    return () => {
      cancelled = true;
    };
  }, [loadUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({ name: '', username: '', email: '', mobile_number: '', password: '', role: 'Staff', status: true });
    setFormOpen(true);
  };

  const openEdit = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name || '',
      username: u.username || '',
      email: u.email || '',
      mobile_number: String(u.mobile_number || ''),
      password: '',
      role: u.role || 'Staff',
      status: Boolean(u.status),
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingUser && form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingUser) {
        const payload = { ...form, user_id: editingUser.user_id };
        if (!payload.password) delete payload.password;
        await userApi.update(payload);
        toast.success('User updated successfully');
      } else {
        await userApi.create(form);
        toast.success('User created successfully');
      }
      setFormOpen(false);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Unable to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      await userApi.resetPassword(resetUser.user_id, newPassword);
      toast.success(`Password reset for ${resetUser.name}`);
      setResetUser(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.message || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!disableTarget) return;
    setSaving(true);
    try {
      await userApi.delete(disableTarget.user_id);
      toast.success('User deactivated');
      setDisableTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to deactivate user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Users & Roles</h1>
          <p className="text-sm text-sand-700/75 dark:text-stone-400">
            Manage team access and role permissions for Vardhini Creta.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-[#1d1a17]">
          <table className="w-full text-sm">
            <thead className="border-b bg-sand-50/70 text-left text-xs font-bold dark:bg-[#221e1a]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100 dark:divide-[#2a2520]">
              {users.map((u) => {
                const isSelf = String(u.user_id) === String(currentUser?.user_id);
                const canEditThis = isAdmin || u.role !== 'Admin';
                return (
                  <tr key={u.user_id} className="hover:bg-sand-50/60 dark:hover:bg-[#24201c]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <EntityImage src={u.profile_image} alt={u.name} type="user" className="h-9 w-9 rounded-xl" />
                        <div>
                          <div className="font-bold">{u.name} {isSelf && <span className="text-[10px] text-brand-500">(You)</span>}</div>
                          <div className="text-xs text-sand-700/70 dark:text-stone-400">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{u.email || '—'}</div>
                      <div className="text-sand-700/70 dark:text-stone-400">{u.mobile_number || ''}</div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={u.role} /></td>
                    <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                    <td className="px-4 py-3 text-xs text-sand-700/75 dark:text-stone-400">{formatDateTime(u.last_login)}</td>
                    <td className="px-4 py-3 text-right">
                      {canEditThis && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="rounded-lg border p-1.5 hover:bg-sand-100 dark:hover:bg-[#2a2520]"
                            title="Edit user"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => { setResetUser(u); setNewPassword(''); }}
                            className="rounded-lg border p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                            title="Reset password"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && !isSelf && u.status && (
                            <button
                              type="button"
                              onClick={() => setDisableTarget(u)}
                              className="rounded-lg border p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              title="Deactivate user"
                            >
                              <UserX className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit User Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingUser ? 'Edit User' : 'Add New User'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Username *</label>
              <input
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Mobile Number</label>
              <input
                type="tel"
                value={form.mobile_number}
                onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
              >
                <option value="Staff">Staff</option>
                {isAdmin && <option value="Manager">Manager</option>}
                {isAdmin && <option value="Admin">Admin</option>}
              </select>
            </div>
            {!editingUser && (
              <div>
                <label className="block text-xs font-bold mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm dark:bg-[#141210]"
                />
              </div>
            )}
          </div>

          {editingUser && (
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.checked })}
                className="h-4 w-4 accent-brand-500"
              />
              Account Active
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetUser)}
        onClose={() => setResetUser(null)}
        title="Reset Password"
        subtitle={resetUser ? `Set a new password for ${resetUser.name}` : ''}
        size="sm"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <input
            type="password"
            minLength={6}
            required
            placeholder="New password (min 6 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm dark:bg-[#141210]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetUser(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white">
              {saving ? 'Resetting…' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(disableTarget)}
        onClose={() => setDisableTarget(null)}
        onConfirm={handleDeactivate}
        title="Deactivate User?"
        message={`"${disableTarget?.name}" will no longer be able to log in.`}
        confirmLabel="Deactivate"
        danger
        loading={saving}
      />
    </div>
  );
}
