import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class UpdateTarifDto {
  @IsEnum(JenisKendaraan)
  @IsOptional()
  jenis_kendaraan?: JenisKendaraan;

  @IsInt()
  @Min(0, { message: 'Tarif per jam tidak boleh negatif' })
  @IsOptional()
  tarif_per_jam?: number;
}

