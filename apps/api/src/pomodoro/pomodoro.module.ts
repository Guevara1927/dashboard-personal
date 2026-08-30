import { Module } from '@nestjs/common';
import { PomodoroController } from './pomodoro.controller';
import { PomodoroService } from './pomodoro.service';
import { MusicService } from './music.service';

@Module({
  controllers: [PomodoroController],
  providers: [PomodoroService, MusicService],
})
export class PomodoroModule {}
