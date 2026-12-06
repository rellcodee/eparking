import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { RoleUser } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  nama_lengkap: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsEnum(RoleUser)
  @IsNotEmpty()
  role: RoleUser;

  @IsBoolean()
  @IsOptional()
  status_aktif?: boolean;
}
