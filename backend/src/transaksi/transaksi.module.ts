import { Module } from '@nestjs/common';
import { TransaksiService } from './transaksi.service';
import { TransaksiController } from './transaksi.controller';
import { BookingModule } from '../booking/booking.module';
import { TarifModule } from '../tarif/tarif.module';
import { AreaParkirModule } from '../area-parkir/area-parkir.module';

@Module({
  imports: [BookingModule, TarifModule, AreaParkirModule],
  controllers: [TransaksiController],
  providers: [TransaksiService],
  exports: [TransaksiService],
})
export class TransaksiModule {}
