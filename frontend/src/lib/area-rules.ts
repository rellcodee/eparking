import type { AreaParkir, JenisKendaraan } from '@/types/api';

const ALL_TYPES: JenisKendaraan[] = ['motor', 'mobil', 'lainnya'];

const TYPE_LABEL_MAP: Record<JenisKendaraan, string> = {
  motor: 'Motor',
  mobil: 'Mobil',
  lainnya: 'Lainnya',
};

export function normalizeAllowedTypes(
  area?: Pick<AreaParkir, 'jenis_diizinkan'> | null,
): JenisKendaraan[] {
  const raw = area?.jenis_diizinkan;
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...ALL_TYPES];
  }
  const filtered = raw.filter((v): v is JenisKendaraan => ALL_TYPES.includes(v));
  return filtered.length > 0 ? filtered : [...ALL_TYPES];
}

export function isVehicleAllowedInArea(
  area: Pick<AreaParkir, 'jenis_diizinkan'>,
  jenis?: JenisKendaraan | null,
): boolean {
  if (!jenis) return true;
  return normalizeAllowedTypes(area).includes(jenis);
}

export function formatAllowedTypesLabel(
  area: Pick<AreaParkir, 'jenis_diizinkan'>,
): string {
  const types = normalizeAllowedTypes(area);
  if (types.length >= ALL_TYPES.length) {
    return 'Semua Jenis';
  }
  if (types.length === 1) {
    return `Khusus ${TYPE_LABEL_MAP[types[0]]}`;
  }
  return types.map((t) => TYPE_LABEL_MAP[t]).join(' & ');
}

