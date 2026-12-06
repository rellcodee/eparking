import { Injectable, Logger } from '@nestjs/common';
import { RoleUser, TipeNotifikasi } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface NotificationPayload {
  judul: string;
  pesan: string;
  tipe?: TipeNotifikasi;
  link?: string;
}

@Injectable()
export class NotifikasiService {
  private readonly logger = new Logger(NotifikasiService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Mengambil daftar notifikasi terbaru milik user + jumlah unread
   */
  async getMyNotifications(idUser: string, limit = 20) {
    const [items, unreadCount] = await Promise.all([
      this.prisma.tb_notifikasi.findMany({
        where: { id_user: idUser },
        orderBy: { created_at: 'desc' },
        take: limit,
      }),
      this.prisma.tb_notifikasi.count({
        where: { id_user: idUser, is_read: false },
      }),
    ]);

    return {
      items,
      unread_count: unreadCount,
    };
  }

  /**
   * Mengubah status baca satu notifikasi (hanya milik user yang bersangkutan)
   */
  async setReadStatus(idNotifikasi: string, idUser: string, isRead: boolean) {
    await this.prisma.tb_notifikasi.updateMany({
      where: { id_notifikasi: idNotifikasi, id_user: idUser },
      data: { is_read: isRead },
    });

    return {
      message: isRead
        ? 'Notifikasi ditandai sudah dibaca.'
        : 'Notifikasi ditandai belum dibaca.',
    };
  }

  /**
   * Menandai satu notifikasi sebagai sudah dibaca (hanya milik user yang bersangkutan)
   */
  async markAsRead(idNotifikasi: string, idUser: string) {
    return this.setReadStatus(idNotifikasi, idUser, true);
  }

  /**
   * Menandai seluruh notifikasi user sebagai sudah dibaca
   */
  async markAllAsRead(idUser: string) {
    const result = await this.prisma.tb_notifikasi.updateMany({
      where: { id_user: idUser, is_read: false },
      data: { is_read: true },
    });

    return {
      message: 'Semua notifikasi ditandai sudah dibaca.',
      updated_count: result.count,
    };
  }

  /**
   * Menghapus satu notifikasi milik user
   */
  async deleteNotification(idNotifikasi: string, idUser: string) {
    await this.prisma.tb_notifikasi.deleteMany({
      where: { id_notifikasi: idNotifikasi, id_user: idUser },
    });

    return { message: 'Notifikasi berhasil dihapus.' };
  }

  /**
   * Menghapus seluruh notifikasi milik user
   */
  async deleteAllNotifications(idUser: string) {
    const result = await this.prisma.tb_notifikasi.deleteMany({
      where: { id_user: idUser },
    });

    return {
      message: 'Semua notifikasi berhasil dihapus.',
      deleted_count: result.count,
    };
  }

  /**
   * Mengirim notifikasi ke satu user secara non-blocking
   */
  async notifyUser(idUser: string, payload: NotificationPayload) {
    try {
      await this.prisma.tb_notifikasi.create({
        data: {
          id_user: idUser,
          judul: payload.judul.slice(0, 120),
          pesan: payload.pesan,
          tipe: payload.tipe ?? TipeNotifikasi.info,
          link: payload.link ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Gagal membuat notifikasi untuk user ${idUser}: ${(err as Error).message}`,
      );
    }
  }

  /**
   * Mengirim notifikasi broadcast ke seluruh user aktif pada role tertentu
   */
  async notifyRoles(roles: RoleUser[], payload: NotificationPayload) {
    try {
      const users = await this.prisma.tb_user.findMany({
        where: {
          role: { in: roles },
          status_aktif: true,
        },
        select: { id_user: true },
      });

      if (users.length === 0) return;

      await this.prisma.tb_notifikasi.createMany({
        data: users.map((user) => ({
          id_user: user.id_user,
          judul: payload.judul.slice(0, 120),
          pesan: payload.pesan,
          tipe: payload.tipe ?? TipeNotifikasi.info,
          link: payload.link ?? null,
        })),
      });
    } catch (err) {
      this.logger.warn(
        `Gagal broadcast notifikasi ke roles [${roles.join(',')}]: ${(err as Error).message}`,
      );
    }
  }

  /**
   * Mengirim peringatan ke Admin & Owner jika kapasitas area mencapai >= 85%
   */
  async notifyIfAreaAlmostFull(area: {
    nama_area: string;
    terisi: number;
    kapasitas: number;
  }) {
    if (area.kapasitas <= 0) return;
    const ratio = area.terisi / area.kapasitas;
    if (ratio >= 0.85) {
      await this.notifyRoles([RoleUser.admin, RoleUser.owner], {
        judul:
          area.terisi >= area.kapasitas
            ? `Area ${area.nama_area} Penuh`
            : `Kapasitas ${area.nama_area} Hampir Penuh`,
        pesan: `Slot terisi ${area.terisi} dari ${area.kapasitas} (${Math.round(ratio * 100)}%).`,
        tipe: TipeNotifikasi.warning,
        link: '/owner',
      });
    }
  }
}
