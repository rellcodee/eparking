import { Module } from '@nestjs/common';
import { AreaParkirService } from './area-parkir.service';
import { AreaParkirController } from './area-parkir.controller';

@Module({
  controllers: [AreaParkirController],
  providers: [AreaParkirService],
  exports: [AreaParkirService],
})
export class AreaParkirModule {}

