import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { NotifikasiService } from './notifikasi.service';
import { QueryNotifikasiDto } from './dto/query-notifikasi.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('notifikasi')
@UseGuards(JwtAuthGuard)
export class NotifikasiController {
  constructor(private readonly notifikasiService: NotifikasiService) {}

  /**
   * GET /notifikasi
   * Mengambil daftar notifikasi milik user yang sedang login + unread_count
   */
  @Get()
  getMyNotifications(
    @CurrentUser('id_user') idUser: string,
    @Query() query: QueryNotifikasiDto,
  ) {
    return this.notifikasiService.getMyNotifications(idUser, query.limit ?? 20);
  }

  /**
   * PATCH /notifikasi/read-all
   * Menandai semua notifikasi milik user sebagai sudah dibaca
   */
  @Patch('read-all')
  markAllAsRead(@CurrentUser('id_user') idUser: string) {
    return this.notifikasiService.markAllAsRead(idUser);
  }

  /**
   * PATCH /notifikasi/:id/read
   * Menandai satu notifikasi sebagai sudah dibaca
   */
  @Patch(':id/read')
  markAsRead(
    @Param('id') idNotifikasi: string,
    @CurrentUser('id_user') idUser: string,
  ) {
    return this.notifikasiService.markAsRead(idNotifikasi, idUser);
  }

  /**
   * PATCH /notifikasi/:id/unread
   * Menandai satu notifikasi sebagai belum dibaca
   */
  @Patch(':id/unread')
  markAsUnread(
    @Param('id') idNotifikasi: string,
    @CurrentUser('id_user') idUser: string,
  ) {
    return this.notifikasiService.setReadStatus(idNotifikasi, idUser, false);
  }

  /**
   * DELETE /notifikasi
   * Menghapus seluruh notifikasi milik user
   */
  @Delete()
  deleteAll(@CurrentUser('id_user') idUser: string) {
    return this.notifikasiService.deleteAllNotifications(idUser);
  }

  /**
   * DELETE /notifikasi/:id
   * Menghapus satu notifikasi milik user
   */
  @Delete(':id')
  deleteOne(
    @Param('id') idNotifikasi: string,
    @CurrentUser('id_user') idUser: string,
  ) {
    return this.notifikasiService.deleteNotification(idNotifikasi, idUser);
  }
}
