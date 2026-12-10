'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRinging,
  Camera,
  Car,
  ClockCountdown,
  CreditCard,
  DeviceMobile,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
} from '@phosphor-icons/react';
import {
  BenefitFeatureItem,
  HeroPhoneShowcase,
  LandingNavbar,
  OfferMarqueeStrip,
  ParkingHighlightCard,
  PetugasPopoutShowcase,
  RevealSection,
  SubjectHaloShowcase,
  type OfferMarqueeItem,
  type ParkingHighlightCardProps,
} from '@/components/landing';
import { BrandLogo } from '@/components/ui';
import { getDashboardPathByRole, useAuth } from '@/context/auth-context';

const SECTION_CONTAINER = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';

const USER_OFFERS: OfferMarqueeItem[] = [
  {
    icon: <Ticket size={17} weight="duotone" />,
    label: 'Booking Slot Tanpa Biaya Tambahan',
    badge: 'Free',
  },
  {
    icon: <ClockCountdown size={17} weight="duotone" />,
    label: 'Hold Parkir Otomatis 30 Menit',
  },
  {
    icon: <Car size={17} weight="duotone" />,
    label: 'Garasi Digital Multi-Kendaraan',
  },
  {
    icon: <CreditCard size={17} weight="duotone" />,
    label: 'Bayar Fleksibel QRIS & Tunai',
  },
  {
    icon: <QrCode size={17} weight="duotone" />,
    label: 'Masuk Gerbang Cepat Scan E-Ticket',
  },
  {
    icon: <MapPin size={17} weight="duotone" />,
    label: 'Cek Slot Kosong Real-Time Sebelum Berangkat',
  },
  {
    icon: <BellRinging size={17} weight="duotone" />,
    label: 'Notifikasi Status Parkir Langsung ke Akun',
  },
];

const POPULAR_PARKING_ZONES: ParkingHighlightCardProps[] = [
  {
    badge: 'Khusus Mobil',
    title: 'Blok Area Mobil',
    description:
      'Zona terpisah khusus kendaraan roda empat agar parkir lebih luas, aman, dan tidak bercampur motor.',
    priceLabel: 'Rp 5.000 / jam',
    imageSrc: '/vehicles/car.webp',
    imageAlt: 'Zona parkir khusus mobil',
    href: '/register',
  },
  {
    badge: 'Khusus Motor',
    title: 'Blok Area Motor',
    description:
      'Slot cepat roda dua dekat akses lobi utama dengan validasi QR E-Ticket dan karcis masuk instan.',
    priceLabel: 'Rp 3.000 / jam',
    imageSrc: '/vehicles/motorcycle.webp',
    imageAlt: 'Zona parkir khusus motor',
    href: '/register',
  },
  {
    badge: 'Multi-Kendaraan',
    title: 'Zona Umum & Niaga',
    description:
      'Blok fleksibel untuk kendaraan lainnya atau area campuran dengan pemantauan okupansi real-time.',
    priceLabel: 'Sesuai Tarif Berlaku',
    imageSrc: '/vehicles/truck.webp',
    imageAlt: 'Zona parkir kendaraan lainnya',
    href: '/login',
  },
];

