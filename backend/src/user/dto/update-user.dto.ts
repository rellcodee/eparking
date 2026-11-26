import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { RoleUser } from '@prisma/client';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  nama_lengkap?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsEnum(RoleUser)
  @IsOptional()
  role?: RoleUser;

  @IsBoolean()
  @IsOptional()
  status_aktif?: boolean;
}

