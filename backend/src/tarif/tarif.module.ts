import { Module } from '@nestjs/common';
import { TarifService } from './tarif.service';
import { TarifController } from './tarif.controller';

@Module({
  controllers: [TarifController],
  providers: [TarifService],
  exports: [TarifService],
})
export class TarifModule {}

