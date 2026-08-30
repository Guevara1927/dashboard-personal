import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CreateRoleDto, CreateRoleSchema, UpdateRoleDto, UpdateRoleSchema } from './roles.dto';

@ApiTags('roles')
@ApiBearerAuth()
@Controller()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get('roles')
  @RequirePermissions('role:read')
  list() {
    return this.roles.list();
  }

  @Get('permissions')
  @RequirePermissions('role:read')
  permissions() {
    return this.roles.listPermissions();
  }

  @Post('roles')
  @RequirePermissions('role:manage')
  create(@Body(new ZodValidationPipe(CreateRoleSchema)) dto: CreateRoleDto) {
    return this.roles.create(dto);
  }

  @Patch('roles/:id')
  @RequirePermissions('role:manage')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateRoleSchema)) dto: UpdateRoleDto,
  ) {
    return this.roles.update(id, dto);
  }

  @Delete('roles/:id')
  @RequirePermissions('role:manage')
  remove(@Param('id') id: string) {
    return this.roles.remove(id);
  }
}
