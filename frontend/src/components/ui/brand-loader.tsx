'use client';

import React from 'react';

interface LoadingDotsProps {
  tone?: 'green' | 'white' | 'slate';
  size?: 'sm' | 'md';
}

const DOT_COLOR_MAP = {
  green: 'bg-[#00AA13]',
  white: 'bg-white',
  slate: 'bg-slate-400',
} as const;

export function LoadingDots({
  tone = 'green',
  size = 'sm',
}: LoadingDotsProps) {
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';
  const color = DOT_COLOR_MAP[tone];

  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      <span className={`${dotSize} rounded-full ${color} animate-eparking-dot-1`} />
      <span className={`${dotSize} rounded-full ${color} animate-eparking-dot-2`} />
      <span className={`${dotSize} rounded-full ${color} animate-eparking-dot-3`} />
    </span>
  );
}

interface ParkingIconSvgProps {
  fill: string;
}

/**
 * Ilustrasi ikon Mobil hadap depan + rambu P dalam kode SVG murni
 * menggunakan fillRule="evenodd" agar kaca, lampu, dan huruf P tetap presisi.
 */
function CarWithSignSvg({ fill }: ParkingIconSvgProps) {
  return (
    <svg
      viewBox="0 0 220 176"
      className="w-full h-full"
      fill="none"
      aria-hidden="true"
    >
      {/* Siluet Mobil + Cutout Kaca Depan & 2 Lampu */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={fill}
        d="
          M 44 52
          H 118
          C 125 52, 130 56, 133 63
          L 142 86
          C 144 85, 147 84, 150 84
          H 152
          C 155.5 84, 158 86.5, 158 90
          V 94
          C 158 97.5, 155.5 100, 151 100
          H 146
          C 148.5 104, 150 109, 150 115
          V 146
          C 150 151, 146 155, 141 155
          H 127
          C 122 155, 118 151, 118 146
          V 138
          H 44
          V 146
          C 44 151, 40 155, 35 155
          H 21
          C 16 155, 12 151, 12 146
          V 115
          C 12 109, 13.5 104, 16 100
          H 11
          C 6.5 100, 4 97.5, 4 94
          V 90
          C 4 86.5, 6.5 84, 10 84
          H 12
          C 15 84, 18 85, 20 86
          L 29 63
          C 32 56, 37 52, 44 52
          Z

          M 49 62
          C 45 62, 41 64.5, 39.5 68.5
          L 31.5 89
          C 30.5 91.5, 32.3 94, 35 94
          H 127
          C 129.7 94, 131.5 91.5, 130.5 89
          L 122.5 68.5
          C 121 64.5, 117 62, 113 62
          Z

          M 33 107
          H 51
          C 53.5 107, 55.5 109, 55.5 111.5
          V 118.5
          C 55.5 121, 53.5 123, 51 123
          H 33
          C 30.5 123, 28.5 121, 28.5 118.5
          V 111.5
          C 28.5 109, 30.5 107, 33 107
          Z

          M 111 107
          H 129
          C 131.5 107, 133.5 109, 133.5 111.5
          V 118.5
          C 133.5 121, 131.5 123, 129 123
          H 111
          C 108.5 123, 106.5 121, 106.5 118.5
          V 111.5
          C 106.5 109, 108.5 107, 111 107
          Z
        "
      />

      {/* Tiang Rambu Parkir */}
      <rect x="182" y="78" width="8" height="76" rx="4" fill={fill} />

      {/* Papan Rambu P + Cutout Huruf P */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={fill}
        d="
          M 166 22
          H 206
          C 211.5 22, 216 26.5, 216 32
          V 72
          C 216 77.5, 211.5 82, 206 82
          H 166
          C 160.5 82, 156 77.5, 156 72
          V 32
          C 156 26.5, 160.5 22, 166 22
          Z

          M 176 34
          V 70
          H 183.5
          V 56.5
          H 191
          C 198 56.5, 202.5 51.8, 202.5 45.2
          C 202.5 38.6, 198 34, 191 34
          Z

          M 183.5 40.5
          H 190
          C 193.3 40.5, 195.2 42.3, 195.2 45.2
          C 195.2 48.2, 193.3 50, 190 50
          H 183.5
          Z
        "
      />
    </svg>
  );
}

interface BrandLoaderProps {
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const CONTAINER_SIZES = {
  sm: 'w-20 h-20 p-4',
  md: 'w-28 h-28 p-6',
  lg: 'w-36 h-36 p-7',
} as const;

export function BrandLoader({
  fullScreen = false,
  size = 'md',
}: BrandLoaderProps) {
  const containerSize = CONTAINER_SIZES[size];

  const content = (
    <div
      role="status"
      aria-label="Memuat"
      className="flex items-center justify-center py-6"
    >
      {/* Container Bulat Netral dengan Padding & Shadow Lembut */}
      <div
        className={`relative ${containerSize} rounded-full bg-white border border-slate-200/80 shadow-[0_8px_28px_rgba(16,24,40,0.06)] flex items-center justify-center`}
      >
        {/* Ikon Mobil + Rambu P dengan Kedap-Kedip Smooth (Abu Netral <-> Hijau Gojek) */}
        <div className="relative w-full h-full animate-eparking-icon-breathe">
          <div className="absolute inset-0">
            <CarWithSignSvg fill="#D0D5DD" />
          </div>
          <div className="absolute inset-0 animate-eparking-icon-glow">
            <CarWithSignSvg fill="#00AA13" />
          </div>
        </div>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6F8] px-4">
        {content}
      </div>
    );
  }

  return content;
}
