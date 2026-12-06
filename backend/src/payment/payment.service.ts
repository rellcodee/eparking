import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { RoleUser, StatusPembayaran, TipeNotifikasi } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TarifService } from '../tarif/tarif.service';
import { AreaParkirService } from '../area-parkir/area-parkir.service';
import { NotifikasiService } from '../notifikasi/notifikasi.service';
import { CreatePaymentDto, PayCashDto } from './dto/create-payment.dto';
import { MidtransWebhookDto } from './dto/midtrans-webhook.dto';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

interface MidtransChargeResponse {
  status_code?: string;
  status_message?: string;
  transaction_status?: string;
  fraud_status?: string;
  qr_string?: string;
  actions?: Array<{ name: string; method: string; url: string }>;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tarifService: TarifService,
    private readonly areaParkirService: AreaParkirService,
    private readonly notifikasiService: NotifikasiService,
  ) {}

  private getMidtransConfig() {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() || '';
    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const baseUrl = isProduction
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
    const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

    return { serverKey, baseUrl, authHeader };
  }

  private async calculateBilling(
    waktuMasukInput: Date,
    jenisKendaraan: 'motor' | 'mobil' | 'lainnya',
  ) {
    const waktuMasuk = new Date(waktuMasukInput).getTime();
    const waktuKeluar = Date.now();
    const diffMs = Math.max(0, waktuKeluar - waktuMasuk);
    const durasiJam = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

    const tarif = await this.tarifService.findByJenis(jenisKendaraan);
    const tarifPerJam = Number(tarif.tarif_per_jam);
    const nominal = durasiJam * tarifPerJam;

    return {
      waktuKeluar: new Date(waktuKeluar),
      durasiJam,
      tarif,
      tarifPerJam,
      nominal,
    };
  }

  /**
   * Preview rincian tagihan parkir sebelum memilih Cash / QRIS
   */
  async previewBilling(idParkir: string, user: AuthUser) {
    const transaksi = await this.prisma.tb_transaksi.findUnique({
      where: { id_parkir: idParkir },
      include: {
        kendaraan: true,
        area_parkir: true,
        tarif: true,
        pembayaran: {
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!transaksi) {
      throw new NotFoundException('Tiket parkir tidak ditemukan');
    }

    if (
      user.role === RoleUser.customer &&
      transaksi.kendaraan.id_user !== user.id_user
    ) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin melihat tagihan tiket ini',
      );
    }

    const paidPayment = transaksi.pembayaran.find((p) => p.status === 'paid');
    const pendingPayment = transaksi.pembayaran.find(
      (p) => p.status === 'pending',
    );

    if (transaksi.status === 'keluar') {
      return {
        id_parkir: transaksi.id_parkir,
        status_transaksi: transaksi.status,
        sudah_lunas: true,
        pembayaran_lunas: paidPayment ?? null,
        kendaraan: transaksi.kendaraan,
        area_parkir: transaksi.area_parkir,
        waktu_masuk: transaksi.waktu_masuk,
        estimasi_waktu_keluar: transaksi.waktu_keluar,
        durasi_jam: transaksi.durasi_jam ?? 1,
        tarif_per_jam: transaksi.tarif?.tarif_per_jam ?? 0,
        nominal: transaksi.biaya_total ?? paidPayment?.nominal ?? 0,
      };
    }

    const billing = await this.calculateBilling(
      transaksi.waktu_masuk,
      transaksi.kendaraan.jenis_kendaraan,
    );

    return {
      id_parkir: transaksi.id_parkir,
      status_transaksi: transaksi.status,
      sudah_lunas: Boolean(paidPayment),
      pembayaran_lunas: paidPayment ?? null,
      pembayaran_pending: pendingPayment ?? null,
      kendaraan: transaksi.kendaraan,
      area_parkir: transaksi.area_parkir,
      waktu_masuk: transaksi.waktu_masuk,
      estimasi_waktu_keluar: billing.waktuKeluar,
      durasi_jam: billing.durasiJam,
      tarif_per_jam: billing.tarifPerJam,
      nominal: paidPayment ? paidPayment.nominal : billing.nominal,
    };
  }

  /**
   * Pembayaran Tunai (Cash) oleh Petugas di Gerbang -> Langsung Lunas & Check-Out
   */
  async payCash(dto: PayCashDto, idPetugas: string) {
    const transaksi = await this.prisma.tb_transaksi.findUnique({
      where: { id_parkir: dto.id_parkir },
      include: {
        kendaraan: true,
        area_parkir: true,
        pembayaran: { where: { status: 'paid' } },
      },
    });

    if (!transaksi) {
      throw new NotFoundException('Tiket parkir tidak ditemukan');
    }
    if (transaksi.status === 'keluar') {
      throw new BadRequestException('Kendaraan ini sudah selesai check-out');
    }

    const billing = await this.calculateBilling(
      transaksi.waktu_masuk,
      transaksi.kendaraan.jenis_kendaraan,
    );

    const existingPaid = transaksi.pembayaran[0];
    const finalNominal = existingPaid ? existingPaid.nominal : billing.nominal;

    let uangDiterima = finalNominal;
    let kembalian = 0;

    if (!existingPaid && dto.uang_diterima !== undefined) {
      if (dto.uang_diterima < finalNominal) {
        throw new BadRequestException(
          `Uang diterima (Rp ${dto.uang_diterima.toLocaleString('id-ID')}) kurang dari total tagihan (Rp ${finalNominal.toLocaleString('id-ID')})`,
        );
      }
      uangDiterima = dto.uang_diterima;
      kembalian = uangDiterima - finalNominal;
    }

    const orderId =
      existingPaid?.order_id ??
      `CASH-${transaksi.id_parkir.slice(0, 8).toUpperCase()}-${Date.now()}`;

    const [updatedTx, pembayaran] = await this.prisma.$transaction(
      async (tx) => {
        const pay = existingPaid
          ? existingPaid
          : await tx.tb_pembayaran.create({
              data: {
                id_parkir: transaksi.id_parkir,
                order_id: orderId,
                metode: 'cash',
                nominal: finalNominal,
                uang_diterima: uangDiterima,
                kembalian,
                status: 'paid',
                dibayar_di_gerbang: true,
                waktu_bayar: new Date(),
              },
            });

        const updated = await tx.tb_transaksi.update({
          where: { id_parkir: transaksi.id_parkir },
          data: {
            waktu_keluar: billing.waktuKeluar,
            durasi_jam: billing.durasiJam,
            id_tarif: billing.tarif.id_tarif,
            biaya_total: finalNominal,
            status: 'keluar',
          },
          include: {
            kendaraan: true,
            tarif: true,
            area_parkir: true,
            pembayaran: {
              orderBy: { created_at: 'desc' },
            },
            petugas: {
              select: { id_user: true, nama_lengkap: true, username: true },
            },
          },
        });

        await tx.tb_area_parkir.updateMany({
          where: { id_area: transaksi.id_area, terisi: { gt: 0 } },
          data: { terisi: { decrement: 1 } },
        });

        return [updated, pay] as const;
      },
    );

    await this.areaParkirService.invalidateAvailabilityCache();
    await Promise.all([
      this.prisma.tb_log_aktivitas.create({
        data: {
          id_user: idPetugas,
          aktivitas: existingPaid
            ? `Check-out (Sudah Lunas QRIS): ${transaksi.kendaraan.plat_nomor}`
            : `Pembayaran Cash & Check-out: ${transaksi.kendaraan.plat_nomor} (${billing.durasiJam} Jam, Tagihan Rp ${finalNominal.toLocaleString('id-ID')}, Tunai Rp ${uangDiterima.toLocaleString('id-ID')}, Kembali Rp ${kembalian.toLocaleString('id-ID')})`,
        },
      }),
      ...(transaksi.kendaraan.id_user !== idPetugas
        ? [
            this.notifikasiService.notifyUser(transaksi.kendaraan.id_user, {
              judul: `Parkir Selesai — ${transaksi.kendaraan.plat_nomor}`,
              pesan: `Pembayaran tunai Rp ${finalNominal.toLocaleString('id-ID')} di ${transaksi.area_parkir.nama_area} berhasil. Kembalian Rp ${kembalian.toLocaleString('id-ID')}.`,
              tipe: TipeNotifikasi.payment,
              link: '/customer',
            }),
          ]
        : []),
      ...(!existingPaid
        ? [
            this.notifikasiService.notifyRoles([RoleUser.owner], {
              judul: `Pembayaran Tunai — ${transaksi.kendaraan.plat_nomor}`,
              pesan: `Transaksi keluar di ${transaksi.area_parkir.nama_area} lunas Rp ${finalNominal.toLocaleString('id-ID')}.`,
              tipe: TipeNotifikasi.payment,
              link: '/owner',
            }),
          ]
        : []),
    ]);

    return {
      message: existingPaid
        ? 'Tiket sudah lunas sebelumnya. Check-out gerbang berhasil.'
        : 'Pembayaran tunai berhasil & kendaraan check-out.',
      data: {
        transaksi: updatedTx,
        pembayaran,
      },
    };
  }

  /**
   * Generate QRIS Dinamis via Midtrans Core API
   * (Bisa dipanggil oleh Petugas di Portal Gerbang atau Customer dari HP)
   */
  async createQris(dto: CreatePaymentDto, user: AuthUser) {
    const { serverKey, baseUrl, authHeader } = this.getMidtransConfig();
    if (!serverKey || serverKey.includes('your_midtrans')) {
      throw new InternalServerErrorException(
        'MIDTRANS_SERVER_KEY belum dikonfigurasi pada backend/.env',
      );
    }

    const transaksi = await this.prisma.tb_transaksi.findUnique({
      where: { id_parkir: dto.id_parkir },
      include: {
        kendaraan: true,
        area_parkir: true,
        pembayaran: { where: { status: 'paid' } },
      },
    });

    if (!transaksi) {
      throw new NotFoundException('Tiket parkir tidak ditemukan');
    }

    if (
      user.role === RoleUser.customer &&
      transaksi.kendaraan.id_user !== user.id_user
    ) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin membayar tiket kendaraan ini',
      );
    }

    if (transaksi.status === 'keluar') {
      throw new BadRequestException('Kendaraan ini sudah check-out');
    }

    if (transaksi.pembayaran.length > 0) {
      throw new BadRequestException('Tiket parkir ini sudah dibayar lunas');
    }

    const billing = await this.calculateBilling(
      transaksi.waktu_masuk,
      transaksi.kendaraan.jenis_kendaraan,
    );

    const orderId = `EPARK-${transaksi.id_parkir.slice(0, 8).toUpperCase()}-${Date.now()}`;
    const itemName =
      `Parkir ${transaksi.kendaraan.plat_nomor} (${billing.durasiJam} Jam)`.slice(
        0,
        50,
      );

    const response = await fetch(`${baseUrl}/v2/charge`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        payment_type: 'qris',
        transaction_details: {
          order_id: orderId,
          gross_amount: billing.nominal,
        },
        item_details: [
          {
            id: transaksi.id_parkir,
            price: billing.nominal,
            quantity: 1,
            name: itemName,
          },
        ],
        customer_details: {
          first_name: transaksi.kendaraan.pemilik.slice(0, 50),
        },
        custom_expiry: {
          expiry_duration: 15,
          unit: 'minute',
        },
      }),
    });

    const midtransData = (await response.json()) as MidtransChargeResponse;
    if (
      !response.ok ||
      (midtransData.status_code &&
        !['200', '201'].includes(String(midtransData.status_code)))
    ) {
      this.logger.error(
        `Midtrans charge error (${orderId}): ${JSON.stringify(midtransData)}`,
      );
      throw new BadRequestException(
        midtransData.status_message || 'Gagal membuat transaksi QRIS Midtrans',
      );
    }

    const qrString = midtransData.qr_string ?? null;
    const qrImageUrl =
      midtransData.actions?.find((a) => a.name === 'generate-qr-code')?.url ??
      null;

    // Tandai pembayaran pending sebelumnya sebagai expired agar bersih
    await this.prisma.tb_pembayaran.updateMany({
      where: { id_parkir: transaksi.id_parkir, status: 'pending' },
      data: { status: 'expired' },
    });

    // Pembayaran selalu dieksekusi di Gerbang Keluar sehingga saat lunas langsung auto check-out
    const dibayarDiGerbang = true;

    const pembayaran = await this.prisma.tb_pembayaran.create({
      data: {
        id_parkir: transaksi.id_parkir,
        order_id: orderId,
        metode: 'qris',
        nominal: billing.nominal,
        status: 'pending',
        qr_string: qrString,
        payment_url: qrImageUrl,
        dibayar_di_gerbang: dibayarDiGerbang,
      },
    });

    this.logger.log(
      `[QRIS Created] Order ${orderId} | Rp ${billing.nominal} | Gerbang: ${dibayarDiGerbang}`,
    );

    return {
      message: 'QRIS dinamis Midtrans siap dipindai.',
      data: {
        ...pembayaran,
        durasi_jam: billing.durasiJam,
        tarif_per_jam: billing.tarifPerJam,
      },
    };
  }

  /**
   * Active Status Check ke Server Midtrans (Jalan di localhost tanpa ngrok!)
   */
  async checkPaymentStatus(orderId: string, user: AuthUser) {
    const synced = await this.syncOrderWithMidtrans(orderId, user.id_user);

    return {
      order_id: synced.order_id,
      status: synced.status,
      nominal: synced.nominal,
      waktu_bayar: synced.waktu_bayar,
      dibayar_di_gerbang: synced.dibayar_di_gerbang,
      status_transaksi: synced.status_transaksi,
    };
  }

  /**
   * Data untuk Layar LED Gerbang / IoT Display (/gate-display/:order_id)
   * Sekaligus sinkronisasi status real-time ke Midtrans
   */
  async getGateDisplay(orderId: string) {
    return this.syncOrderWithMidtrans(orderId);
  }

  private async syncOrderWithMidtrans(orderId: string, actorUserId?: string) {
    const pembayaran = await this.prisma.tb_pembayaran.findUnique({
      where: { order_id: orderId },
      include: {
        transaksi: {
          include: {
            kendaraan: true,
            area_parkir: true,
          },
        },
      },
    });

    if (!pembayaran) {
      throw new NotFoundException(`Order "${orderId}" tidak ditemukan`);
    }

    let currentStatus = pembayaran.status;
    let waktuBayar = pembayaran.waktu_bayar;
    let statusTransaksi = pembayaran.transaksi.status;

    if (pembayaran.status === 'pending') {
      const { serverKey, baseUrl, authHeader } = this.getMidtransConfig();
      if (serverKey) {
        const res = await fetch(`${baseUrl}/v2/${orderId}/status`, {
          headers: {
            Accept: 'application/json',
            Authorization: authHeader,
          },
        });

        if (res.ok) {
          const midtrans = (await res.json()) as MidtransChargeResponse;
          const txStatus = midtrans.transaction_status;

          if (
            txStatus === 'settlement' ||
            (txStatus === 'capture' && midtrans.fraud_status === 'accept')
          ) {
            const updated = await this.markPaymentPaid(orderId, actorUserId);
            currentStatus = updated?.status ?? 'paid';
            waktuBayar = updated?.waktu_bayar ?? new Date();
            statusTransaksi = updated?.transaksi.status ?? 'keluar';
          } else if (txStatus === 'expire') {
            await this.updateNonPaidStatus(orderId, 'expired');
            currentStatus = 'expired';
          } else if (txStatus === 'cancel' || txStatus === 'deny') {
            await this.updateNonPaidStatus(orderId, 'failed');
            currentStatus = 'failed';
          }
        }
      }
    }

    return {
      order_id: pembayaran.order_id,
      status: currentStatus,
      nominal: pembayaran.nominal,
      qr_string: pembayaran.qr_string,
      payment_url: pembayaran.payment_url,
      waktu_bayar: waktuBayar,
      dibayar_di_gerbang: pembayaran.dibayar_di_gerbang,
      status_transaksi: statusTransaksi,
      plat_nomor: pembayaran.transaksi.kendaraan.plat_nomor,
      jenis_kendaraan: pembayaran.transaksi.kendaraan.jenis_kendaraan,
      nama_area: pembayaran.transaksi.area_parkir.nama_area,
      waktu_masuk: pembayaran.transaksi.waktu_masuk,
    };
  }

  /**
   * Handler Webhook Midtrans (untuk Pinggy / Ngrok / Production)
   * Memverifikasi SHA-512 Signature Key sebelum mengubah state!
   */
  async handleWebhook(dto: MidtransWebhookDto) {
    const { serverKey } = this.getMidtransConfig();
    if (!serverKey) {
      throw new InternalServerErrorException('MIDTRANS_SERVER_KEY belum diset');
    }

    const expectedSignature = createHash('sha512')
      .update(
        `${dto.order_id}${dto.status_code}${dto.gross_amount}${serverKey}`,
      )
      .digest('hex');

    if (expectedSignature !== dto.signature_key) {
      this.logger.warn(
        `[Webhook Rejected] Invalid signature for order ${dto.order_id}`,
      );
      throw new ForbiddenException('Invalid Midtrans signature');
    }

    if (
      dto.transaction_status === 'settlement' ||
      (dto.transaction_status === 'capture' && dto.fraud_status === 'accept')
    ) {
      await this.markPaymentPaid(dto.order_id);
    } else if (dto.transaction_status === 'expire') {
      await this.updateNonPaidStatus(dto.order_id, 'expired');
    } else if (['cancel', 'deny'].includes(dto.transaction_status)) {
      await this.updateNonPaidStatus(dto.order_id, 'failed');
    }

    return { received: true, order_id: dto.order_id };
  }

  private async updateNonPaidStatus(orderId: string, status: StatusPembayaran) {
    await this.prisma.tb_pembayaran.updateMany({
      where: { order_id: orderId, status: 'pending' },
      data: { status },
    });
  }

  /**
   * Menandai pembayaran lunas secara idempoten.
   * Jika dibayar di Gerbang -> otomatis selesaikan Check-Out & kurangi kuota (-1).
   * Jika dibayar dari HP Customer -> hanya tandai lunas (mobil tetap 'masuk' sampai scan keluar di gerbang).
   */
  private async markPaymentPaid(orderId: string, actorUserId?: string) {
    const pembayaran = await this.prisma.tb_pembayaran.findUnique({
      where: { order_id: orderId },
      include: {
        transaksi: {
          include: {
            kendaraan: true,
            area_parkir: true,
          },
        },
      },
    });

    if (!pembayaran) return null;
    if (pembayaran.status === 'paid') return pembayaran;

    const waktuBayar = new Date();
    const shouldAutoCheckout =
      pembayaran.dibayar_di_gerbang && pembayaran.transaksi.status === 'masuk';

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.tb_pembayaran.update({
        where: { id_pembayaran: pembayaran.id_pembayaran },
        data: { status: 'paid', waktu_bayar: waktuBayar },
      });

      if (shouldAutoCheckout) {
        const billing = await this.calculateBilling(
          pembayaran.transaksi.waktu_masuk,
          pembayaran.transaksi.kendaraan.jenis_kendaraan,
        );

        await tx.tb_transaksi.update({
          where: { id_parkir: pembayaran.id_parkir },
          data: {
            waktu_keluar: waktuBayar,
            durasi_jam: billing.durasiJam,
            id_tarif: billing.tarif.id_tarif,
            biaya_total: pembayaran.nominal,
            status: 'keluar',
          },
        });

        await tx.tb_area_parkir.updateMany({
          where: { id_area: pembayaran.transaksi.id_area, terisi: { gt: 0 } },
          data: { terisi: { decrement: 1 } },
        });
      }

      return tx.tb_pembayaran.findUnique({
        where: { id_pembayaran: pembayaran.id_pembayaran },
        include: { transaksi: true },
      });
    });

    if (shouldAutoCheckout) {
      await this.areaParkirService.invalidateAvailabilityCache();
    }

    const logUserId = actorUserId ?? pembayaran.transaksi.id_user;
    await Promise.all([
      this.prisma.tb_log_aktivitas.create({
        data: {
          id_user: logUserId,
          aktivitas: shouldAutoCheckout
            ? `Pembayaran QRIS Lunas & Auto Check-out: ${pembayaran.transaksi.kendaraan.plat_nomor} (Rp ${pembayaran.nominal.toLocaleString('id-ID')})`
            : `Pembayaran QRIS Lunas via HP Customer: ${pembayaran.transaksi.kendaraan.plat_nomor} (Rp ${pembayaran.nominal.toLocaleString('id-ID')})`,
        },
      }),
      this.notifikasiService.notifyUser(
        pembayaran.transaksi.kendaraan.id_user,
        {
          judul: shouldAutoCheckout
            ? `QRIS Lunas & Keluar — ${pembayaran.transaksi.kendaraan.plat_nomor}`
            : `Pembayaran QRIS Lunas — ${pembayaran.transaksi.kendaraan.plat_nomor}`,
          pesan: shouldAutoCheckout
            ? `Pembayaran Rp ${pembayaran.nominal.toLocaleString('id-ID')} di ${pembayaran.transaksi.area_parkir.nama_area} berhasil. Terima kasih!`
            : `Tagihan Rp ${pembayaran.nominal.toLocaleString('id-ID')} lunas via QRIS. Tunjukkan tiket Anda saat keluar gerbang.`,
          tipe: TipeNotifikasi.payment,
          link: '/customer',
        },
      ),
      ...(!shouldAutoCheckout
        ? [
            this.notifikasiService.notifyRoles([RoleUser.petugas], {
              judul: `QRIS Pra-Bayar Lunas — ${pembayaran.transaksi.kendaraan.plat_nomor}`,
              pesan: `Pengendara di ${pembayaran.transaksi.area_parkir.nama_area} telah melunasi Rp ${pembayaran.nominal.toLocaleString('id-ID')} via aplikasi.`,
              tipe: TipeNotifikasi.info,
              link: '/petugas/keluar',
            }),
          ]
        : []),
      this.notifikasiService.notifyRoles([RoleUser.owner], {
        judul: `Pembayaran QRIS — ${pembayaran.transaksi.kendaraan.plat_nomor}`,
        pesan: `Pemasukan QRIS Rp ${pembayaran.nominal.toLocaleString('id-ID')} di ${pembayaran.transaksi.area_parkir.nama_area}.`,
        tipe: TipeNotifikasi.payment,
        link: '/owner',
      }),
    ]);

    this.logger.log(
      `[Payment Paid] Order ${orderId} lunas! AutoCheckOut: ${shouldAutoCheckout}`,
    );

    return updated;
  }
}
