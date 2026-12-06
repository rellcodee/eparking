import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoleUser, TipeNotifikasi } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingService } from '../booking/booking.service';
import { TarifService } from '../tarif/tarif.service';
import { AreaParkirService } from '../area-parkir/area-parkir.service';
import { NotifikasiService } from '../notifikasi/notifikasi.service';
import { CheckInBookingDto } from './dto/checkin-booking.dto';
import { CheckInGoShowDto } from './dto/checkin-goshow.dto';
import { CheckOutDto } from './dto/checkout.dto';
import { QueryActiveTransaksiDto } from './dto/query-active-transaksi.dto';
import {
  buildPaginationMeta,
  resolvePagination,
} from '../common/utils/pagination.util';

@Injectable()
export class TransaksiService {
  private readonly logger = new Logger(TransaksiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookingService: BookingService,
    private readonly tarifService: TarifService,
    private readonly areaParkirService: AreaParkirService,
    private readonly notifikasiService: NotifikasiService,
  ) {}

  /**
   * Skenario Pre-Book (Digital): Check-in via Scan QR / Kode Booking
   */
  async checkInByBooking(idPetugas: string, dto: CheckInBookingDto) {
    // 1. Ambil data dari Cache & hapus status hold-slot
    const booking = await this.bookingService.consumeBookingForCheckIn(
      dto.kode_booking,
    );

    // 2. Terbitkan record baru di tb_transaksi
    const transaksi = await this.prisma.tb_transaksi.create({
      data: {
        id_kendaraan: booking.id_kendaraan,
        id_area: booking.id_area,
        id_user: idPetugas, // Petugas gate yang memproses
        waktu_masuk: new Date(),
        status: 'masuk',
      },
      include: {
        kendaraan: true,
        area_parkir: true,
        petugas: {
          select: {
            id_user: true,
            nama_lengkap: true,
            username: true,
          },
        },
      },
    });

    // 3. Catat ke tb_log_aktivitas & kirim notifikasi check-in ke Customer
    await Promise.all([
      this.prisma.tb_log_aktivitas.create({
        data: {
          id_user: idPetugas,
          aktivitas: `Check-in Pre-Book: ${booking.plat_nomor} (${booking.kode_booking}) di area ${booking.nama_area}`,
        },
      }),
      this.notifikasiService.notifyUser(booking.id_user, {
        judul: `Kendaraan Masuk — ${booking.plat_nomor}`,
        pesan: `Check-in booking ${booking.kode_booking} berhasil di ${booking.nama_area}. Tiket parkir aktif.`,
        tipe: TipeNotifikasi.info,
        link: '/customer',
      }),
    ]);

    this.logger.log(
      `[Check-In Pre-Book] Tiket #${transaksi.id_parkir} terbit untuk ${booking.plat_nomor} oleh Petugas ID ${idPetugas}`,
    );

    return {
      message: 'Check-in berhasil. Struk masuk siap dicetak.',
      data: transaksi,
    };
  }

