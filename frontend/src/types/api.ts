export type RoleUser = 'admin' | 'petugas' | 'owner' | 'customer';
export type JenisKendaraan = 'motor' | 'mobil' | 'lainnya';
export type StatusTransaksi = 'masuk' | 'keluar';
export type MetodePembayaran = 'cash' | 'qris';
export type StatusPembayaran = 'pending' | 'paid' | 'expired' | 'failed';

export interface AuthUser {
  id_user: string;
  nama_lengkap: string;
  username: string;
  role: RoleUser;
  status_aktif?: boolean;
  _count?: {
    kendaraan: number;
    transaksi: number;
  };
}

export interface AuthResponse {
  message: string;
  access_token: string;
  user: AuthUser;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface Kendaraan {
  id_kendaraan: string;
  plat_nomor: string;
  jenis_kendaraan: JenisKendaraan;
  warna: string;
  pemilik: string;
  id_user: string;
  user?: Pick<AuthUser, 'id_user' | 'nama_lengkap' | 'username'>;
}

export interface AreaParkir {
  id_area: string;
  nama_area: string;
  kapasitas: number;
  terisi: number;
  tersedia: number;
  jenis_diizinkan?: JenisKendaraan[];
}

export interface Tarif {
  id_tarif: string;
  jenis_kendaraan: JenisKendaraan;
  tarif_per_jam: number;
}

export interface ActiveBooking {
  kode_booking: string;
  id_user: string;
  id_kendaraan: string;
  plat_nomor: string;
  jenis_kendaraan: JenisKendaraan;
  id_area: string;
  nama_area: string;
  waktu_booking: string;
  expires_at: number;
}

export interface BookingResponse {
  message: string;
  data: ActiveBooking;
  qr_code_data: string;
  countdown_seconds: number;
}

export interface Transaksi {
  id_parkir: string;
  id_kendaraan: string;
  waktu_masuk: string;
  waktu_keluar: string | null;
  id_tarif: string | null;
  durasi_jam: number | null;
  biaya_total: number | null;
  status: StatusTransaksi;
  id_user: string;
  id_area: string;
  kendaraan: Kendaraan;
  area_parkir: Omit<AreaParkir, 'tersedia'>;
  tarif?: Tarif | null;
  petugas?: Pick<AuthUser, 'id_user' | 'nama_lengkap' | 'username'>;
  pembayaran?: Pembayaran[];
}

export interface Pembayaran {
  id_pembayaran: string;
  id_parkir: string;
  order_id: string;
  metode: MetodePembayaran;
  nominal: number;
  uang_diterima?: number | null;
  kembalian?: number | null;
  status: StatusPembayaran;
  qr_string: string | null;
  payment_url: string | null;
  dibayar_di_gerbang: boolean;
  waktu_bayar: string | null;
  created_at: string;
}

export interface PaymentPreview {
  id_parkir: string;
  status_transaksi: StatusTransaksi;
  sudah_lunas: boolean;
  pembayaran_lunas: Pembayaran | null;
  pembayaran_pending?: Pembayaran | null;
  kendaraan: Kendaraan;
  area_parkir: Omit<AreaParkir, 'tersedia'>;
  waktu_masuk: string;
  estimasi_waktu_keluar: string | null;
  durasi_jam: number;
  tarif_per_jam: number;
  nominal: number;
}

export interface QrisChargeResponse {
  message: string;
  data: Pembayaran & {
    durasi_jam: number;
    tarif_per_jam: number;
  };
}

export interface PaymentStatusResponse {
  order_id: string;
  status: StatusPembayaran;
  nominal: number;
  waktu_bayar: string | null;
  dibayar_di_gerbang: boolean;
  status_transaksi: StatusTransaksi;
}

export interface GateDisplayData {
  order_id: string;
  status: StatusPembayaran;
  nominal: number;
  qr_string: string | null;
  payment_url: string | null;
  waktu_bayar: string | null;
  dibayar_di_gerbang: boolean;
  status_transaksi: StatusTransaksi;
  plat_nomor: string;
  jenis_kendaraan: JenisKendaraan;
  nama_area: string;
  waktu_masuk: string;
}

export interface LogAktivitas {
  id_log: string;
  id_user: string;
  aktivitas: string;
  waktu_aktivitas: string;
  user: Pick<AuthUser, 'id_user' | 'nama_lengkap' | 'username' | 'role'>;
}

export interface LaporanRekap {
  filter: {
    periode: string;
    start_date: string | null;
    end_date: string | null;
  };
  ringkasan: {
    total_pendapatan: number;
    total_transaksi_selesai: number;
    kendaraan_sedang_parkir: number;
    total_durasi_jam: number;
  };
  okupansi_area: Array<AreaParkir & { occupancy_rate_persen: number }>;
  transaksi: PaginatedResponse<Transaksi>;
}

export interface LaporanExportData {
  filter: LaporanRekap['filter'];
  ringkasan: LaporanRekap['ringkasan'];
  okupansi_area: LaporanRekap['okupansi_area'];
  transaksi: Transaksi[];
}

export type TipeNotifikasi = 'info' | 'success' | 'warning' | 'payment';

export interface NotifikasiItem {
  id_notifikasi: string;
  id_user: string;
  judul: string;
  pesan: string;
  tipe: TipeNotifikasi;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotifikasiResponse {
  items: NotifikasiItem[];
  unread_count: number;
}

