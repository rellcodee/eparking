'use client';

import React from 'react';
import type { JenisKendaraan } from '@/types/api';

const VEHICLE_ASSET_MAP: Record<JenisKendaraan, { src: string; alt: string }> = {
  mobil: { src: '/vehicles/car.webp', alt: 'Mobil' },
  motor: { src: '/vehicles/motorcycle.webp', alt: 'Motor' },
  lainnya: { src: '/vehicles/truck.webp', alt: 'Kendaraan Lainnya' },
};

const SIZE_CLASS_MAP = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
} as const;

interface VehicleIconProps {
  jenis: JenisKendaraan;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function VehicleIcon({
  jenis,
  size = 'md',
  className = '',
}: VehicleIconProps) {
  const asset = VEHICLE_ASSET_MAP[jenis] ?? VEHICLE_ASSET_MAP.mobil;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset.src}
      alt={asset.alt}
      draggable={false}
      className={`${SIZE_CLASS_MAP[size]} object-contain shrink-0 select-none ${className}`}
    />
  );
}

