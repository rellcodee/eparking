'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, User as UserIcon, BadgeInfo, AlertCircle } from 'lucide-react';
import { BrandLogo, LoadingDots } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

export default function RegisterPage() {
  const { register } = useAuth();
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(namaLengkap, username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F8FA] px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xs p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <BrandLogo size="md" />
          <h1 className="text-2xl font-bold text-[#101828] pt-2">
            Buat akun pengendara
          </h1>
          <p className="text-sm text-slate-500">
            Simpan kendaraan di Garasi Digital dan booking slot parkir tanpa antre.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Nama Lengkap
            </label>
            <div className="relative">
              <BadgeInfo className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Ahmad Dermawan"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none text-sm transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Username
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ahmad99"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none text-sm transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Password (min. 6 karakter)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none text-sm transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-[#00AA13] hover:bg-[#008E10] disabled:bg-emerald-300 text-white font-semibold text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <span>Mendaftarkan</span>
                <LoadingDots tone="white" />
              </>
            ) : (
              'Daftar & Masuk'
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 flex flex-col gap-2 text-center text-sm text-slate-600">
          <div>
            Sudah punya akun?{' '}
            <Link
              href="/login"
              className="text-[#00AA13] hover:text-[#008E10] font-semibold"
            >
              Masuk di sini
            </Link>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold text-slate-400 hover:text-slate-600"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
