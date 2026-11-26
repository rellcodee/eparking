import { IsEnum, IsOptional, IsString } from 'class-validator';
import { JenisKendaraan } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryKendaraanDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  id_user?: string;

  @IsEnum(JenisKendaraan)
  @IsOptional()
  jenis_kendaraan?: JenisKendaraan;
}

