import { IsEnum, IsOptional, IsString } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class UpdateKendaraanDto {
  @IsString()
  @IsOptional()
  plat_nomor?: string;

  @IsEnum(JenisKendaraan)
  @IsOptional()
  jenis_kendaraan?: JenisKendaraan;

  @IsString()
  @IsOptional()
  warna?: string;
}
