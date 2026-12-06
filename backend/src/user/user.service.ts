import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { Prisma } from '@prisma/client';
import {
  buildPaginationMeta,
  resolvePagination,
} from '../common/utils/pagination.util';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Membuat user baru (Admin, Petugas, Owner, atau Customer) dengan password ter-hash
   */
  async create(dto: CreateUserDto) {
    const username = dto.username.trim();
    const existing = await this.prisma.tb_user.findUnique({
      where: { username },
    });
    if (existing) {
      throw new BadRequestException(`Username "${username}" sudah digunakan`);
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    return this.prisma.tb_user.create({
      data: {
        nama_lengkap: dto.nama_lengkap.trim(),
        username,
        password: hashedPassword,
        role: dto.role,
        status_aktif: dto.status_aktif ?? true,
      },
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
        role: true,
        status_aktif: true,
      },
    });
  }

  /**
   * Mengambil semua user dengan filter role, search, dan pagination
   */
  async findAll(query: QueryUserDto) {
    const { page, limit, skip } = resolvePagination(query.page, query.limit);

    const where: Prisma.tb_userWhereInput = {};
    if (query.role) {
      where.role = query.role;
    }
    if (query.search?.trim()) {
      const keyword = query.search.trim();
      where.OR = [
        { nama_lengkap: { contains: keyword } },
        { username: { contains: keyword } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.tb_user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id_user: true,
          nama_lengkap: true,
          username: true,
          role: true,
          status_aktif: true,
          _count: {
            select: {
              kendaraan: true,
              transaksi: true,
            },
          },
        },
        orderBy: { nama_lengkap: 'asc' },
      }),
      this.prisma.tb_user.count({ where }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  /**
   * Detail user berdasarkan ID
   */
  async findOne(id: string) {
    const user = await this.prisma.tb_user.findUnique({
      where: { id_user: id },
      include: {
        kendaraan: true,
      },
    });
    if (!user) {
      throw new NotFoundException(`User dengan ID ${id} tidak ditemukan`);
    }
    const safeUser: Omit<typeof user, 'password'> & { password?: string } = {
      ...user,
    };
    delete safeUser.password;
    return safeUser;
  }

  /**
   * Update data user (otomatis re-hash jika password diubah)
   */
  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);

    const dataToUpdate: UpdateUserDto = { ...dto };
    if (dto.password) {
      dataToUpdate.password = await bcrypt.hash(dto.password, 10);
    }

    return this.prisma.tb_user.update({
      where: { id_user: id },
      data: dataToUpdate,
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
        role: true,
        status_aktif: true,
      },
    });
  }

  /**
   * Hapus user
   */
  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.tb_user.delete({
      where: { id_user: id },
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
        role: true,
      },
    });
  }
}
