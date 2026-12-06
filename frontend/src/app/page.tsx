'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRinging,
  Camera,
  CheckCircle,
  ClockCountdown,
  CreditCard,
  DeviceMobile,
  MapPin,
  QrCode,
  ShieldCheck,
  SignIn,
  Ticket,
  UserPlus,
} from '@phosphor-icons/react';
import {
  BrandLogo,
  HeroCarousel,
  RoleAvatar,
  StatusBadge,
  VehicleIcon,
  type HeroCarouselSlide,
} from '@/components/ui';
import { getDashboardPathByRole, useAuth } from '@/context/auth-context';
import type { JenisKendaraan, RoleUser } from '@/types/api';

const LANDING_SLIDES: HeroCarouselSlide[] = [
  {
    id: 'slide-booking',
    imageSrc: '/carousel/first.webp',
    alt: 'Booking slot parkir digital ITC Depok City',
    href: '/register',
  },
  {
    id: 'slide-qris',
    imageSrc: '/carousel/second.webp',
    alt: 'Pembayaran parkir cepat via QRIS dan Tunai',
    href: '/login',
  },
  {
    id: 'slide-gate',
    imageSrc: '/carousel/third.webp',
    alt: 'Check-in dan check-out gerbang cepat dengan QR scanner',
    href: '/login',
  },
];

const VEHICLE_ZONES: Array<{
  jenis: JenisKendaraan;
  title: string;
  desc: string;
  tag: string;
}> = [
  {
    jenis: 'mobil',
    title: 'Zona Khusus Mobil',
    desc: 'Blok area tertata khusus kendaraan roda empat agar manuver dan kapasitas selalu terjaga.',
    tag: 'Blok Terorganisir',
  },
  {
    jenis: 'motor',
    title: 'Zona Khusus Motor',
    desc: 'Akses cepat roda dua dengan blok terpisah dan kuota slot terpantau real-time.',
    tag: 'Akses Cepat',
  },
  {
    jenis: 'lainnya',
    title: 'Zona Kendaraan Lainnya',
    desc: 'Area fleksibel untuk kendaraan niaga ringan maupun tipe campuran sesuai aturan blok.',
    tag: 'Multi-Kendaraan',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Daftar & Garasi Digital',
    desc: 'Buat akun Customer dalam hitungan detik dan simpan plat nomor kendaraanmu sekali saja.',
    icon: DeviceMobile,
  },
  {
    step: '02',
    title: 'Booking Slot 30 Menit',
    desc: 'Pilih blok yang sesuai jenis kendaraanmu dan kunci slot agar tidak kehabisan tempat.',
    icon: ClockCountdown,
  },
  {
    step: '03',
    title: 'Scan QR di Gerbang',
    desc: 'Petugas gerbang cukup scan QR E-Ticket via kamera atau cetak karcis masuk Go-Show.',
    icon: QrCode,
  },
  {
    step: '04',
    title: 'Bayar QRIS atau Tunai',
    desc: 'Lunasi langsung via QRIS Midtrans di HP atau tunai di kasir lengkap dengan rincian kembalian.',
    icon: CreditCard,
  },
];

const ROLE_CARDS: Array<{
  role: RoleUser;
  name: string;
  badge: string;
  highlights: string[];
}> = [
  {
    role: 'customer',
    name: 'Customer / Pengendara',
    badge: 'Pengguna Utama',
    highlights: [
      'Garasi Digital untuk banyak kendaraan',
      'Booking slot parkir 30 menit + QR E-Ticket',
      'Self-Checkout QRIS & notifikasi real-time',
    ],
  },
  {
    role: 'petugas',
    name: 'Petugas Gerbang',
    badge: 'Operasional Gate',
    highlights: [
      'Scan QR/Barcode langsung lewat kamera HP/laptop',
      'Check-in Pre-Book maupun Go-Show umum',
      'Cetak karcis thermal 58mm + hitung kembalian tunai',
    ],
  },
  {
    role: 'admin',
    name: 'Admin Operasional',
    badge: 'Back-Office',
    highlights: [
      'Atur blok area & jenis kendaraan yang diizinkan',
      'Kelola tarif per jam, user akun & master kendaraan',
      'Pantau log aktivitas login & transaksi sistem',
    ],
  },
  {
    role: 'owner',
    name: 'Owner Eksekutif',
    badge: 'Laporan & Omzet',
    highlights: [
      'Pantau pendapatan & tingkat okupansi tiap area',
      'Filter transaksi harian, mingguan, bulanan & rentang tanggal',
      'Unduh laporan lengkap format Excel (.xlsx) & PDF (.pdf)',
    ],
  },
];

