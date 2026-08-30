import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { StatsService } from './stats.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('stats')
@Controller()
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** Reloj de Cali (público: lo usa el login para mostrar la hora local). */
  @Public()
  @Get('clock')
  clock(@Query('tz') tz?: string) {
    return this.stats.clock(tz);
  }

  @ApiBearerAuth()
  @Get('stats/dashboard')
  @RequirePermissions('stats:read')
  dashboard(@CurrentUser('id') uid: string, @Query('tz') tz?: string) {
    return this.stats.dashboard(uid, tz);
  }
}
