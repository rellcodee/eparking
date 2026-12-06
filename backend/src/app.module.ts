import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { KendaraanModule } from './kendaraan/kendaraan.module';
import { TarifModule } from './tarif/tarif.module';
import { AreaParkirModule } from './area-parkir/area-parkir.module';
import { BookingModule } from './booking/booking.module';
import { TransaksiModule } from './transaksi/transaksi.module';
import { LogAktivitasModule } from './log-aktivitas/log-aktivitas.module';
import { LaporanModule } from './laporan/laporan.module';
import { PaymentModule } from './payment/payment.module';
import { NotifikasiModule } from './notifikasi/notifikasi.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    PrismaModule,
    NotifikasiModule,
    CacheModule.register({
      isGlobal: true,
      ttl: 1800000, // 30 Menit dalam ms
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    UserModule,
    KendaraanModule,
    TarifModule,
    AreaParkirModule,
    BookingModule,
    TransaksiModule,
    LogAktivitasModule,
    LaporanModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
