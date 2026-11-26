import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PeriodeLaporan, QueryLaporanDto } from './dto/query-laporan.dto';

@Injectable()
export class LaporanService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Rekapitulasi transaksi & pendapatan untuk Owner berdasarkan rentang waktu
   */
  async getRekap(query: QueryLaporanDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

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

    const [revenueAgg, activeCount, areas, transactions, totalTransactions] =
      await Promise.all([
        // 1. Total pendapatan & durasi dari transaksi selesai ('keluar')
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
        // 2. Jumlah kendaraan sedang parkir ('masuk')
        this.prisma.tb_transaksi.count({
          where: { ...baseWhere, status: 'masuk' },
        }),
        // 3. Okupansi seluruh area parkir
        this.prisma.tb_area_parkir.findMany({
          orderBy: { nama_area: 'asc' },
        }),
        // 4. Daftar transaksi terpaginasi
        this.prisma.tb_transaksi.findMany({
          where: listWhere,
          skip,
          take: limit,
          orderBy: { waktu_masuk: 'desc' },
          include: {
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
          },
        }),
        // 5. Total baris transaksi sesuai filter
        this.prisma.tb_transaksi.count({ where: listWhere }),
      ]);

    const okupansiArea = areas.map((area) => {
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
        occupancy_rate_persen: occupancyRate,
      };
    });

    return {
      filter: {
        periode: query.periode ?? (gte || lte ? 'custom' : 'semua'),
        start_date: gte?.toISOString() ?? null,
        end_date: lte?.toISOString() ?? null,
      },
      ringkasan: {
        total_pendapatan: revenueAgg._sum.biaya_total ?? 0,
        total_transaksi_selesai: revenueAgg._count.id_parkir,
        kendaraan_sedang_parkir: activeCount,
        total_durasi_jam: revenueAgg._sum.durasi_jam ?? 0,
      },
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

  private resolveDateRange(query: QueryLaporanDto): {
    gte?: Date;
    lte?: Date;
  } {
    if (query.startDate || query.endDate) {
      const gte = query.startDate ? new Date(query.startDate) : undefined;
      let lte: Date | undefined;
      if (query.endDate) {
        lte = new Date(query.endDate);
        if (query.endDate.length <= 10) {
          lte.setHours(23, 59, 59, 999);
        }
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

