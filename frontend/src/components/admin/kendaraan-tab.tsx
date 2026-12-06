'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Car,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react';
import {
  AlertBanner,
  EmptyState,
  ListRowSkeleton,
  LoadingDots,
  PaginationBar,
  PlateBadge,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type {
  AuthUser,
  JenisKendaraan,
  Kendaraan,
  PaginatedResponse,
} from '@/types/api';

const JENIS_OPTIONS: JenisKendaraan[] = ['motor', 'mobil', 'lainnya'];

export function KendaraanTab() {
  const [vehicles, setVehicles] = useState<Kendaraan[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [jenisFilter, setJenisFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Kendaraan | null>(null);
  const [platNomor, setPlatNomor] = useState('');
  const [jenisKendaraan, setJenisKendaraan] = useState<JenisKendaraan>('mobil');
  const [warna, setWarna] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadVehicles = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search.trim()) params.set('search', search.trim());
      if (jenisFilter) params.set('jenis_kendaraan', jenisFilter);

      const res = await apiFetch<PaginatedResponse<Kendaraan>>(
        `/kendaraan?${params.toString()}`,
      );
      setVehicles(res.data);
      setTotal(res.meta.total);
      setTotalPages(Math.max(1, res.meta.total_pages));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data kendaraan',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, jenisFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadVehicles();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadVehicles]);

  const loadUsersForDropdown = async () => {
    if (users.length > 0) return;
    try {
      const res = await apiFetch<PaginatedResponse<AuthUser>>(
        '/user?limit=100',
      );
      setUsers(res.data);
      if (res.data[0] && !selectedUserId) {
        setSelectedUserId(res.data[0].id_user);
      }
    } catch {
      // Abaikan jika gagal load dropdown user
    }
  };

  const openCreate = async () => {
    setEditing(null);
    setPlatNomor('');
    setJenisKendaraan('mobil');
    setWarna('');
    setError(null);
    setShowForm(true);
    await loadUsersForDropdown();
  };

  const openEdit = (v: Kendaraan) => {
    setEditing(v);
    setPlatNomor(v.plat_nomor);
    setJenisKendaraan(v.jenis_kendaraan);
    setWarna(v.warna);
    setSelectedUserId(v.id_user);
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/kendaraan/${editing.id_kendaraan}`, {
          method: 'PATCH',
          body: {
            plat_nomor: platNomor,
            jenis_kendaraan: jenisKendaraan,
            warna,
          },
        });
      } else {
        await apiFetch('/kendaraan', {
          method: 'POST',
          body: {
            plat_nomor: platNomor,
            jenis_kendaraan: jenisKendaraan,
            warna,
            id_user: selectedUserId || undefined,
          },
        });
      }
      setShowForm(false);
      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan kendaraan',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiFetch(`/kendaraan/${id}`, { method: 'DELETE' });
      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus kendaraan',
      );
    }
  };

  return (
    <SectionCard
      title={`Master Kendaraan Global (${total})`}
      subtitle="Seluruh kendaraan terdaftar dari Customer dan Go-Show"
      icon={<Car size={22} weight="duotone" />}
      action={
        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreate())}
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
              <span>Tambah Kendaraan</span>
            </>
          )}
        </button>
      }
    >
      {/* Filters */}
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
            placeholder="Cari plat nomor atau nama pemilik..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm outline-none focus:border-[#00AA13]"
          />
        </div>
        <select
          value={jenisFilter}
          onChange={(e) => {
            setPage(1);
            setJenisFilter(e.target.value);
          }}
          className="px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] text-sm font-medium capitalize outline-none focus:border-[#00AA13]"
        >
          <option value="">Semua Jenis</option>
          {JENIS_OPTIONS.map((j) => (
            <option key={j} value={j}>
              {j}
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101828]">
              {editing
                ? `Edit Kendaraan: ${editing.plat_nomor}`
                : 'Daftarkan Kendaraan Baru'}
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
                Plat Nomor
              </label>
              <input
                type="text"
                required
                value={platNomor}
                onChange={(e) => setPlatNomor(e.target.value.toUpperCase())}
                placeholder="B 1234 ABC"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono uppercase text-sm outline-none focus:border-[#00AA13]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Jenis Kendaraan
              </label>
              <select
                value={jenisKendaraan}
                onChange={(e) =>
                  setJenisKendaraan(e.target.value as JenisKendaraan)
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm capitalize outline-none focus:border-[#00AA13]"
              >
                {JENIS_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Warna
              </label>
              <input
                type="text"
                required
                value={warna}
                onChange={(e) => setWarna(e.target.value)}
                placeholder="Hitam"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
              />
            </div>

            {!editing && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                  Pemilik Akun
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
                >
                  {users.map((u) => (
                    <option key={u.id_user} value={u.id_user}>
                      {u.nama_lengkap} (@{u.username} - {u.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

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
                'Simpan Kendaraan'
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

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3 px-3 font-bold">Plat Nomor</th>
              <th className="py-3 px-3 font-bold">Jenis & Warna</th>
              <th className="py-3 px-3 font-bold">Pemilik</th>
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
            ) : vehicles.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6">
                  <EmptyState
                    icon={<Car size={26} weight="duotone" />}
                    title="Tidak ada kendaraan ditemukan"
                    description="Ubah filter pencarian atau daftarkan kendaraan baru."
                  />
                </td>
              </tr>
            ) : (
              vehicles.map((v) => (
                <tr key={v.id_kendaraan} className="hover:bg-[#F5F6F8]/70">
                  <td className="py-3.5 px-3">
                    <PlateBadge platNomor={v.plat_nomor} />
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={v.jenis_kendaraan}
                        tone="slate"
                        uppercase
                      />
                      <span className="text-xs sm:text-sm text-slate-700">
                        {v.warna}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-bold text-[#101828] text-xs sm:text-sm">
                      {v.pemilik}
                    </p>
                    {v.user && (
                      <p className="text-xs font-mono text-slate-400">
                        @{v.user.username}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        title="Edit kendaraan"
                        className="p-2 rounded-xl text-slate-500 hover:text-[#00AA13] hover:bg-[#E6F7E8] cursor-pointer transition"
                      >
                        <PencilSimple size={17} weight="duotone" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id_kendaraan)}
                        title="Hapus kendaraan"
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                      >
                        <Trash size={17} weight="duotone" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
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
