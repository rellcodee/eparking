import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class CheckInGoShowDto {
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
  @IsNotEmpty()
  pemilik: string;

  @IsString()
  @IsNotEmpty()
  id_area: string;
}

