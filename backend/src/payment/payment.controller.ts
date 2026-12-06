import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { PaymentService } from './payment.service';
import { CreatePaymentDto, PayCashDto } from './dto/create-payment.dto';
import { MidtransWebhookDto } from './dto/midtrans-webhook.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * GET /payment/preview/:id_parkir
   * Preview rincian durasi & tagihan di Gerbang Keluar (Petugas / Admin)
   */
  @Get('preview/:id_parkir')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleUser.petugas, RoleUser.admin)
  preview(@Param('id_parkir') idParkir: string, @CurrentUser() user: AuthUser) {
    return this.paymentService.previewBilling(idParkir, user);
  }

  /**
   * POST /payment/cash
   * Konfirmasi pembayaran tunai di gerbang oleh Petugas -> Langsung Lunas & Check-Out
   */
  @Post('cash')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleUser.petugas, RoleUser.admin)
  payCash(@Body() dto: PayCashDto, @CurrentUser() user: AuthUser) {
    return this.paymentService.payCash(dto, user.id_user);
  }

  /**
   * POST /payment/qris
   * Generate QRIS Dinamis Midtrans di Layar Gerbang Keluar (Petugas / Admin)
   */
  @Post('qris')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleUser.petugas, RoleUser.admin)
  createQris(@Body() dto: CreatePaymentDto, @CurrentUser() user: AuthUser) {
    return this.paymentService.createQris(dto, user);
  }

  /**
   * GET /payment/status/:order_id
   * Polling status pembayaran (Active Check ke Midtrans API oleh Petugas / Admin)
   */
  @Get('status/:order_id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleUser.petugas, RoleUser.admin)
  checkStatus(
    @Param('order_id') orderId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.paymentService.checkPaymentStatus(orderId, user);
  }

  /**
   * GET /payment/display/:order_id
   * Endpoint untuk Layar LED Pengemudi / Mesin IoT di depan palang keluar
   */
  @Get('display/:order_id')
  getGateDisplay(@Param('order_id') orderId: string) {
    return this.paymentService.getGateDisplay(orderId);
  }

  /**
   * POST /payment/webhook
   * Endpoint publik untuk menerima notifikasi webhook resmi dari Midtrans
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  webhook(@Body() dto: MidtransWebhookDto) {
    return this.paymentService.handleWebhook(dto);
  }
}
