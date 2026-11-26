import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { KendaraanService } from './kendaraan.service';
import { CreateKendaraanDto } from './dto/create-kendaraan.dto';
import { UpdateKendaraanDto } from './dto/update-kendaraan.dto';
import { QueryKendaraanDto } from './dto/query-kendaraan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('kendaraan')
@UseGuards(JwtAuthGuard, RolesGuard)
export class KendaraanController {
  constructor(private readonly kendaraanService: KendaraanService) {}

  /**
   * POST /kendaraan
   * Customer mendaftarkan ke Garasi Saya (atau Admin mendaftarkan untuk user tertentu)
   */
  @Post()
  @Roles(RoleUser.customer, RoleUser.admin)
  create(
    @Body() dto: CreateKendaraanDto,
    @CurrentUser() user: AuthUser,
  ) {
    // Customer tidak boleh mendaftarkan mobil ke akun orang lain
    const targetDto: CreateKendaraanDto =
      user.role === RoleUser.admin ? dto : { ...dto, id_user: user.id_user };
    return this.kendaraanService.create(user.id_user, targetDto);
  }

  /**
   * GET /kendaraan/my
   * Mengambil semua kendaraan milik customer yang sedang login ("Garasi Saya")
   */
  @Get('my')
  @Roles(RoleUser.customer)
  findMyGarage(@CurrentUser() user: AuthUser) {
    return this.kendaraanService.findMyGarage(user.id_user);
  }

  /**
   * GET /kendaraan
   * Mengambil semua data kendaraan dengan pagination & search (Khusus Admin back-office)
   */
  @Get()
  @Roles(RoleUser.admin)
  findAll(@Query() query: QueryKendaraanDto) {
    return this.kendaraanService.findAll(query);
  }

  /**
   * GET /kendaraan/:id
   * Detail kendaraan (Customer hanya milik sendiri, Admin bebas)
   */
  @Get(':id')
  @Roles(RoleUser.customer, RoleUser.admin)
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const kendaraan = await this.kendaraanService.findOne(id);
    if (user.role !== RoleUser.admin && kendaraan.id_user !== user.id_user) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk melihat kendaraan ini',
      );
    }
    return kendaraan;
  }

  /**
   * PATCH /kendaraan/:id
   * Update data kendaraan (milik sendiri atau Admin)
   */
  @Patch(':id')
  @Roles(RoleUser.customer, RoleUser.admin)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateKendaraanDto,
    @CurrentUser() user: AuthUser,
  ) {
    const isAdmin = user.role === RoleUser.admin;
    return this.kendaraanService.update(id, dto, user.id_user, isAdmin);
  }

  /**
   * DELETE /kendaraan/:id
   * Hapus kendaraan dari garasi (milik sendiri atau Admin)
   */
  @Delete(':id')
  @Roles(RoleUser.customer, RoleUser.admin)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const isAdmin = user.role === RoleUser.admin;
    return this.kendaraanService.remove(id, user.id_user, isAdmin);
  }
}
