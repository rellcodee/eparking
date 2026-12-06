import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryNotifikasiDto {
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  limit?: number = 20;
}
