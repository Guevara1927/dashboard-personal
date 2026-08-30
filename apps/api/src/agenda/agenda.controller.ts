import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AgendaService } from './agenda.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  AgendaQueryDto,
  AgendaQuerySchema,
  CreateAgendaEventDto,
  CreateAgendaEventSchema,
  UpdateAgendaEventDto,
  UpdateAgendaEventSchema,
} from './agenda.dto';

@ApiTags('agenda')
@ApiBearerAuth()
@Controller('agenda')
export class AgendaController {
  constructor(private readonly agenda: AgendaService) {}

  @Get()
  @RequirePermissions('agenda:read')
  list(
    @CurrentUser('id') uid: string,
    @Query(new ZodValidationPipe(AgendaQuerySchema)) q: AgendaQueryDto,
  ) {
    return this.agenda.list(uid, q);
  }

  @Get(':id')
  @RequirePermissions('agenda:read')
  get(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.agenda.get(uid, id);
  }

  @Post()
  @RequirePermissions('agenda:create')
  create(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreateAgendaEventSchema)) dto: CreateAgendaEventDto,
  ) {
    return this.agenda.create(uid, dto);
  }

  @Patch(':id')
  @RequirePermissions('agenda:update')
  update(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateAgendaEventSchema)) dto: UpdateAgendaEventDto,
  ) {
    return this.agenda.update(uid, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('agenda:delete')
  remove(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.agenda.remove(uid, id);
  }
}
