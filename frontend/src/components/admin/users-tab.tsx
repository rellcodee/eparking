'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Prohibit,
  Trash,
  Users,
  X,
} from '@phosphor-icons/react';
import {
  AlertBanner,
  EmptyState,
  ListRowSkeleton,
  LoadingDots,
  PaginationBar,
  RoleAvatar,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type { AuthUser, PaginatedResponse, RoleUser } from '@/types/api';

const ROLE_OPTIONS: RoleUser[] = ['admin', 'petugas', 'owner', 'customer'];

export function UsersTab() {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RoleUser>('petugas');
  const [statusAktif, setStatusAktif] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (roleFilter) params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiFetch<PaginatedResponse<AuthUser>>(
        `/user?${params.toString()}`,
      );
      setUsers(res.data);
      setTotal(res.meta.total);
      setTotalPages(Math.max(1, res.meta.total_pages));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data user');
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const openCreateForm = () => {
    setEditingUser(null);
    setNamaLengkap('');
    setUsername('');
    setPassword('');
    setRole('petugas');
    setStatusAktif(true);
    setError(null);
    setShowForm(true);
  };

  const openEditForm = (u: AuthUser) => {
    setEditingUser(u);
    setNamaLengkap(u.nama_lengkap);
    setUsername(u.username);
    setPassword('');
    setRole(u.role);
    setStatusAktif(u.status_aktif ?? true);
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (editingUser) {
        const body: Record<string, unknown> = {
          nama_lengkap: namaLengkap,
          role,
          status_aktif: statusAktif,
        };
        if (password.trim()) {
          body.password = password;
        }
        await apiFetch(`/user/${editingUser.id_user}`, {
          method: 'PATCH',
          body,
        });
      } else {
        await apiFetch('/user', {
          method: 'POST',
          body: {
            nama_lengkap: namaLengkap,
            username,
            password,
            role,
            status_aktif: statusAktif,
          },
        });
      }
      setShowForm(false);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (u: AuthUser) => {
    setError(null);
    try {
      await apiFetch(`/user/${u.id_user}`, {
        method: 'PATCH',
        body: { status_aktif: !(u.status_aktif ?? true) },
      });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  };

  const handleDelete = async (u: AuthUser) => {
    setError(null);
    try {
      await apiFetch(`/user/${u.id_user}`, { method: 'DELETE' });
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'User tidak dapat dihapus (kemungkinan terikat riwayat transaksi/kendaraan)',
      );
    }
  };

  return (
    <SectionCard
      title={`Manajemen Pengguna (${total})`}
      subtitle="Buat akun Petugas, Owner, Admin, atau kelola status pengguna"
      icon={<Users size={22} weight="duotone" />}
      action={
        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
            showForm
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-[#00AA13] hover:bg-[#00880D] text-white'
          }`}
        >
          {showForm ? (
            <>
              <X size={16} weight="bold" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <Plus size={16} weight="bold" />
              <span>Tambah User</span>
            </>
          )}
        </button>
      }
    >
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <MagnifyingGlass
            size={16}
            weight="bold"
            className="text-slate-400 absolute left-3.5 top-3"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari nama atau username..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm focus:border-[#00AA13] outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          className="px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] text-sm font-medium focus:border-[#00AA13] outline-none"
        >
          <option value="">Semua Role</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Inline Create/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101828]">
              {editingUser
                ? `Edit User: ${editingUser.username}`
                : 'Buat Akun Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white cursor-pointer"
            >
              <X size={16} weight="bold" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
              />
            </div>

            {!editingUser && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                {editingUser
                  ? 'Password Baru (kosongkan jika tetap)'
                  : 'Password'}
              </label>
              <input
                type="password"
                required={!editingUser}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleUser)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={statusAktif}
              onChange={(e) => setStatusAktif(e.target.checked)}
              className="rounded accent-[#00AA13]"
            />
            <span>Akun Aktif</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880D] disabled:bg-emerald-300 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-2 transition"
            >
              {submitting ? (
                <>
                  <span>Menyimpan</span>
                  <LoadingDots tone="white" />
                </>
              ) : (
                'Simpan User'
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-600 text-xs sm:text-sm font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3 px-3 font-bold">Nama & Username</th>
              <th className="py-3 px-3 font-bold">Role</th>
              <th className="py-3 px-3 font-bold">Status</th>
              <th className="py-3 px-3 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-4 px-1">
                  <ListRowSkeleton variant="table" count={4} />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6">
                  <EmptyState
                    icon={<Users size={26} weight="duotone" />}
                    title="Tidak ada user ditemukan"
                    description="Ubah kata kunci pencarian atau tambah user baru."
                  />
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const active = u.status_aktif ?? true;
                return (
                  <tr key={u.id_user} className="hover:bg-[#F5F6F8]/70">
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <RoleAvatar
                          role={u.role}
                          namaLengkap={u.nama_lengkap}
                          size="sm"
                        />
                        <div>
                          <p className="font-bold text-[#101828]">
                            {u.nama_lengkap}
                          </p>
                          <p className="text-xs font-mono text-slate-500">
                            @{u.username}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge label={u.role} tone="slate" uppercase />
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge
                        label={active ? 'Aktif' : 'Diblokir'}
                        tone={active ? 'green' : 'red'}
                        dot
                      />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          title={active ? 'Blokir user' : 'Aktifkan user'}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer transition"
                        >
                          {active && <Prohibit size={13} weight="bold" />}
                          <span>{active ? 'Blokir' : 'Aktifkan'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(u)}
                          className="p-2 rounded-xl text-slate-500 hover:text-[#00AA13] hover:bg-[#E6F7E8] cursor-pointer transition"
                          title="Edit"
                        >
                          <PencilSimple size={17} weight="duotone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                          title="Hapus"
                        >
                          <Trash size={17} weight="duotone" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalPages={totalPages}
        total={total}
        limit={10}
        onPageChange={setPage}
      />
    </SectionCard>
  );
}
