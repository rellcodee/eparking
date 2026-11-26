import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateAreaParkirDto {
  @IsString()
  @IsOptional()
  nama_area?: string;

  @IsInt()
  @Min(1, { message: 'Kapasitas area minimal 1 slot' })
  @IsOptional()
  kapasitas?: number;
}

