import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateKendaraanDto } from './dto/create-kendaraan.dto';
import { UpdateKendaraanDto } from './dto/update-kendaraan.dto';
import { QueryKendaraanDto } from './dto/query-kendaraan.dto';
import {
  buildPaginationMeta,
  resolvePagination,
} from '../common/utils/pagination.util';

@Injectable()
export class KendaraanService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Menambahkan kendaraan baru ke Garasi
   * - Format plat otomatis (trim & UPPERCASE)
   * - Kolom pemilik 100% MUTLAK diisi dari user.nama_lengkap
   * - Validasi anti-duplikasi plat di garasi user yang sama
   */
  async create(idUser: string, dto: CreateKendaraanDto) {
    const targetUserId = dto.id_user ?? idUser;

    const user = await this.prisma.tb_user.findUnique({
      where: { id_user: targetUserId },
    });
    if (!user) {
      throw new NotFoundException(
        `User dengan ID "${targetUserId}" tidak ditemukan`,
      );
    }

    // 1. Format Plat Nomor (hapus spasi berlebih & UPPERCASE)
    const formattedPlat = dto.plat_nomor
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();

    // 2. Validasi Anti-Duplikasi di Garasi Sendiri
    const duplicate = await this.prisma.tb_kendaraan.findFirst({
      where: {
        plat_nomor: formattedPlat,
        id_user: targetUserId,
      },
    });
    if (duplicate) {
      throw new BadRequestException(
        `Kendaraan dengan plat "${formattedPlat}" sudah terdaftar di Garasi Anda!`,
      );
    }

    // 3. Simpan ke database (pemilik MUTLAK = user.nama_lengkap)
    return this.prisma.tb_kendaraan.create({
      data: {
        plat_nomor: formattedPlat,
        jenis_kendaraan: dto.jenis_kendaraan,
        warna: dto.warna.trim(),
        pemilik: user.nama_lengkap, // <--- TEGAS & MUTLAK
        id_user: targetUserId,
      },
      include: {
        user: {
          select: {
            id_user: true,
            nama_lengkap: true,
            username: true,
          },
        },
      },
    });
  }

  /**
   * Mengambil kendaraan milik customer yang sedang login ("Garasi Saya")
   */
  async findMyGarage(idUser: string) {
    return this.prisma.tb_kendaraan.findMany({
      where: { id_user: idUser },
      orderBy: { plat_nomor: 'asc' },
    });
  }

  /**
   * Mengambil semua kendaraan (Admin back-office) dengan filter, search, & pagination
   */
  async findAll(query: QueryKendaraanDto) {
    const { page, limit, skip } = resolvePagination(query.page, query.limit);

    const where: Prisma.tb_kendaraanWhereInput = {};
    if (query.id_user) {
      where.id_user = query.id_user;
    }
    if (query.jenis_kendaraan) {
      where.jenis_kendaraan = query.jenis_kendaraan;
    }
    if (query.search?.trim()) {
      const keyword = query.search.trim();
      where.OR = [
        { plat_nomor: { contains: keyword } },
        { pemilik: { contains: keyword } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.tb_kendaraan.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id_user: true,
              nama_lengkap: true,
              username: true,
            },
          },
        },
        orderBy: { plat_nomor: 'asc' },
      }),
      this.prisma.tb_kendaraan.count({ where }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  /**
   * Detail kendaraan
   */
  async findOne(id: string) {
    const kendaraan = await this.prisma.tb_kendaraan.findUnique({
      where: { id_kendaraan: id },
      include: {
        user: {
          select: {
            id_user: true,
            nama_lengkap: true,
            username: true,
          },
        },
        transaksi: {
          take: 5,
          orderBy: { waktu_masuk: 'desc' },
        },
      },
    });
    if (!kendaraan) {
      throw new NotFoundException(
        `Kendaraan dengan ID "${id}" tidak ditemukan`,
      );
    }
    return kendaraan;
  }

  /**
   * Update data kendaraan dengan Ownership Verification
   */
  async update(
    id: string,
    dto: UpdateKendaraanDto,
    requesterUserId?: string,
    isAdmin = false,
  ) {
    const kendaraan = await this.findOne(id);

    // Verifikasi kepemilikan jika bukan admin
    if (!isAdmin && requesterUserId && kendaraan.id_user !== requesterUserId) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk mengubah data kendaraan ini',
      );
    }

    return this.prisma.tb_kendaraan.update({
      where: { id_kendaraan: id },
      data: {
        ...dto,
        plat_nomor: dto.plat_nomor
          ? dto.plat_nomor.trim().replace(/\s+/g, ' ').toUpperCase()
          : undefined,
      },
    });
  }

  /**
   * Hapus kendaraan dengan proteksi:
   * 1. Ownership check (hanya pemilik atau admin)
   * 2. Anti-Delete jika kendaraan sedang aktif parkir
   */
  async remove(id: string, requesterUserId?: string, isAdmin = false) {
    const kendaraan = await this.findOne(id);

    // Verifikasi kepemilikan jika bukan admin
    if (!isAdmin && requesterUserId && kendaraan.id_user !== requesterUserId) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk menghapus kendaraan ini',
      );
    }

    // Proteksi: jangan hapus jika sedang aktif parkir
    const activeTx = await this.prisma.tb_transaksi.findFirst({
      where: { id_kendaraan: id, status: 'masuk' },
    });
    if (activeTx) {
      throw new BadRequestException(
        'Kendaraan sedang aktif berada di dalam area parkir, tidak dapat dihapus!',
      );
    }

    return this.prisma.tb_kendaraan.delete({
      where: { id_kendaraan: id },
    });
  }
}
