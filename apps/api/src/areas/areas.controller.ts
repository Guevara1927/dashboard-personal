import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AreasService } from './areas.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CreateAreaDto, CreateAreaSchema, UpdateAreaDto, UpdateAreaSchema } from './areas.dto';

@ApiTags('areas')
@ApiBearerAuth()
@Controller('areas')
export class AreasController {
  constructor(private readonly areas: AreasService) {}

  @Get()
  @RequirePermissions('area:read')
  list(@CurrentUser('id') uid: string, @Query('archived') archived?: string) {
    return this.areas.list(uid, archived === 'true');
  }

  @Get(':id')
  @RequirePermissions('area:read')
  get(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.areas.get(uid, id);
  }

  @Post()
  @RequirePermissions('area:create')
  create(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreateAreaSchema)) dto: CreateAreaDto,
  ) {
    return this.areas.create(uid, dto);
  }

  @Patch(':id')
  @RequirePermissions('area:update')
  update(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateAreaSchema)) dto: UpdateAreaDto,
  ) {
    return this.areas.update(uid, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('area:delete')
  remove(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.areas.remove(uid, id);
  }
}
