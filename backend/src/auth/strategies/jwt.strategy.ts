import {
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser, JwtPayload } from '../interfaces/auth-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        process.env.JWT_SECRET || 'eparking_jwt_super_secret_key_2026',
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: JwtPayload): Promise<AuthUser> {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (token) {
      const isBlacklisted = await this.cacheManager.get<boolean>(
        `BLACKLIST:${token}`,
      );
      if (isBlacklisted) {
        throw new UnauthorizedException(
          'Sesi telah berakhir (sudah logout), silakan login kembali',
        );
      }
    }

    const user = await this.prisma.tb_user.findUnique({
      where: { id_user: payload.sub },
      select: {
        id_user: true,
        username: true,
        role: true,
        nama_lengkap: true,
        status_aktif: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Token tidak valid atau user tidak ditemukan',
      );
    }

    if (!user.status_aktif) {
      throw new UnauthorizedException('Akun Anda telah dinonaktifkan');
    }

    return {
      id_user: user.id_user,
      username: user.username,
      role: user.role,
      nama_lengkap: user.nama_lengkap,
    };
  }
}
