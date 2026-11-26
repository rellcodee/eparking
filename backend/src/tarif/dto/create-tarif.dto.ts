import { IsEnum, IsInt, IsNotEmpty, Min } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class CreateTarifDto {
  @IsEnum(JenisKendaraan)
  @IsNotEmpty()
  jenis_kendaraan: JenisKendaraan;

  @IsInt()
  @Min(0, { message: 'Tarif per jam tidak boleh negatif' })
  tarif_per_jam: number;
}

