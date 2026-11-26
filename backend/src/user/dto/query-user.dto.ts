import { IsEnum, IsOptional } from 'class-validator';
import { RoleUser } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryUserDto extends PaginationQueryDto {
  @IsEnum(RoleUser)
  @IsOptional()
  role?: RoleUser;
}

