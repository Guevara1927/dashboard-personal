import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PomodoroService } from './pomodoro.service';
import { MusicService } from './music.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreatePresetDto,
  CreatePresetSchema,
  MusicLinkDto,
  MusicLinkSchema,
  StartSessionDto,
  StartSessionSchema,
  UpdateMusicLinkDto,
  UpdateMusicLinkSchema,
  UpdatePresetDto,
  UpdatePresetSchema,
  UpdateSessionDto,
  UpdateSessionSchema,
} from './pomodoro.dto';

@ApiTags('pomodoro')
@ApiBearerAuth()
@Controller('pomodoro')
export class PomodoroController {
  constructor(
    private readonly pomodoro: PomodoroService,
    private readonly music: MusicService,
  ) {}

  // ----- Presets -----
  @Get('presets')
  @RequirePermissions('pomodoro:read')
  listPresets(@CurrentUser('id') uid: string) {
    return this.pomodoro.listPresets(uid);
  }

  @Post('presets')
  @RequirePermissions('pomodoro:create')
  createPreset(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreatePresetSchema)) dto: CreatePresetDto,
  ) {
    return this.pomodoro.createPreset(uid, dto);
  }

  @Patch('presets/:id')
  @RequirePermissions('pomodoro:update')
  updatePreset(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePresetSchema)) dto: UpdatePresetDto,
  ) {
    return this.pomodoro.updatePreset(uid, id, dto);
  }

  @Delete('presets/:id')
  @RequirePermissions('pomodoro:delete')
  removePreset(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.pomodoro.removePreset(uid, id);
  }

  // ----- Sesiones -----
  @Get('sessions')
  @RequirePermissions('pomodoro:read')
  listSessions(@CurrentUser('id') uid: string, @Query('limit') limit?: string) {
    return this.pomodoro.listSessions(uid, limit ? Number(limit) : 50);
  }

  @Post('sessions')
  @RequirePermissions('pomodoro:create')
  startSession(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(StartSessionSchema)) dto: StartSessionDto,
  ) {
    return this.pomodoro.startSession(uid, dto);
  }

  @Patch('sessions/:id')
  @RequirePermissions('pomodoro:update')
  updateSession(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateSessionSchema)) dto: UpdateSessionDto,
  ) {
    return this.pomodoro.updateSession(uid, id, dto);
  }

  @Delete('sessions/:id')
  @RequirePermissions('pomodoro:delete')
  removeSession(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.pomodoro.removeSession(uid, id);
  }

  // ----- Links de música (1..5) -----
  @Get('music')
  @RequirePermissions('music:read')
  listMusic(@CurrentUser('id') uid: string) {
    return this.music.list(uid);
  }

  @Post('music')
  @RequirePermissions('music:create')
  createMusic(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(MusicLinkSchema)) dto: MusicLinkDto,
  ) {
    return this.music.create(uid, dto);
  }

  @Patch('music/:id')
  @RequirePermissions('music:update')
  updateMusic(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateMusicLinkSchema)) dto: UpdateMusicLinkDto,
  ) {
    return this.music.update(uid, id, dto);
  }

  @Delete('music/:id')
  @RequirePermissions('music:delete')
  removeMusic(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.music.remove(uid, id);
  }
}
