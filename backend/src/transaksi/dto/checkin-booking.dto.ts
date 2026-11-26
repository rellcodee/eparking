import { IsNotEmpty, IsString } from 'class-validator';

export class CheckInBookingDto {
  @IsString()
  @IsNotEmpty()
  kode_booking: string;
}

