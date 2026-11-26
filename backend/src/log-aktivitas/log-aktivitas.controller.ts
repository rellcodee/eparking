import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { LogAktivitasService } from './log-aktivitas.service';
import { QueryLogDto } from './dto/query-log.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('log-aktivitas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleUser.admin) // Hanya Admin yang dapat mengaudit log aktivitas
export class LogAktivitasController {
  constructor(private readonly logAktivitasService: LogAktivitasService) {}

  /**
   * GET /log-aktivitas
   * Mengakses daftar log aktivitas sistem dengan filter & pagination
   */
  @Get()
  findAll(@Query() query: QueryLogDto) {
    return this.logAktivitasService.findAll(query);
  }
}