export default function LandingPage() {
  const { user, isLoading } = useAuth();
  const primaryHref =
    !isLoading && user ? getDashboardPathByRole(user.role) : '/register';

  return (
    <div className="min-h-screen bg-white text-[#101828] flex flex-col">
      <LandingNavbar />

      <main className="flex-1">
        {/* 1. Hero Section */}
        <section
          id="tentang"
          className="scroll-mt-16 bg-white py-14 sm:py-16 lg:py-20"
        >
          <RevealSection immediate>
            <div
              className={`${SECTION_CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center`}
            >
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F7E8] text-[#00880D] text-xs font-bold">
                  <MapPin size={15} weight="duotone" />
                  <span>ITC Depok City · Parkir Aman, Tanpa Ribet</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101828] tracking-tight leading-[1.15]">
                  Platform Parkir Digital{' '}
                  <span className="text-[#00AA13]">
                    Aman &amp; Tanpa Ribet!
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-lg">
                  Pasti eParking! Reservasi slot sesuai blok kendaraanmu lewat QR
                  E-Ticket, scan langsung di palang pintu gerbang, hingga bayar
                  QRIS atau tunai dengan rincian transparan.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={primaryHref}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-linear-to-r from-[#00AA13] to-[#00880D] hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-md shadow-[#00AA13]/20 transition"
                  >
                    <span>
                      {!isLoading && user
                        ? 'Buka Dashboard'
                        : 'Daftar Sekarang'}
                    </span>
                  </Link>

                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-800 bg-white hover:bg-[#F5F6F8] text-[#101828] text-xs sm:text-sm font-bold transition"
                  >
                    <span>Masuk Akun</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroPhoneShowcase />
              </div>
            </div>
          </RevealSection>
        </section>

        {/* 2. Interactive User-Offer Marquee Strip (Moving Smoothly Left) */}
        <OfferMarqueeStrip items={USER_OFFERS} />

        {/* 3. Tim Petugas Pop-Out + Keunggulan Layanan */}
        <section
          id="keunggulan"
          className="scroll-mt-16 bg-white py-14 sm:py-16 lg:py-20"
        >
          <div
            className={`${SECTION_CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center`}
          >
            <RevealSection className="lg:col-span-6">
              <PetugasPopoutShowcase />
            </RevealSection>

            <RevealSection delayMs={100} className="lg:col-span-6 space-y-6">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] leading-snug">
                <span className="text-[#00AA13]">Keunggulan</span> Layanan Parkir
                Digital Kami
              </h2>

              <div className="space-y-5">
                <BenefitFeatureItem
                  icon={<Ticket size={20} weight="duotone" />}
                  title="Booking Gratis & Blok Khusus Kendaraan"
                  description="Setiap blok dipisahkan rapi untuk mobil, motor, atau umum agar slot lebih aman dan nyaman tanpa tambahan biaya booking."
                />
                <BenefitFeatureItem
                  icon={<Camera size={20} weight="duotone" />}
                  title="Masuk & Keluar Cepat Tanpa Antre"
                  description="Cukup tunjukkan QR E-Ticket di gerbang, transaksi tercatat otomatis dengan bukti parkir serta rincian biaya transparan."
                />
                <BenefitFeatureItem
                  icon={<ShieldCheck size={20} weight="duotone" />}
                  title="Bayar Fleksibel & Notifikasi Langsung"
                  description="Pilih QRIS dari HP atau tunai di kasir gerbang, dan terima notifikasi instan dari saat booking hingga selesai parkir."
                />
              </div>
            </RevealSection>
          </div>
        </section>

        {/* 4. Full-Width Green Gradient Band — Pilihan Blok & Tarif Populer */}
        <section
          id="zona-populer"
          className="scroll-mt-16 bg-linear-to-br from-[#00AA13] via-[#009911] to-[#00770B] py-14 sm:py-16 lg:py-20"
        >
          <div className={`${SECTION_CONTAINER} space-y-10`}>
            <RevealSection>
              <div className="text-center space-y-2 max-w-2xl mx-auto text-white">
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Pilihan Blok &amp; Tarif Populer
                </h2>
                <p className="text-xs sm:text-sm text-white/90">
                  Zona parkir tertata rapi sesuai jenis kendaraan dengan tarif
                  transparan per jam di ITC Depok City.
                </p>
              </div>
            </RevealSection>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {POPULAR_PARKING_ZONES.map((zone, idx) => (
                <RevealSection key={zone.title} delayMs={idx * 90}>
                  <ParkingHighlightCard
                    badge={zone.badge}
                    title={zone.title}
                    description={zone.description}
                    priceLabel={zone.priceLabel}
                    imageSrc={zone.imageSrc}
                    imageAlt={zone.imageAlt}
                    href={zone.href}
                  />
                </RevealSection>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Bottom Join / CTA + Pop-Out Circle Customer Visual */}
        <section
          id="gabung"
          className="scroll-mt-16 bg-white py-14 sm:py-16 lg:py-20"
        >
          <div
            className={`${SECTION_CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center`}
          >
            <RevealSection className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] leading-snug">
                  Kami senang menyambutmu di pengalaman parkir{' '}
                  <span className="text-[#00AA13]">serba digital.</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md">
                  Buat akun Customer untuk mulai booking slot dari sekarang, atau
                  masuk ke panel Petugas, Admin, dan Owner yang sudah terdaftar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-linear-to-r from-[#00AA13] to-[#00880D] hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-md shadow-[#00AA13]/20 transition"
                >
                  <span>Gabung Sekarang</span>
                  <ArrowRight size={15} weight="bold" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 hover:bg-[#F5F6F8] text-[#101828] text-xs sm:text-sm font-bold transition"
                >
                  <span>Masuk</span>
                </Link>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center gap-3.5">
                <BrandLogo size="md" />
                <div className="text-xs text-slate-500">
                  <p className="font-bold text-[#101828]">ITC Depok City</p>
                  <p>Managed by eParking Team</p>
                </div>
              </div>
            </RevealSection>

            <RevealSection delayMs={100} className="lg:col-span-6">
              <SubjectHaloShowcase
                shape="orb"
                imageSrc="/illustrations/gabung-customer.webp"
                imageAlt="Pengendara menunjukkan aplikasi eParking di smartphone"
                topBadge={{
                  icon: <DeviceMobile size={17} weight="duotone" />,
                  value: 'App Praktis',
                  label: 'Booking & Garasi',
                }}
                bottomBadge={{
                  icon: <ShieldCheck size={17} weight="duotone" />,
                  value: '100%',
                  label: 'Pantauan Real-Time',
                }}
              />
            </RevealSection>
          </div>
        </section>
      </main>
    </div>
  );
}
