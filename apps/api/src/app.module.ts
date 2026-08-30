import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { AreasModule } from './areas/areas.module';
import { TasksModule } from './tasks/tasks.module';
import { AgendaModule } from './agenda/agenda.module';
import { PomodoroModule } from './pomodoro/pomodoro.module';
import { ResourcesModule } from './resources/resources.module';
import { WikiModule } from './wiki/wiki.module';
import { AttachmentsModule } from './attachments/attachments.module';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    // El .env se carga en config/load-dotenv.ts (antes del bootstrap).
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
    // Rate limiting global (stack.md §3 — @nestjs/throttler)
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    JwtModule.register({ global: true }),
    PrismaModule,

    AuthModule,
    UsersModule,
    RolesModule,
    AreasModule,
    TasksModule,
    AgendaModule,
    PomodoroModule,
    ResourcesModule,
    WikiModule,
    AttachmentsModule,
    StatsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
