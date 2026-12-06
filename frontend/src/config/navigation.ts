import type { ComponentType } from 'react';
import type { IconProps } from '@phosphor-icons/react';
import {
  Car,
  ChartLineUp,
  House,
  MapPin,
  Scroll,
  SignIn,
  SignOut,
  SquaresFour,
  Tag,
  Ticket,
  Users,
} from '@phosphor-icons/react';
import type { RoleUser } from '@/types/api';

export interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<IconProps>;
}

export const ROLE_NAV_ITEMS: Record<RoleUser, NavItem[]> = {
  customer: [
    { label: 'Beranda', href: '/customer', icon: House },
    { label: 'Booking Saya', href: '/customer/booking', icon: Ticket },
    { label: 'Garasi Saya', href: '/customer/garasi', icon: Car },
    { label: 'Area & Tarif', href: '/customer/area', icon: MapPin },
  ],
  petugas: [
    { label: 'Infografis Slot', href: '/petugas', icon: SquaresFour },
    { label: 'Gerbang Masuk', href: '/petugas/masuk', icon: SignIn },
    { label: 'Gerbang Keluar', href: '/petugas/keluar', icon: SignOut },
  ],
  admin: [
    { label: 'Ringkasan', href: '/admin', icon: SquaresFour },
    { label: 'Manajemen User', href: '/admin/users', icon: Users },
    { label: 'Tarif Parkir', href: '/admin/tarif', icon: Tag },
    { label: 'Area Parkir', href: '/admin/area', icon: MapPin },
    { label: 'Kendaraan Global', href: '/admin/kendaraan', icon: Car },
    { label: 'Log Aktivitas', href: '/admin/log', icon: Scroll },
  ],
  owner: [
    { label: 'Rekap & Pendapatan', href: '/owner', icon: ChartLineUp },
  ],
};
