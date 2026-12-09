'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeInfo,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  User as UserIcon,
} from 'lucide-react';
import { AuthGlassShell } from '@/components/auth/auth-glass-shell';
import { LoadingDots } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

export default function RegisterPage() {
  const { register, user } = useAuth();
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reset state notifikasi saat meninggalkan halaman registrasi (termasuk cache Next.js)
  useEffect(() => {
    return () => {
      setSuccessMessage(null);
      setError(null);
    };
  }, []);

  const isPasswordValid = password.length >= 6;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const registeredUser = await register(namaLengkap, username, password);
      setSuccessMessage(
        `Akun ${registeredUser.nama_lengkap} berhasil dibuat. Mengalihkan...`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthGlassShell
      mode="register"
      title="Buat akun pengendara"
      subtitle="Simpan kendaraan di Garasi Digital dan booking slot parkir tanpa antre."
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="animate-eparking-form-switch flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50/90 backdrop-blur-md border border-red-200/80 text-red-700 text-xs sm:text-sm font-medium shadow-xs"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {user && successMessage && (
          <div
            role="status"
            className="animate-eparking-form-switch flex items-start gap-2.5 p-3.5 rounded-2xl bg-[var(--gojek-mint)]/95 backdrop-blur-md border border-[#00AA13]/25 text-[var(--gojek-green-dark)] text-xs sm:text-sm font-semibold shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[var(--gojek-green)]" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="group">
            <label
              htmlFor="register-nama"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Nama Lengkap
            </label>
            <div className="relative">
              <BadgeInfo className="w-4 h-4 text-slate-400 group-focus-within:text-[var(--gojek-green)] transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="register-nama"
                type="text"
                required
                autoComplete="name"
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Ahmad Dermawan"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200/90 bg-white/75 hover:bg-white/95 focus:bg-white focus:border-[var(--gojek-green)] focus:ring-4 focus:ring-[#00AA13]/15 focus:shadow-[0_0_24px_rgba(0,170,19,0.12)] outline-none text-sm text-[var(--foreground)] placeholder:text-slate-400 transition-all duration-200"
              />
            </div>
          </div>

          <div className="group">
            <label
              htmlFor="register-username"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 group-focus-within:text-[var(--gojek-green)] transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="register-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ahmad99"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200/90 bg-white/75 hover:bg-white/95 focus:bg-white focus:border-[var(--gojek-green)] focus:ring-4 focus:ring-[#00AA13]/15 focus:shadow-[0_0_24px_rgba(0,170,19,0.12)] outline-none text-sm text-[var(--foreground)] placeholder:text-slate-400 transition-all duration-200"
              />
            </div>
          </div>

          <div className="group">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="register-password"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
              >
                Password (min. 6 karakter)
              </label>
              {password.length > 0 && (
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isPasswordValid
                      ? 'text-[var(--gojek-green-dark)]'
                      : 'text-amber-600'
                  }`}
                >
                  {isPasswordValid
                    ? 'Panjang terpenuhi'
                    : `${password.length}/6 karakter`}
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-[var(--gojek-green)] transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-3 rounded-2xl border border-slate-200/90 bg-white/75 hover:bg-white/95 focus:bg-white focus:border-[var(--gojek-green)] focus:ring-4 focus:ring-[#00AA13]/15 focus:shadow-[0_0_24px_rgba(0,170,19,0.12)] outline-none text-sm text-[var(--foreground)] placeholder:text-slate-400 transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-[var(--gojek-green-dark)] hover:bg-[var(--gojek-mint)]/80 transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="group relative w-full py-3.5 px-5 rounded-2xl bg-[var(--gojek-green)] hover:bg-[var(--gojek-green-dark)] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm shadow-[0_12px_28px_-8px_rgba(0,170,19,0.5)] hover:shadow-[0_16px_32px_-8px_rgba(0,136,13,0.55)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer inline-flex items-center justify-center gap-2 overflow-hidden"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/40"
            />
            {submitting ? (
              <>
                <span>Mendaftarkan</span>
                <LoadingDots tone="white" />
              </>
            ) : (
              <>
                <span>Daftar &amp; Masuk</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>
      </div>
    </AuthGlassShell>
  );
}
