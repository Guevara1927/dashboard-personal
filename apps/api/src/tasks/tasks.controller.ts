import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  ChangeStatusDto,
  ChangeStatusSchema,
  CreateTaskDto,
  CreateTaskSchema,
  TaskQueryDto,
  TaskQuerySchema,
  UpdateTaskDto,
  UpdateTaskSchema,
} from './tasks.dto';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @RequirePermissions('task:read')
  list(
    @CurrentUser('id') uid: string,
    @Query(new ZodValidationPipe(TaskQuerySchema)) q: TaskQueryDto,
  ) {
    return this.tasks.list(uid, q);
  }

  @Get(':id')
  @RequirePermissions('task:read')
  get(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.tasks.get(uid, id);
  }

  @Post()
  @RequirePermissions('task:create')
  create(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreateTaskSchema)) dto: CreateTaskDto,
  ) {
    return this.tasks.create(uid, dto);
  }

  @Patch(':id')
  @RequirePermissions('task:update')
  update(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateTaskSchema)) dto: UpdateTaskDto,
  ) {
    return this.tasks.update(uid, id, dto);
  }

  @Patch(':id/status')
  @RequirePermissions('task:update')
  changeStatus(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ChangeStatusSchema)) dto: ChangeStatusDto,
  ) {
    return this.tasks.changeStatus(uid, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('task:delete')
  remove(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.tasks.remove(uid, id);
  }
}
