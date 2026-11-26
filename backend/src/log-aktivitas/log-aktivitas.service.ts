import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueryLogDto } from './dto/query-log.dto';

@Injectable()
export class LogAktivitasService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Mengambil catatan log aktivitas dengan filter & pagination (limit data besar)
   */
  async findAll(query: QueryLogDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.tb_log_aktivitasWhereInput = {};

    if (query.id_user) {
      where.id_user = query.id_user;
    }

    if (query.search?.trim()) {
      where.aktivitas = {
        contains: query.search.trim(),
      };
    }

    if (query.startDate || query.endDate) {
      where.waktu_aktivitas = {};
      if (query.startDate) {
        where.waktu_aktivitas.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        if (query.endDate.length <= 10) {
          end.setHours(23, 59, 59, 999);
        }
        where.waktu_aktivitas.lte = end;
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.tb_log_aktivitas.findMany({
        where,
        skip,
        take: limit,
        orderBy: { waktu_aktivitas: 'desc' },
        include: {
          user: {
            select: {
              id_user: true,
              nama_lengkap: true,
              username: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.tb_log_aktivitas.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    };
  }
}

