import { JenisKendaraan } from '@prisma/client';

export interface ActiveBooking {
  kode_booking: string;
  id_user: string;
  id_kendaraan: string;
  plat_nomor: string;
  jenis_kendaraan: JenisKendaraan;
  id_area: string;
  nama_area: string;
  waktu_booking: string;
  expires_at: number; // epoch ms
}

