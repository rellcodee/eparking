import { IsString, IsNotEmpty } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  id_kendaraan: string;

  @IsString()
  @IsNotEmpty()
  id_area: string;
}

