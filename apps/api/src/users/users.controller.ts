import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CreateUserDto, CreateUserSchema, UpdateUserDto, UpdateUserSchema } from './users.dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @RequirePermissions('user:read')
  list() {
    return this.users.list();
  }

  @Get(':id')
  @RequirePermissions('user:read')
  get(@Param('id') id: string) {
    return this.users.get(id);
  }

  @Post()
  @RequirePermissions('user:create')
  create(@Body(new ZodValidationPipe(CreateUserSchema)) dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Patch(':id')
  @RequirePermissions('user:update')
  update(
    @CurrentUser('id') actingUserId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateUserSchema)) dto: UpdateUserDto,
  ) {
    return this.users.update(actingUserId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('user:delete')
  remove(@CurrentUser('id') actingUserId: string, @Param('id') id: string) {
    return this.users.remove(actingUserId, id);
  }
}
