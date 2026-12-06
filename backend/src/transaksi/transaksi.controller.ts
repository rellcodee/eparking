import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { TransaksiService } from './transaksi.service';
import { CheckInBookingDto } from './dto/checkin-booking.dto';
import { CheckInGoShowDto } from './dto/checkin-goshow.dto';
import { CheckOutDto } from './dto/checkout.dto';
import { QueryActiveTransaksiDto } from './dto/query-active-transaksi.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('transaksi')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TransaksiController {
  constructor(private readonly transaksiService: TransaksiService) {}

  /**
   * POST /transaksi/checkin-booking
   * Petugas scan QR / input kode booking untuk check-in
   */
  @Post('checkin-booking')
  @Roles(RoleUser.petugas, RoleUser.admin)
  async checkInBooking(
    @Body() dto: CheckInBookingDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.transaksiService.checkInByBooking(user.id_user, dto);
  }

  /**
   * POST /transaksi/checkin-goshow
   * Petugas input manual kendaraan umum yang datang langsung
   */
  @Post('checkin-goshow')
  @Roles(RoleUser.petugas, RoleUser.admin)
  async checkInGoShow(
    @Body() dto: CheckInGoShowDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.transaksiService.checkInGoShow(user.id_user, dto);
  }

  /**
   * POST /transaksi/checkout
   * Petugas memproses check-out dan kalkulasi biaya parkir
   */
  @Post('checkout')
  @Roles(RoleUser.petugas, RoleUser.admin)
  async checkOut(@Body() dto: CheckOutDto, @CurrentUser() user: AuthUser) {
    return this.transaksiService.checkOut(user.id_user, dto);
  }

  /**
   * GET /transaksi/my-active
   * Melihat kendaraan milik customer yang saat ini sedang parkir (Self-Checkout HP)
   */
  @Get('my-active')
  @Roles(RoleUser.customer)
  async getMyActive(@CurrentUser() user: AuthUser) {
    return this.transaksiService.getMyActiveParking(user.id_user);
  }

  /**
   * GET /transaksi/active
   * Melihat semua kendaraan yang saat ini sedang parkir (status 'masuk') dengan pagination & search
   */
  @Get('active')
  @Roles(RoleUser.petugas, RoleUser.admin, RoleUser.owner)
  async getActive(@Query() query: QueryActiveTransaksiDto) {
    return this.transaksiService.getActiveParking(query);
  }

  /**
   * GET /transaksi/:id
   * Detail tiket transaksi
   */
  @Get(':id')
  @Roles(RoleUser.petugas, RoleUser.admin, RoleUser.owner)
  async getById(@Param('id') id: string) {
    return this.transaksiService.getTransactionById(id);
  }
}
