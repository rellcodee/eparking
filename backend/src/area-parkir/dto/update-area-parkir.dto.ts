import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { JenisKendaraan } from '@prisma/client';

export class UpdateAreaParkirDto {
  @IsString()
  @IsOptional()
  nama_area?: string;

  @IsInt()
  @Min(1, { message: 'Kapasitas area minimal 1 slot' })
  @IsOptional()
  kapasitas?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, {
    message: 'Pilih minimal 1 jenis kendaraan yang diizinkan',
  })
  @ArrayMaxSize(1, {
    message: 'Pilih maksimal 1 jenis kendaraan yang diizinkan',
  })
  @IsEnum(JenisKendaraan, {
    each: true,
    message: 'Jenis kendaraan tidak valid',
  })
  jenis_diizinkan?: JenisKendaraan[];
}
