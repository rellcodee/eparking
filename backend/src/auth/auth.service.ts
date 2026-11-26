import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import * as bcrypt from 'bcryptjs';
import { RoleUser } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthUser, JwtPayload } from './interfaces/auth-user.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Registrasi mandiri khusus Customer (Go-Digital)
   */
  async register(dto: RegisterDto) {
    const username = dto.username.trim().toLowerCase();

    const existing = await this.prisma.tb_user.findUnique({
      where: { username },
    });
    if (existing) {
      throw new BadRequestException(`Username "${username}" sudah terdaftar`);
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.tb_user.create({
      data: {
        nama_lengkap: dto.nama_lengkap.trim(),
        username,
        password: hashedPassword,
        role: RoleUser.customer,
        status_aktif: true,
      },
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
        role: true,
        status_aktif: true,
      },
    });

    const access_token = this.signToken({
      sub: user.id_user,
      username: user.username,
      role: user.role,
      nama_lengkap: user.nama_lengkap,
    });

    return {
      message: 'Registrasi customer berhasil',
      access_token,
      user,
    };
  }

  /**
   * Login untuk seluruh role (Admin, Petugas, Owner, Customer)
   */
  async login(dto: LoginDto) {
    const username = dto.username.trim();

    const user = await this.prisma.tb_user.findUnique({
      where: { username },
    });

    if (!user) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username atau password salah');
    }

    if (!user.status_aktif) {
      throw new ForbiddenException(
        'Akun Anda telah diblokir/dinonaktifkan oleh Admin',
      );
    }

    await this.recordStaffActivity(
      user.id_user,
      user.role,
      `Login ke sistem sebagai ${user.role}`,
    );

    const access_token = this.signToken({
      sub: user.id_user,
      username: user.username,
      role: user.role,
      nama_lengkap: user.nama_lengkap,
    });

    return {
      message: 'Login berhasil',
      access_token,
      user: {
        id_user: user.id_user,
        nama_lengkap: user.nama_lengkap,
        username: user.username,
        role: user.role,
      },
    };
  }

  /**
   * Profil user yang sedang login
   */
  async getProfile(idUser: string) {
    const user = await this.prisma.tb_user.findUnique({
      where: { id_user: idUser },
      select: {
        id_user: true,
        nama_lengkap: true,
        username: true,
        role: true,
        status_aktif: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User tidak ditemukan');
    }

    return user;
  }

  /**
   * Logout user: blacklist token di Cache & catat ke tb_log_aktivitas
   */
  async logout(user: AuthUser, token?: string) {
    if (token) {
      const decoded = this.jwtService.decode(token) as { exp?: number } | null;
      const ttlMs = decoded?.exp
        ? Math.max(1000, decoded.exp * 1000 - Date.now())
        : 24 * 60 * 60 * 1000;

      await this.cacheManager.set(`BLACKLIST:${token}`, true, ttlMs);
    }

    await this.recordStaffActivity(
      user.id_user,
      user.role,
      `Logout dari sistem (${user.role})`,
    );

    return {
      message: 'Logout berhasil. Sesi token telah dinonaktifkan.',
    };
  }

  /**
   * Catat aktivitas login/logout hanya untuk staf internal (admin, petugas, owner)
   */
  private async recordStaffActivity(
    idUser: string,
    role: RoleUser,
    aktivitas: string,
  ) {
    if (role === RoleUser.customer) {
      return;
    }
    await this.prisma.tb_log_aktivitas.create({
      data: {
        id_user: idUser,
        aktivitas,
      },
    });
  }

  private signToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload);
  }
}

