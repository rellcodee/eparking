import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { BookingService } from './booking.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('booking')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  /**
   * POST /booking
   * Customer membuat reservasi mandiri & tahan kuota 30 menit
   */
  @Post()
  @Roles(RoleUser.customer)
  async create(
    @Body() dto: CreateBookingDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.bookingService.createBooking(user.id_user, dto);
  }

  /**
   * GET /booking/:code
   * Membaca status booking aktif dari cache (Customer pemilik, Petugas, atau Admin)
   */
  @Get(':code')
  @Roles(RoleUser.customer, RoleUser.petugas, RoleUser.admin)
  async getByCode(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser,
  ) {
    const booking = await this.bookingService.getBookingByCode(code);
    if (user.role === RoleUser.customer && booking.id_user !== user.id_user) {
      throw new ForbiddenException('Anda tidak memiliki akses ke booking ini');
    }
    return booking;
  }

  /**
   * DELETE /booking/:code
   * Customer membatalkan booking miliknya (kuota dikembalikan)
   */
  @Delete(':code')
  @Roles(RoleUser.customer)
  async cancel(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.bookingService.cancelBooking(code, user.id_user);
  }
}