export default function LandingPage() {
  const { user, isLoading } = useAuth();
  const dashboardHref = user ? getDashboardPathByRole(user.role) : '/login';

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#101828] flex flex-col">
      {/* Top Public Navbar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <a href="#alur" className="hover:text-[#00AA13] transition">
              Cara Kerja
            </a>
            <a href="#zona" className="hover:text-[#00AA13] transition">
              Zona Parkir
            </a>
            <a href="#peran" className="hover:text-[#00AA13] transition">
              Peran Sistem
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {!isLoading && user ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-xs font-bold transition shadow-xs"
              >
                <RoleAvatar
                  role={user.role}
                  namaLengkap={user.nama_lengkap}
                  size="xs"
                />
                <span className="max-w-[140px] truncate">
                  Dashboard {user.nama_lengkap}
                </span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#101828] transition"
                >
                  <SignIn size={15} weight="bold" />
                  <span>Masuk</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-xs font-bold transition shadow-xs"
                >
                  <UserPlus size={15} weight="bold" />
                  <span>Daftar</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F7E8] text-[#00880D] text-xs font-bold">
                <MapPin size={15} weight="duotone" />
                <span>ITC Depok City · Managed by eParking Team</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#101828] tracking-tight leading-[1.12]">
                Parkir Makin Cepat,{' '}
                <span className="text-[#00AA13]">Booking &amp; Bayar</span> Tanpa
                Antre.
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Platform e-Parking terpadu untuk reservasi slot 30 menit lewat
                QR E-Ticket, validasi gerbang dengan kamera scanner, cetak struk
                thermal, hingga pembayaran QRIS &amp; tunai real-time.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!isLoading && user ? (
                  <Link
                    href={dashboardHref}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-sm font-bold transition shadow-sm"
                  >
                    <span>Lanjut ke Dashboard</span>
                    <ArrowRight size={18} weight="bold" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-sm font-bold transition shadow-sm"
                    >
                      <Ticket size={18} weight="duotone" />
                      <span>Daftar &amp; Booking Sekarang</span>
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-200 bg-white hover:bg-[#F5F6F8] text-[#101828] text-sm font-bold transition"
                    >
                      <SignIn size={18} weight="duotone" />
                      <span>Masuk ke Akun</span>
                    </Link>
                  </>
                )}
              </div>

              {/* Compact Feature Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                {[
                  {
                    icon: ClockCountdown,
                    label: 'Hold Slot 30 Menit',
                  },
                  {
                    icon: Camera,
                    label: 'Scan Kamera Gerbang',
                  },
                  {
                    icon: BellRinging,
                    label: 'Notifikasi Real-Time',
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.label}
                      className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 text-xs font-semibold text-slate-700"
                    >
                      <Icon
                        size={16}
                        weight="duotone"
                        className="text-[#00AA13] shrink-0"
                      />
                      <span className="truncate">{feat.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="p-2 rounded-[28px] bg-[#F5F6F8] border border-slate-200/80 shadow-xs">
                <HeroCarousel slides={LANDING_SLIDES} />
              </div>
              <div className="flex items-center justify-between px-2 text-[11px] font-medium text-slate-500">
                <span>Mendukung Pre-Book Online &amp; Go-Show Gerbang</span>
                <span className="inline-flex items-center gap-1 text-[#00880D] font-bold">
                  <ShieldCheck size={14} weight="duotone" />
                  Tervalidasi Real-Time
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Zona & Jenis Kendaraan */}
        <section id="zona" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#00AA13]">
                Blok Parkir Terorganisir
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] mt-1">
                Zona Dipisah Sesuai Jenis Kendaraan
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md">
              Setiap blok area memiliki aturan jenis kendaraan yang diizinkan
              agar slot rapi dan tidak salah blok saat booking maupun masuk.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {VEHICLE_ZONES.map((zone) => (
              <div
                key={zone.jenis}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_2px_10px_rgba(16,24,40,0.03)] space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#E6F7E8] flex items-center justify-center">
                    <VehicleIcon jenis={zone.jenis} size="xl" />
                  </div>
                  <StatusBadge label={zone.tag} tone="green" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-[#101828]">
                    {zone.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {zone.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cara Kerja / Alur Digital */}
        <section id="alur" className="bg-white border-y border-slate-200/70 py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#00AA13]">
                Alur Praktis 4 Langkah
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] mt-1">
                Dari Garasi Digital sampai Keluar Gerbang
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-3xl bg-[#F5F6F8] border border-slate-200/80 p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-2xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center">
                        <Icon size={22} weight="duotone" />
                      </div>
                      <span className="text-xs font-extrabold font-mono text-slate-400">
                        STEP {item.step}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-extrabold text-[#101828]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Ekosistem 4 Peran */}
        <section id="peran" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#00AA13]">
                Ekosistem Terintegrasi
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] mt-1">
                Satu Sistem untuk Semua Peran
              </h2>
            </div>
            <Link
              href="/login"
              className="text-xs font-bold text-[#00AA13] hover:text-[#00880D] inline-flex items-center gap-1"
            >
              <span>Masuk dengan akunmu</span>
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLE_CARDS.map((card) => (
              <div
                key={card.role}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-[0_2px_10px_rgba(16,24,40,0.03)] space-y-4"
              >
                <div className="flex items-center gap-3.5">
                  <RoleAvatar role={card.role} namaLengkap={card.name} size="lg" />
                  <div className="min-w-0">
                    <StatusBadge label={card.badge} tone="green" />
                    <h3 className="text-base font-extrabold text-[#101828] mt-1">
                      {card.name}
                    </h3>
                  </div>
                </div>

                <ul className="space-y-2 pt-1">
                  {card.highlights.map((text) => (
                    <li
                      key={text}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-600"
                    >
                      <CheckCircle
                        size={16}
                        weight="fill"
                        className="text-[#00AA13] shrink-0 mt-0.5"
                      />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="rounded-[28px] bg-[#00AA13] text-white p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Mulai Parkir Lebih Mudah di ITC Depok City
              </h2>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                Daftar sebagai Customer untuk booking slot sebelum berangkat,
                atau masuk ke akun Petugas, Admin, dan Owner.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#00880D] hover:bg-[#E6F7E8] text-xs sm:text-sm font-extrabold transition"
              >
                <UserPlus size={16} weight="bold" />
                <span>Daftar Akun Baru</span>
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#00880D] hover:bg-[#00730B] border border-white/25 text-white text-xs sm:text-sm font-bold transition"
              >
                <SignIn size={16} weight="bold" />
                <span>Masuk</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-7">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>·</span>
            <span>Managed by eParking Team</span>
          </div>

          <div className="flex items-center gap-4 font-semibold">
            <Link href="/login" className="hover:text-[#00AA13] transition">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-[#00AA13] transition">
              Daftar Customer
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
