import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { JenisKendaraan, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAreaParkirDto } from './dto/create-area-parkir.dto';
import { UpdateAreaParkirDto } from './dto/update-area-parkir.dto';

export const AREA_CACHE_KEY = 'AREA_AVAILABILITY';
const AREA_CACHE_TTL_MS = 5000; // 5 Detik untuk proteksi query saat traffic tinggi
const ALL_VEHICLE_TYPES: JenisKendaraan[] = [
  JenisKendaraan.motor,
  JenisKendaraan.mobil,
  JenisKendaraan.lainnya,
];

const VEHICLE_LABEL_ID: Record<JenisKendaraan, string> = {
  motor: 'Motor',
  mobil: 'Mobil',
  lainnya: 'Lainnya (Bus/Truk)',
};

@Injectable()
export class AreaParkirService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  normalizeAllowedTypes(raw: unknown): JenisKendaraan[] {
    if (!Array.isArray(raw)) {
      return [...ALL_VEHICLE_TYPES];
    }
    const valid = Array.from(
      new Set(
        raw.filter((v): v is JenisKendaraan =>
          ALL_VEHICLE_TYPES.includes(v as JenisKendaraan),
        ),
      ),
    );
    return valid.length > 0 ? valid : [...ALL_VEHICLE_TYPES];
  }

  isVehicleAllowedInArea(
    area: { jenis_diizinkan?: unknown },
    jenis: JenisKendaraan,
  ): boolean {
    const allowed = this.normalizeAllowedTypes(area.jenis_diizinkan);
    return allowed.includes(jenis);
  }

  formatAllowedTypesLabel(area: { jenis_diizinkan?: unknown }): string {
    return this.normalizeAllowedTypes(area.jenis_diizinkan)
      .map((t) => VEHICLE_LABEL_ID[t])
      .join(', ');
  }

  private formatArea<
    T extends { kapasitas: number; terisi: number; jenis_diizinkan?: unknown },
  >(area: T) {
    return {
      ...area,
      jenis_diizinkan: this.normalizeAllowedTypes(area.jenis_diizinkan),
      tersedia: Math.max(0, area.kapasitas - area.terisi),
    };
  }

  /**
   * Membuat area/blok parkir baru (Admin)
   */
  async create(dto: CreateAreaParkirDto, idAdmin: string) {
    const namaArea = dto.nama_area.trim();
    const existing = await this.prisma.tb_area_parkir.findFirst({
      where: { nama_area: namaArea },
    });
    if (existing) {
      throw new BadRequestException(
        `Area parkir "${namaArea}" sudah terdaftar`,
      );
    }

    const allowedTypes = this.normalizeAllowedTypes(dto.jenis_diizinkan);

    const area = await this.prisma.tb_area_parkir.create({
      data: {
        nama_area: namaArea,
        kapasitas: dto.kapasitas,
        terisi: 0,
        jenis_diizinkan: allowedTypes,
      },
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Menambahkan area parkir "${area.nama_area}" (Kapasitas: ${area.kapasitas}, Khusus: ${this.formatAllowedTypesLabel(area)})`,
      },
    });

    await this.invalidateAvailabilityCache();
    return this.formatArea(area);
  }

  /**
   * Mengambil seluruh area parkir beserta sisa slot tersedia (memakai cache 5 detik)
   */
  async findAll() {
    const cached =
      await this.cacheManager.get<
        ReturnType<AreaParkirService['formatArea']>[]
      >(AREA_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const areas = await this.prisma.tb_area_parkir.findMany({
      orderBy: { nama_area: 'asc' },
    });

    const formatted = areas.map((area) => this.formatArea(area));

    await this.cacheManager.set(AREA_CACHE_KEY, formatted, AREA_CACHE_TTL_MS);
    return formatted;
  }

  /**
   * Detail area parkir berdasarkan ID
   */
  async findOne(id: string) {
    const area = await this.prisma.tb_area_parkir.findUnique({
      where: { id_area: id },
    });
    if (!area) {
      throw new NotFoundException(
        `Area parkir dengan ID "${id}" tidak ditemukan`,
      );
    }
    return this.formatArea(area);
  }

  /**
   * Update area parkir dengan validasi agar kapasitas >= slot yang terisi
   */
  async update(id: string, dto: UpdateAreaParkirDto, idAdmin: string) {
    const existing = await this.findOne(id);

    if (dto.kapasitas !== undefined && dto.kapasitas < existing.terisi) {
      throw new BadRequestException(
        `Kapasitas baru (${dto.kapasitas}) tidak boleh lebih kecil dari jumlah slot yang sedang terisi (${existing.terisi})`,
      );
    }

    if (dto.nama_area && dto.nama_area.trim() !== existing.nama_area) {
      const duplicate = await this.prisma.tb_area_parkir.findFirst({
        where: { nama_area: dto.nama_area.trim() },
      });
      if (duplicate) {
        throw new BadRequestException(
          `Nama area "${dto.nama_area.trim()}" sudah digunakan`,
        );
      }
    }

    const updated = await this.prisma.tb_area_parkir.update({
      where: { id_area: id },
      data: {
        nama_area: dto.nama_area ? dto.nama_area.trim() : undefined,
        kapasitas: dto.kapasitas,
        jenis_diizinkan:
          dto.jenis_diizinkan !== undefined
            ? (this.normalizeAllowedTypes(
                dto.jenis_diizinkan,
              ) as unknown as Prisma.InputJsonValue)
            : undefined,
      },
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Mengubah area parkir "${updated.nama_area}" (Kapasitas: ${updated.kapasitas}, Khusus: ${this.formatAllowedTypesLabel(updated)})`,
      },
    });

    await this.invalidateAvailabilityCache();
    return this.formatArea(updated);
  }

  /**
   * Hapus area parkir (hanya jika kosong & tidak punya riwayat transaksi)
   */
  async remove(id: string, idAdmin: string) {
    const existing = await this.findOne(id);

    if (existing.terisi > 0) {
      throw new BadRequestException(
        'Area tidak dapat dihapus karena masih ada kendaraan/booking aktif',
      );
    }

    const usedInTx = await this.prisma.tb_transaksi.findFirst({
      where: { id_area: id },
    });
    if (usedInTx) {
      throw new BadRequestException(
        'Area tidak dapat dihapus karena sudah tercatat pada riwayat transaksi',
      );
    }

    const deleted = await this.prisma.tb_area_parkir.delete({
      where: { id_area: id },
    });

    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idAdmin,
        aktivitas: `Menghapus area parkir "${existing.nama_area}"`,
      },
    });

    await this.invalidateAvailabilityCache();
    return deleted;
  }

  /**
   * Menghapus cache ketersediaan slot agar langsung sinkron
   */
  async invalidateAvailabilityCache() {
    await this.cacheManager.del(AREA_CACHE_KEY);
  }
}
