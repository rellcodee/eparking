import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { JenisKendaraan, tb_tarif } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTarifDto } from './dto/create-tarif.dto';
import { UpdateTarifDto } from './dto/update-tarif.dto';

export const TARIF_CACHE_KEY = 'TARIF_ALL';
const TARIF_CACHE_TTL_MS = 60 * 60 * 1000; // 1 Jam

@Injectable()
export class TarifService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Membuat tarif baru untuk jenis kendaraan tertentu (Admin)
   */
  async create(dto: CreateTarifDto, idAdmin: string) {
    const existing = await this.prisma.tb_tarif.findFirst({
      where: { jenis_kendaraan: dto.jenis_kendaraan },
    });
    if (existing) {
      throw new BadRequestException(
        `Tarif untuk jenis kendaraan "${dto.jenis_kendaraan}" sudah ada. Silakan gunakan fitur edit.`,
      );
    }

    const tarif = await this.prisma.tb_tarif.create({
      data: {
        jenis_kendaraan: dto.jenis_kendaraan,
        tarif_per_jam: dto.tarif_per_jam,
      },
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Menambahkan tarif ${tarif.jenis_kendaraan}: Rp ${tarif.tarif_per_jam.toLocaleString('id-ID')}/jam`,
      },
    });

    await this.cacheManager.del(TARIF_CACHE_KEY);
    return tarif;
  }

  /**
   * Mengambil semua tarif (menggunakan Cache TARIF_ALL)
   */
  async findAll(): Promise<tb_tarif[]> {
    const cached = await this.cacheManager.get<tb_tarif[]>(TARIF_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const tarifs = await this.prisma.tb_tarif.findMany({
      orderBy: { tarif_per_jam: 'asc' },
    });

    await this.cacheManager.set(TARIF_CACHE_KEY, tarifs, TARIF_CACHE_TTL_MS);
    return tarifs;
  }

  /**
   * Lookup tarif cepat berdasarkan jenis kendaraan (memanfaatkan cache)
   */
  async findByJenis(jenis: JenisKendaraan): Promise<tb_tarif> {
    const tarifs = await this.findAll();
    const found = tarifs.find((t) => t.jenis_kendaraan === jenis);
    if (!found) {
      throw new NotFoundException(
        `Tarif untuk jenis kendaraan "${jenis}" belum ditentukan`,
      );
    }
    return found;
  }

  /**
   * Detail tarif berdasarkan ID
   */
  async findOne(id: string) {
    const tarif = await this.prisma.tb_tarif.findUnique({
      where: { id_tarif: id },
    });
    if (!tarif) {
      throw new NotFoundException(`Tarif dengan ID "${id}" tidak ditemukan`);
    }
    return tarif;
  }

  /**
   * Update tarif dan invalidate cache (Admin)
   */
  async update(id: string, dto: UpdateTarifDto, idAdmin: string) {
    const existing = await this.findOne(id);

    if (
      dto.jenis_kendaraan &&
      dto.jenis_kendaraan !== existing.jenis_kendaraan
    ) {
      const duplicate = await this.prisma.tb_tarif.findFirst({
        where: { jenis_kendaraan: dto.jenis_kendaraan },
      });
      if (duplicate) {
        throw new BadRequestException(
          `Tarif untuk jenis kendaraan "${dto.jenis_kendaraan}" sudah terdaftar`,
        );
      }
    }

    const updated = await this.prisma.tb_tarif.update({
      where: { id_tarif: id },
      data: dto,
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Mengubah tarif ${updated.jenis_kendaraan} menjadi Rp ${updated.tarif_per_jam.toLocaleString('id-ID')}/jam`,
      },
    });

    await this.cacheManager.del(TARIF_CACHE_KEY);
    return updated;
  }

  /**
   * Hapus tarif (hanya jika belum pernah dipakai transaksi)
   */
  async remove(id: string, idAdmin: string) {
    const existing = await this.findOne(id);

    const usedInTx = await this.prisma.tb_transaksi.findFirst({
      where: { id_tarif: id },
    });
    if (usedInTx) {
      throw new BadRequestException(
        'Tarif tidak dapat dihapus karena sudah tercatat pada riwayat transaksi',
      );
    }

    const deleted = await this.prisma.tb_tarif.delete({
      where: { id_tarif: id },
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Menghapus tarif ${existing.jenis_kendaraan}`,
      },
    });

    await this.cacheManager.del(TARIF_CACHE_KEY);
    return deleted;
  }
}
