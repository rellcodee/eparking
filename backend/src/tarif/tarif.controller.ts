import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RoleUser } from '@prisma/client';
import { TarifService } from './tarif.service';
import { CreateTarifDto } from './dto/create-tarif.dto';
import { UpdateTarifDto } from './dto/update-tarif.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('tarif')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TarifController {
  constructor(private readonly tarifService: TarifService) {}

  /**
   * POST /tarif
   * Tambah tarif baru (Khusus Admin)
   */
  @Post()
  @Roles(RoleUser.admin)
  create(@Body() dto: CreateTarifDto, @CurrentUser() user: AuthUser) {
    return this.tarifService.create(dto, user.id_user);
  }

  /**
   * GET /tarif
   * Lihat daftar tarif parkir (Semua role yang login)
   */
  @Get()
  @Roles(RoleUser.admin, RoleUser.petugas, RoleUser.owner, RoleUser.customer)
  findAll() {
    return this.tarifService.findAll();
  }

  /**
   * GET /tarif/:id
   * Detail tarif parkir
   */
  @Get(':id')
  @Roles(RoleUser.admin, RoleUser.petugas, RoleUser.owner, RoleUser.customer)
  findOne(@Param('id') id: string) {
    return this.tarifService.findOne(id);
  }

  /**
   * PATCH /tarif/:id
   * Update tarif parkir (Khusus Admin)
   */
  @Patch(':id')
  @Roles(RoleUser.admin)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTarifDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tarifService.update(id, dto, user.id_user);
  }

  /**
   * DELETE /tarif/:id
   * Hapus tarif parkir (Khusus Admin)
   */
  @Delete(':id')
  @Roles(RoleUser.admin)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.tarifService.remove(id, user.id_user);
  }
}

