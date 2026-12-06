import { Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { TarifModule } from '../tarif/tarif.module';
import { AreaParkirModule } from '../area-parkir/area-parkir.module';

@Module({
  imports: [TarifModule, AreaParkirModule],
  controllers: [PaymentController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
