import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { StatusTransaksi } from '@prisma/client';

export enum PeriodeLaporan {
  harian = 'harian',
  mingguan = 'mingguan',
  bulanan = 'bulanan',
}

export class QueryLaporanDto {
  @IsEnum(PeriodeLaporan)
  @IsOptional()
  periode?: PeriodeLaporan;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsEnum(StatusTransaksi)
  @IsOptional()
  status?: StatusTransaksi;

  @IsString()
  @IsOptional()
  id_area?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;
}

