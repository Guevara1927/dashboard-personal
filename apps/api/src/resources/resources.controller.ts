import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResourcesService } from './resources.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateResourceDto,
  CreateResourceSchema,
  ResourceQueryDto,
  ResourceQuerySchema,
  UpdateResourceDto,
  UpdateResourceSchema,
} from './resources.dto';

@ApiTags('resources')
@ApiBearerAuth()
@Controller('resources')
export class ResourcesController {
  constructor(private readonly resources: ResourcesService) {}

  @Get()
  @RequirePermissions('resource:read')
  list(
    @CurrentUser('id') uid: string,
    @Query(new ZodValidationPipe(ResourceQuerySchema)) q: ResourceQueryDto,
  ) {
    return this.resources.list(uid, q);
  }

  @Get('tags')
  @RequirePermissions('resource:read')
  tags(@CurrentUser('id') uid: string) {
    return this.resources.listTags(uid);
  }

  @Get(':id')
  @RequirePermissions('resource:read')
  get(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.resources.get(uid, id);
  }

  @Post()
  @RequirePermissions('resource:create')
  create(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreateResourceSchema)) dto: CreateResourceDto,
  ) {
    return this.resources.create(uid, dto);
  }

  @Patch(':id')
  @RequirePermissions('resource:update')
  update(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateResourceSchema)) dto: UpdateResourceDto,
  ) {
    return this.resources.update(uid, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('resource:delete')
  remove(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.resources.remove(uid, id);
  }
}
