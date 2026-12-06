import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TipeNotifikasi } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AreaParkirService } from '../area-parkir/area-parkir.service';
import { NotifikasiService } from '../notifikasi/notifikasi.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ActiveBooking } from './interfaces/booking.interface';

const BOOKING_TTL_MS = 30 * 60 * 1000; // Batas aktif mutlak: 30 Menit
const CACHE_BUFFER_MS = 5 * 60 * 1000; // Buffer 5 menit agar data cache tidak hilang sebelum cron release

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);
  // Menyimpan metadata booking aktif agar Cron tetap tahu id_area meski TTL cache habis
  private activeBookings: Map<string, ActiveBooking> = new Map();

  constructor(
    private readonly prisma: PrismaService,
    private readonly areaParkirService: AreaParkirService,
    private readonly notifikasiService: NotifikasiService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Membuat Reservasi Mandiri (Pre-Booking) & Tahan Slot Kuota (TTL: 30 Menit)
   */
  async createBooking(idUser: string, dto: CreateBookingDto) {
    // 1. Verifikasi Kendaraan
    const kendaraan = await this.prisma.tb_kendaraan.findUnique({
      where: { id_kendaraan: dto.id_kendaraan },
    });
    if (!kendaraan) {
      throw new NotFoundException('Kendaraan tidak ditemukan');
    }
    if (kendaraan.id_user !== idUser) {
      throw new ForbiddenException('Kendaraan ini bukan milik Anda');
    }

    // 2. Verifikasi Area Parkir, Jenis Kendaraan Diizinkan & Ketersediaan Kuota
    const area = await this.prisma.tb_area_parkir.findUnique({
      where: { id_area: dto.id_area },
    });
    if (!area) {
      throw new NotFoundException('Area parkir tidak ditemukan');
    }
    if (
      !this.areaParkirService.isVehicleAllowedInArea(
        area,
        kendaraan.jenis_kendaraan,
      )
    ) {
      const allowedLabel = this.areaParkirService.formatAllowedTypesLabel(area);
      throw new BadRequestException(
        `Area "${area.nama_area}" hanya menerima kendaraan: ${allowedLabel}`,
      );
    }
    if (area.terisi >= area.kapasitas) {
      throw new BadRequestException('Kapasitas area parkir sudah penuh');
    }

    // 3. Validasi Plat Nomor Ganda (Anti-Spam / Family Trap)
    // Cek A: Apakah pelat nomor sedang punya booking aktif di Cache?
    const activeBookingCode = await this.cacheManager.get<string>(
      `ACTIVE_PLATE:${kendaraan.plat_nomor}`,
    );
    if (activeBookingCode) {
      const existing = this.activeBookings.get(activeBookingCode);
      if (existing && Date.now() >= existing.expires_at) {
        // Jika ternyata sudah lewat 30 menit, langsung release sekarang
        await this.releaseBooking(existing, 'Kedaluwarsa (Auto-Cleanup)');
      } else {
        throw new BadRequestException(
          `Kendaraan dengan plat ${kendaraan.plat_nomor} sedang memiliki booking aktif (${activeBookingCode})`,
        );
      }
    }

    // Cek B: Apakah kendaraan saat ini sedang terparkir di dalam (status 'masuk' di tb_transaksi)?
    const activeTransaction = await this.prisma.tb_transaksi.findFirst({
      where: {
        id_kendaraan: kendaraan.id_kendaraan,
        status: 'masuk',
      },
    });
    if (activeTransaction) {
      throw new BadRequestException(
        `Kendaraan dengan plat ${kendaraan.plat_nomor} saat ini sedang berada di dalam area parkir`,
      );
    }

    // 4. Generate Kode Booking Unik (Format: BKG-XXXXXX)
    const kodeBooking = `BKG-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const now = Date.now();
    const expiresAt = now + BOOKING_TTL_MS;

    // 5. Update kuota area (+1) secara atomik (mencegah race condition overbooking)
    const updated = await this.prisma.tb_area_parkir.updateMany({
      where: {
        id_area: area.id_area,
        terisi: { lt: area.kapasitas },
      },
      data: { terisi: { increment: 1 } },
    });
    if (updated.count === 0) {
      throw new BadRequestException('Kapasitas area parkir sudah penuh');
    }
    await this.areaParkirService.invalidateAvailabilityCache();

    const bookingPayload: ActiveBooking = {
      kode_booking: kodeBooking,
      id_user: idUser,
      id_kendaraan: kendaraan.id_kendaraan,
      plat_nomor: kendaraan.plat_nomor,
      jenis_kendaraan: kendaraan.jenis_kendaraan,
      id_area: area.id_area,
      nama_area: area.nama_area,
      waktu_booking: new Date(now).toISOString(),
      expires_at: expiresAt,
    };

    // 6. Simpan ke CacheModule + Map registry internal
    await this.cacheManager.set(
      `BOOKING:${kodeBooking}`,
      bookingPayload,
      BOOKING_TTL_MS + CACHE_BUFFER_MS,
    );
    await this.cacheManager.set(
      `ACTIVE_PLATE:${kendaraan.plat_nomor}`,
      kodeBooking,
      BOOKING_TTL_MS,
    );
    this.activeBookings.set(kodeBooking, bookingPayload);

    await Promise.all([
      this.notifikasiService.notifyUser(idUser, {
        judul: `Booking Berhasil — ${kodeBooking}`,
        pesan: `Slot parkir di ${area.nama_area} ditahan untuk ${kendaraan.plat_nomor}. Silakan check-in dalam 30 menit.`,
        tipe: TipeNotifikasi.success,
        link: '/customer/booking',
      }),
      this.notifikasiService.notifyIfAreaAlmostFull({
        nama_area: area.nama_area,
        terisi: area.terisi + 1,
        kapasitas: area.kapasitas,
      }),
    ]);

    this.logger.log(
      `[Booking Created] ${kodeBooking} untuk ${kendaraan.plat_nomor} di area ${area.nama_area}. Slot terisi: ${area.terisi + 1}/${area.kapasitas}`,
    );

    return {
      message: 'Booking berhasil dibuat. Silakan check-in dalam 30 menit.',
      data: bookingPayload,
      qr_code_data: kodeBooking,
      countdown_seconds: 1800,
    };
  }

  /**
   * Mengambil data booking aktif dari cache/registry & memvalidasi batas 30 menit
   */
  async getBookingByCode(kodeBooking: string): Promise<ActiveBooking> {
    const booking =
      (await this.cacheManager.get<ActiveBooking>(`BOOKING:${kodeBooking}`)) ??
      this.activeBookings.get(kodeBooking);

    if (!booking) {
      throw new NotFoundException(
        'Kode booking tidak valid atau sudah kedaluwarsa',
      );
    }

    if (Date.now() >= booking.expires_at) {
      await this.releaseBooking(
        booking,
        'Kedaluwarsa (Melewati Batas 30 Menit)',
      );
      throw new NotFoundException(
        'Kode booking sudah kedaluwarsa (melebihi batas 30 menit)',
      );
    }

    return booking;
  }

  /**
   * Pembatalan booking mandiri oleh Customer
   */
  async cancelBooking(kodeBooking: string, idUser: string) {
    const booking = await this.getBookingByCode(kodeBooking);
    if (booking.id_user !== idUser) {
      throw new ForbiddenException('Anda tidak memiliki akses ke booking ini');
    }

    await this.releaseBooking(booking, 'Dibatalkan oleh Pengguna');

    return {
      message: 'Booking berhasil dibatalkan dan kuota area telah dikembalikan.',
    };
  }

  /**
   * Menghapus cache booking dan mengembalikan kuota area (-1) secara idempoten
   */
  async releaseBooking(booking: ActiveBooking, reason: string) {
    // Guard anti double-release: hanya proses jika masih tercatat aktif
    if (!this.activeBookings.has(booking.kode_booking)) {
      return;
    }

    this.activeBookings.delete(booking.kode_booking);
    await this.cacheManager.del(`BOOKING:${booking.kode_booking}`);
    await this.cacheManager.del(`ACTIVE_PLATE:${booking.plat_nomor}`);

    // Kembalikan kuota area (-1) dengan pengaman terisi > 0 agar tidak pernah minus
    await this.prisma.tb_area_parkir.updateMany({
      where: {
        id_area: booking.id_area,
        terisi: { gt: 0 },
      },
      data: {
        terisi: {
          decrement: 1,
        },
      },
    });
    await this.areaParkirService.invalidateAvailabilityCache();

    const isCanceled = reason.toLowerCase().includes('batal');
    await this.notifikasiService.notifyUser(booking.id_user, {
      judul: isCanceled
        ? `Booking ${booking.kode_booking} Dibatalkan`
        : `Booking ${booking.kode_booking} Kedaluwarsa`,
      pesan: isCanceled
        ? `Booking ${booking.plat_nomor} di ${booking.nama_area} berhasil dibatalkan. Kuota slot telah dilepas.`
        : `Reservasi ${booking.plat_nomor} di ${booking.nama_area} berakhir (${reason}).`,
      tipe: TipeNotifikasi.warning,
      link: '/customer/booking',
    });

    this.logger.warn(
      `[Booking Released] ${booking.kode_booking} (${reason}). Kuota area ${booking.id_area} dikembalikan 1.`,
    );
  }

  /**
   * Mengambil dan mengkonsumsi booking untuk check-in petugas
   * (Menghapus dari cache & registry TANPA mengurangi kuota terisi karena langsung jadi transaksi fisik)
   */
  async consumeBookingForCheckIn(kodeBooking: string): Promise<ActiveBooking> {
    const booking = await this.getBookingByCode(kodeBooking);

    this.activeBookings.delete(booking.kode_booking);
    await this.cacheManager.del(`BOOKING:${booking.kode_booking}`);
    await this.cacheManager.del(`ACTIVE_PLATE:${booking.plat_nomor}`);

    return booking;
  }

  /**
   * Cron Job: Otomatis me-release kuota bagi booking yang kedaluwarsa (No-Show)
   * Berjalan setiap 1 menit
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredBookings() {
    const now = Date.now();
    for (const booking of Array.from(this.activeBookings.values())) {
      if (now >= booking.expires_at) {
        await this.releaseBooking(booking, 'Kedaluwarsa (No-Show 30 Menit)');
      }
    }
  }
}