  /**
   * Skenario Go-Show (Non-Digital): Pengendara umum tanpa aplikasi
   */
  async checkInGoShow(idPetugas: string, dto: CheckInGoShowDto) {
    // 1. Verifikasi Kuota Area & Jenis Kendaraan Diizinkan
    const area = await this.prisma.tb_area_parkir.findUnique({
      where: { id_area: dto.id_area },
    });
    if (!area) {
      throw new NotFoundException('Area parkir tidak ditemukan');
    }
    if (
      !this.areaParkirService.isVehicleAllowedInArea(area, dto.jenis_kendaraan)
    ) {
      const allowedLabel = this.areaParkirService.formatAllowedTypesLabel(area);
      throw new BadRequestException(
        `Area "${area.nama_area}" hanya menerima kendaraan: ${allowedLabel}`,
      );
    }
    if (area.terisi >= area.kapasitas) {
      throw new BadRequestException('Kapasitas area parkir sudah penuh');
    }

    // 2. Cari atau daftarkan kendaraan
    let kendaraan = await this.prisma.tb_kendaraan.findFirst({
      where: { plat_nomor: dto.plat_nomor },
    });

    if (!kendaraan) {
      kendaraan = await this.prisma.tb_kendaraan.create({
        data: {
          plat_nomor: dto.plat_nomor,
          jenis_kendaraan: dto.jenis_kendaraan,
          warna: dto.warna,
          pemilik: dto.pemilik,
          id_user: idPetugas,
        },
      });
    } else if (
      !this.areaParkirService.isVehicleAllowedInArea(
        area,
        kendaraan.jenis_kendaraan,
      )
    ) {
      const allowedLabel = this.areaParkirService.formatAllowedTypesLabel(area);
      throw new BadRequestException(
        `Kendaraan ${kendaraan.plat_nomor} (${kendaraan.jenis_kendaraan}) tidak diizinkan masuk ke "${area.nama_area}" (khusus: ${allowedLabel})`,
      );
    }

    // 3. Validasi: pastikan kendaraan tidak sedang berstatus 'masuk'
    const activeTx = await this.prisma.tb_transaksi.findFirst({
      where: {
        id_kendaraan: kendaraan.id_kendaraan,
        status: 'masuk',
      },
    });
    if (activeTx) {
      throw new BadRequestException(
        `Kendaraan ${dto.plat_nomor} saat ini sedang aktif di dalam area parkir (Tiket #${activeTx.id_parkir})`,
      );
    }

    // 4. Tambah kuota terisi (+1) & terbitkan transaksi
    const [, transaksi] = await this.prisma.$transaction([
      this.prisma.tb_area_parkir.update({
        where: { id_area: area.id_area },
        data: { terisi: { increment: 1 } },
      }),
      this.prisma.tb_transaksi.create({
        data: {
          id_kendaraan: kendaraan.id_kendaraan,
          id_area: area.id_area,
          id_user: idPetugas,
          waktu_masuk: new Date(),
          status: 'masuk',
        },
        include: {
          kendaraan: true,
          area_parkir: true,
          petugas: {
            select: {
              id_user: true,
              nama_lengkap: true,
              username: true,
            },
          },
        },
      }),
    ]);

    // 5. Invalidate cache area, cek okupansi & catat ke tb_log_aktivitas
    await this.areaParkirService.invalidateAvailabilityCache();
    await Promise.all([
      this.prisma.tb_log_aktivitas.create({
        data: {
          id_user: idPetugas,
          aktivitas: `Check-in Go-Show: ${kendaraan.plat_nomor} di area ${area.nama_area}`,
        },
      }),
      this.notifikasiService.notifyIfAreaAlmostFull({
        nama_area: area.nama_area,
        terisi: area.terisi + 1,
        kapasitas: area.kapasitas,
      }),
    ]);

    this.logger.log(
      `[Check-In Go-Show] Tiket #${transaksi.id_parkir} terbit untuk ${kendaraan.plat_nomor}`,
    );

    return {
      message: 'Check-in Go-Show berhasil. Struk masuk siap dicetak.',
      data: transaksi,
    };
  }

