import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, StatusPembayaran } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PeriodeLaporan, QueryLaporanDto } from './dto/query-laporan.dto';

@Injectable()
export class LaporanService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhereClauses(query: QueryLaporanDto) {
    const { gte, lte } = this.resolveDateRange(query);

    const baseWhere: Prisma.tb_transaksiWhereInput = {};
    if (query.id_area) {
      baseWhere.id_area = query.id_area;
    }
    if (gte || lte) {
      baseWhere.waktu_masuk = {};
      if (gte) baseWhere.waktu_masuk.gte = gte;
      if (lte) baseWhere.waktu_masuk.lte = lte;
    }

    const listWhere: Prisma.tb_transaksiWhereInput = {
      ...baseWhere,
      ...(query.status ? { status: query.status } : {}),
    };

    return { gte, lte, baseWhere, listWhere };
  }

  private formatAreasOccupancy(
    areas: Array<{
      id_area: string;
      nama_area: string;
      kapasitas: number;
      terisi: number;
      jenis_diizinkan: Prisma.JsonValue;
    }>,
  ) {
    return areas.map((area) => {
      const tersedia = Math.max(0, area.kapasitas - area.terisi);
      const occupancyRate =
        area.kapasitas > 0
          ? Math.round((area.terisi / area.kapasitas) * 100)
          : 0;
      return {
        id_area: area.id_area,
        nama_area: area.nama_area,
        kapasitas: area.kapasitas,
        terisi: area.terisi,
        tersedia,
        jenis_diizinkan: area.jenis_diizinkan,
        occupancy_rate_persen: occupancyRate,
      };
    });
  }

  private readonly transactionInclude: Prisma.tb_transaksiInclude = {
    kendaraan: true,
    area_parkir: true,
    tarif: true,
    petugas: {
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
      },
    },
    pembayaran: {
      where: { status: StatusPembayaran.paid },
      orderBy: { created_at: 'desc' },
      take: 1,
    },
  };

  private async fetchSummaryAndAreas(baseWhere: Prisma.tb_transaksiWhereInput) {
    const [revenueAgg, activeCount, areas] = await Promise.all([
      this.prisma.tb_transaksi.aggregate({
        where: { ...baseWhere, status: 'keluar' },
        _sum: {
          biaya_total: true,
          durasi_jam: true,
        },
        _count: {
          id_parkir: true,
        },
      }),
      this.prisma.tb_transaksi.count({
        where: { ...baseWhere, status: 'masuk' },
      }),
      this.prisma.tb_area_parkir.findMany({
        orderBy: { nama_area: 'asc' },
      }),
    ]);

    return {
      ringkasan: {
        total_pendapatan: revenueAgg._sum.biaya_total ?? 0,
        total_transaksi_selesai: revenueAgg._count.id_parkir,
        kendaraan_sedang_parkir: activeCount,
        total_durasi_jam: revenueAgg._sum.durasi_jam ?? 0,
      },
      okupansiArea: this.formatAreasOccupancy(areas),
    };
  }

  /**
   * Rekapitulasi transaksi & pendapatan untuk Owner berdasarkan rentang waktu
   */
  async getRekap(query: QueryLaporanDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const { gte, lte, baseWhere, listWhere } = this.buildWhereClauses(query);

    const [{ ringkasan, okupansiArea }, transactions, totalTransactions] =
      await Promise.all([
        this.fetchSummaryAndAreas(baseWhere),
        this.prisma.tb_transaksi.findMany({
          where: listWhere,
          skip,
          take: limit,
          orderBy: { waktu_masuk: 'desc' },
          include: this.transactionInclude,
        }),
        this.prisma.tb_transaksi.count({ where: listWhere }),
      ]);

    return {
      filter: {
        periode: query.periode ?? (gte || lte ? 'custom' : 'semua'),
        start_date: gte?.toISOString() ?? null,
        end_date: lte?.toISOString() ?? null,
      },
      ringkasan,
      okupansi_area: okupansiArea,
      transaksi: {
        data: transactions,
        meta: {
          total: totalTransactions,
          page,
          limit,
          total_pages: Math.ceil(totalTransactions / limit),
        },
      },
    };
  }

  /**
   * Mengambil seluruh transaksi sesuai filter (tanpa limit paginasi) untuk keperluan cetak .xlsx / .pdf
   */
  async getExportData(query: QueryLaporanDto) {
    const { gte, lte, baseWhere, listWhere } = this.buildWhereClauses(query);

    const [{ ringkasan, okupansiArea }, transactions] = await Promise.all([
      this.fetchSummaryAndAreas(baseWhere),
      this.prisma.tb_transaksi.findMany({
        where: listWhere,
        orderBy: { waktu_masuk: 'desc' },
        include: this.transactionInclude,
      }),
    ]);

    return {
      filter: {
        periode: query.periode ?? (gte || lte ? 'custom' : 'semua'),
        start_date: gte?.toISOString() ?? null,
        end_date: lte?.toISOString() ?? null,
      },
      ringkasan,
      okupansi_area: okupansiArea,
      transaksi: transactions,
    };
  }

  private parseLocalDate(raw: string, isEndOfDay: boolean): Date {
    // Format YYYY-MM-DD diparsing ke waktu lokal server agar tidak bergeser oleh UTC offset
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [yearStr, monthStr, dayStr] = raw.split('-');
      const year = Number(yearStr);
      const month = Number(monthStr) - 1;
      const day = Number(dayStr);
      return isEndOfDay
        ? new Date(year, month, day, 23, 59, 59, 999)
        : new Date(year, month, day, 0, 0, 0, 0);
    }
    const parsed = new Date(raw);
    if (isNaN(parsed.getTime())) {
      throw new BadRequestException('Format tanggal tidak valid.');
    }
    return parsed;
  }

  private resolveDateRange(query: QueryLaporanDto): {
    gte?: Date;
    lte?: Date;
  } {
    if (query.startDate || query.endDate) {
      const gte = query.startDate
        ? this.parseLocalDate(query.startDate, false)
        : undefined;
      const lte = query.endDate
        ? this.parseLocalDate(query.endDate, true)
        : undefined;

      if (gte && lte && gte.getTime() > lte.getTime()) {
        throw new BadRequestException(
          'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.',
        );
      }
      return { gte, lte };
    }

    if (!query.periode) {
      return {};
    }

    const now = new Date();
    const lte = new Date(now);
    lte.setHours(23, 59, 59, 999);

    const gte = new Date(now);
    gte.setHours(0, 0, 0, 0);

    if (query.periode === PeriodeLaporan.mingguan) {
      gte.setDate(gte.getDate() - 6);
    } else if (query.periode === PeriodeLaporan.bulanan) {
      gte.setDate(1);
    }

    return { gte, lte };
  }
}
