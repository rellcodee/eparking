import { RoleUser } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  username: string;
  role: RoleUser;
  nama_lengkap: string;
}

export interface AuthUser {
  id_user: string;
  username: string;
  role: RoleUser;
  nama_lengkap: string;
}

