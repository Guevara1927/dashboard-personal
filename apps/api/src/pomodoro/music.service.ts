import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { extractYoutubeId } from '../common/util';
import type { MusicLinkDto, UpdateMusicLinkDto } from './pomodoro.dto';

const MAX_LINKS = 5;

@Injectable()
export class MusicService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: string) {
    return this.prisma.youtubeMusicLink.findMany({ where: { ownerId }, orderBy: { position: 'asc' } });
  }

  async create(ownerId: string, dto: MusicLinkDto) {
    const count = await this.prisma.youtubeMusicLink.count({ where: { ownerId } });
    if (count >= MAX_LINKS) {
      throw new BadRequestException(`Máximo ${MAX_LINKS} links de música. Elimina uno para agregar otro.`);
    }
    const youtubeId = extractYoutubeId(dto.url);
    if (!youtubeId) throw new BadRequestException('No se reconoció una URL o ID de YouTube válido');

    const position = dto.position && !(await this.positionTaken(ownerId, dto.position))
      ? dto.position
      : await this.nextPosition(ownerId);

    return this.prisma.youtubeMusicLink.create({
      data: {
        ownerId,
        title: dto.title,
        url: `https://www.youtube.com/watch?v=${youtubeId}`,
        youtubeId,
        position,
      },
    });
  }

  async update(ownerId: string, id: string, dto: UpdateMusicLinkDto) {
    const link = await this.prisma.youtubeMusicLink.findFirst({ where: { id, ownerId } });
    if (!link) throw new NotFoundException('Link no encontrado');

    let youtubeId = link.youtubeId;
    let url = link.url;
    if (dto.url) {
      const extracted = extractYoutubeId(dto.url);
      if (!extracted) throw new BadRequestException('URL o ID de YouTube inválido');
      youtubeId = extracted;
      url = `https://www.youtube.com/watch?v=${extracted}`;
    }

    if (dto.position && dto.position !== link.position && (await this.positionTaken(ownerId, dto.position))) {
      throw new BadRequestException(`La posición ${dto.position} ya está ocupada`);
    }

    return this.prisma.youtubeMusicLink.update({
      where: { id },
      data: { title: dto.title, url, youtubeId, position: dto.position },
    });
  }

  async remove(ownerId: string, id: string) {
    const link = await this.prisma.youtubeMusicLink.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!link) throw new NotFoundException('Link no encontrado');
    await this.prisma.youtubeMusicLink.delete({ where: { id } });
    return { ok: true };
  }

  private async positionTaken(ownerId: string, position: number) {
    return !!(await this.prisma.youtubeMusicLink.findFirst({
      where: { ownerId, position },
      select: { id: true },
    }));
  }

  private async nextPosition(ownerId: string) {
    const taken = new Set(
      (await this.prisma.youtubeMusicLink.findMany({ where: { ownerId }, select: { position: true } })).map(
        (l) => l.position,
      ),
    );
    for (let i = 1; i <= MAX_LINKS; i++) if (!taken.has(i)) return i;
    throw new BadRequestException(`Máximo ${MAX_LINKS} links de música`);
  }
}
