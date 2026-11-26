import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class CreateKendaraanDto {
  @IsString()
  @IsNotEmpty()
  plat_nomor: string;

  @IsEnum(JenisKendaraan)
  @IsNotEmpty()
  jenis_kendaraan: JenisKendaraan;

  @IsString()
  @IsNotEmpty()
  warna: string;

  @IsString()
  @IsOptional()
  id_user?: string; // Khusus admin jika ingin mendaftarkan mobil untuk user lain
}
