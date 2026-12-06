'use client';

import React from 'react';
import type { RoleUser } from '@/types/api';

const ROLE_AVATAR_MAP: Record<RoleUser, { src: string; label: string }> = {
  admin: { src: '/avatars/admin.webp', label: 'Avatar Admin' },
  petugas: { src: '/avatars/petugas.webp', label: 'Avatar Petugas' },
  owner: { src: '/avatars/owner.webp', label: 'Avatar Owner' },
  customer: { src: '/avatars/customer.svg', label: 'Avatar Customer' },
};

const SIZE_CLASSES = {
  xs: 'w-7 h-7',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
} as const;

interface RoleAvatarProps {
  role: RoleUser;
  namaLengkap?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function RoleAvatar({
  role,
  namaLengkap,
  size = 'sm',
  className = '',
}: RoleAvatarProps) {
  const asset = ROLE_AVATAR_MAP[role] ?? ROLE_AVATAR_MAP.customer;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset.src}
      alt={namaLengkap ? `${namaLengkap} (${role})` : asset.label}
      draggable={false}
      className={`${SIZE_CLASSES[size]} rounded-full object-cover bg-[#E6F7E8] ring-1 ring-[#00AA13]/20 shrink-0 select-none ${className}`}
    />
  );
}

