'use client';

import React, { useMemo } from 'react';

/**
 * Tabel pola modul resmi ISO/IEC 15417 Code 128 (indeks 0..106).
 * Setiap karakter berjumlah 11 modul (3 bar + 3 spasi), Stop code (106) berjumlah 13 modul.
 */
const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312',
  '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222',
  '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131',
  '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321',
  '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121',
  '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321',
  '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224',
  '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114',
  '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112',
  '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113',
  '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412',
  '211214', '211232', '2331112',
] as const;

const START_CODE_B = 104;
const STOP_CODE = 106;

function encodeCode128B(input: string): {
  bars: Array<{ x: number; width: number }>;
  totalWidth: number;
} {
  const safeText = input || 'EPARKING';
  const codes: number[] = [START_CODE_B];
  let checksum = START_CODE_B;

  let position = 1;
  for (let i = 0; i < safeText.length; i++) {
    const ascii = safeText.charCodeAt(i);
    if (ascii < 32 || ascii > 126) continue;
    const code = ascii - 32;
    codes.push(code);
    checksum += code * position;
    position += 1;
  }

  codes.push(checksum % 103);
  codes.push(STOP_CODE);

  const quietZone = 8;
  let cursor = quietZone;
  const bars: Array<{ x: number; width: number }> = [];

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    for (let j = 0; j < pattern.length; j++) {
      const width = Number(pattern[j]);
      if (j % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
  }

  return {
    bars,
    totalWidth: cursor + quietZone,
  };
}

interface Barcode128Props {
  value: string;
  height?: number;
  className?: string;
}

export function Barcode128({
  value,
  height = 56,
  className = '',
}: Barcode128Props) {
  const { bars, totalWidth } = useMemo(() => encodeCode128B(value), [value]);

  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${height}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={`w-full ${className}`}
      style={{ height }}
      role="img"
      aria-label={`Barcode ${value}`}
    >
      <rect x={0} y={0} width={totalWidth} height={height} fill="#FFFFFF" />
      {bars.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y={0}
          width={bar.width}
          height={height}
          fill="#0F172A"
        />
      ))}
    </svg>
  );
}

