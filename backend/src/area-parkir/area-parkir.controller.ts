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
import { AreaParkirService } from './area-parkir.service';
import { CreateAreaParkirDto } from './dto/create-area-parkir.dto';
import { UpdateAreaParkirDto } from './dto/update-area-parkir.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';

@Controller('area-parkir')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AreaParkirController {
  constructor(private readonly areaParkirService: AreaParkirService) {}

  /**
   * POST /area-parkir
   * Tambah blok/area parkir baru (Khusus Admin)
   */
  @Post()
  @Roles(RoleUser.admin)
  create(
    @Body() dto: CreateAreaParkirDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.areaParkirService.create(dto, user.id_user);
  }

  /**
   * GET /area-parkir
   * Melihat ketersediaan area parkir real-time (Customer, Petugas, Admin, Owner)
   */
  @Get()
  @Roles(RoleUser.admin, RoleUser.petugas, RoleUser.owner, RoleUser.customer)
  findAll() {
    return this.areaParkirService.findAll();
  }

  /**
   * GET /area-parkir/:id
   * Detail area parkir
   */
  @Get(':id')
  @Roles(RoleUser.admin, RoleUser.petugas, RoleUser.owner, RoleUser.customer)
  findOne(@Param('id') id: string) {
    return this.areaParkirService.findOne(id);
  }

  /**
   * PATCH /area-parkir/:id
   * Update nama/kapasitas area parkir (Khusus Admin)
   */
  @Patch(':id')
  @Roles(RoleUser.admin)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAreaParkirDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.areaParkirService.update(id, dto, user.id_user);
  }

  /**
   * DELETE /area-parkir/:id
   * Hapus area parkir (Khusus Admin)
   */
  @Delete(':id')
  @Roles(RoleUser.admin)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.areaParkirService.remove(id, user.id_user);
  }
}

