import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryActiveTransaksiDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  id_area?: string;
}