  /**
   * Skenario Check-Out & Kalkulasi Biaya Parkir Real-Time
   * (Jika sudah lunas via QRIS HP Customer, langsung selesaikan keluar tanpa double charge)
   */
  async checkOut(idPetugas: string, dto: CheckOutDto) {
    // 1. Cari data transaksi + cek apakah sudah dibayar via QRIS
    const transaksi = await this.prisma.tb_transaksi.findUnique({
      where: { id_parkir: dto.id_parkir },
      include: {
        kendaraan: true,
        area_parkir: true,
        pembayaran: { where: { status: 'paid' }, take: 1 },
      },
    });

    if (!transaksi) {
      throw new NotFoundException('Data tiket parkir tidak ditemukan');
    }
    if (transaksi.status === 'keluar') {
      throw new BadRequestException(
        'Kendaraan ini sudah selesai check-out sebelumnya',
      );
    }

    // 2. Kalkulasi Durasi (Pembulatan ke atas / ceil jam, minimal 1 jam)
    const waktuMasuk = new Date(transaksi.waktu_masuk).getTime();
    const waktuKeluar = Date.now();
    const diffMs = Math.max(0, waktuKeluar - waktuMasuk);
    const durasiJam = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

    // 3. Ambil tarif berdasarkan jenis kendaraan (dari Cache TarifService)
    const tarif = await this.tarifService.findByJenis(
      transaksi.kendaraan.jenis_kendaraan,
    );

    const tarifPerJam = Number(tarif.tarif_per_jam);
    const existingPaid = transaksi.pembayaran[0];
    const biayaTotal = existingPaid
      ? existingPaid.nominal
      : durasiJam * tarifPerJam;

    // 4. Update transaksi (status: keluar), catat pembayaran cash jika belum lunas, dan kurangi kuota (-1)
    const updatedTransaksi = await this.prisma.$transaction(async (tx) => {
      if (!existingPaid) {
        await tx.tb_pembayaran.create({
          data: {
            id_parkir: transaksi.id_parkir,
            order_id: `CASH-${transaksi.id_parkir.slice(0, 8).toUpperCase()}-${waktuKeluar}`,
            metode: 'cash',
            nominal: biayaTotal,
            status: 'paid',
            dibayar_di_gerbang: true,
            waktu_bayar: new Date(waktuKeluar),
          },
        });
      }

      const updated = await tx.tb_transaksi.update({
        where: { id_parkir: transaksi.id_parkir },
        data: {
          waktu_keluar: new Date(waktuKeluar),
          durasi_jam: durasiJam,
          id_tarif: tarif.id_tarif,
          biaya_total: biayaTotal,
          status: 'keluar',
        },
        include: {
          kendaraan: true,
          tarif: true,
          area_parkir: true,
          pembayaran: true,
          petugas: {
            select: {
              id_user: true,
              nama_lengkap: true,
              username: true,
            },
          },
        },
      });

      await tx.tb_area_parkir.updateMany({
        where: { id_area: transaksi.id_area, terisi: { gt: 0 } },
        data: { terisi: { decrement: 1 } },
      });

      return updated;
    });

    // 5. Invalidate cache area, catat log & kirim notifikasi
    await this.areaParkirService.invalidateAvailabilityCache();
    await Promise.all([
      this.prisma.tb_log_aktivitas.create({
        data: {
          id_user: idPetugas,
          aktivitas: existingPaid
            ? `Check-out (Sudah Lunas QRIS): ${transaksi.kendaraan.plat_nomor}`
            : `Check-out Cash: ${transaksi.kendaraan.plat_nomor} (Durasi: ${durasiJam} Jam, Biaya: Rp ${biayaTotal.toLocaleString('id-ID')})`,
        },
      }),
      ...(transaksi.kendaraan.id_user !== idPetugas
        ? [
            this.notifikasiService.notifyUser(transaksi.kendaraan.id_user, {
              judul: `Parkir Selesai — ${transaksi.kendaraan.plat_nomor}`,
              pesan: `Kendaraan telah keluar dari ${transaksi.area_parkir.nama_area} (${durasiJam} Jam • Rp ${biayaTotal.toLocaleString('id-ID')}).`,
              tipe: TipeNotifikasi.payment,
              link: '/customer',
            }),
          ]
        : []),
      ...(!existingPaid
        ? [
            this.notifikasiService.notifyRoles([RoleUser.owner], {
              judul: `Pembayaran Tunai — ${transaksi.kendaraan.plat_nomor}`,
              pesan: `Check-out di ${transaksi.area_parkir.nama_area} selesai sebesar Rp ${biayaTotal.toLocaleString('id-ID')}.`,
              tipe: TipeNotifikasi.payment,
              link: '/owner',
            }),
          ]
        : []),
    ]);

    this.logger.log(
      `[Check-Out Selesai] Tiket #${transaksi.id_parkir} - ${transaksi.kendaraan.plat_nomor}: Rp ${biayaTotal}`,
    );

    return {
      message: existingPaid
        ? 'Tiket sudah lunas sebelumnya. Check-out berhasil.'
        : 'Check-out berhasil. Pembayaran terkonfirmasi.',
      data: updatedTransaksi,
    };
  }

  /**
   * Daftar parkir aktif milik customer tertentu (untuk Self-Checkout di HP)
   */
  async getMyActiveParking(idUser: string) {
    return this.prisma.tb_transaksi.findMany({
      where: {
        status: 'masuk',
        kendaraan: { id_user: idUser },
      },
      include: {
        kendaraan: true,
        area_parkir: true,
        pembayaran: {
          orderBy: { created_at: 'desc' },
        },
      },
      orderBy: { waktu_masuk: 'desc' },
    });
  }

  /**
   * Mengambil daftar kendaraan yang sedang parkir (status 'masuk') dengan pagination & search
   */
  async getActiveParking(query: QueryActiveTransaksiDto) {
    const { page, limit, skip } = resolvePagination(query.page, query.limit);

    const where: Prisma.tb_transaksiWhereInput = { status: 'masuk' };
    if (query.id_area) {
      where.id_area = query.id_area;
    }
    if (query.search?.trim()) {
      where.kendaraan = {
        plat_nomor: { contains: query.search.trim().toUpperCase() },
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.tb_transaksi.findMany({
        where,
        skip,
        take: limit,
        include: {
          kendaraan: true,
          area_parkir: true,
        },
        orderBy: { waktu_masuk: 'desc' },
      }),
      this.prisma.tb_transaksi.count({ where }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  /**
   * Detail transaksi berdasarkan ID Tiket
   */
  async getTransactionById(idParkir: string) {
    const tx = await this.prisma.tb_transaksi.findUnique({
      where: { id_parkir: idParkir },
      include: {
        kendaraan: true,
        tarif: true,
        area_parkir: true,
        petugas: {
          select: {
            id_user: true,
            nama_lengkap: true,
            username: true,
          },
        },
      },
    });
    if (!tx) throw new NotFoundException('Tiket parkir tidak ditemukan');
    return tx;
  }
}
