import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateAreaParkirDto {
  @IsString()
  @IsNotEmpty()
  nama_area: string;

  @IsInt()
  @Min(1, { message: 'Kapasitas area minimal 1 slot' })
  kapasitas: number;
}

