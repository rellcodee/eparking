import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { LaporanService } from './laporan.service';
import { QueryLaporanDto } from './dto/query-laporan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('laporan')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleUser.owner, RoleUser.admin) // Owner untuk pantau omset, Admin untuk back-office
export class LaporanController {
  constructor(private readonly laporanService: LaporanService) {}

  /**
   * GET /laporan/rekap
   * Rekap transaksi, pendapatan, dan okupansi area sesuai rentang waktu
   */
  @Get('rekap')
  getRekap(@Query() query: QueryLaporanDto) {
    return this.laporanService.getRekap(query);
  }

  /**
   * GET /laporan/export
   * Mengambil seluruh data transaksi & ringkasan tanpa paginasi untuk ekspor .xlsx / .pdf
   */
  @Get('export')
  getExportData(@Query() query: QueryLaporanDto) {
    return this.laporanService.getExportData(query);
  }
}
