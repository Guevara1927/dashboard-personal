import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, stat, unlink } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { MultipartFile } from '@fastify/multipart';
import { PrismaService } from '../prisma/prisma.service';
import { loadEnv } from '../config/env';

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

@Injectable()
export class AttachmentsService {
  private readonly env = loadEnv();
  private readonly storageDir = resolve(process.cwd(), this.env.STORAGE_DIR);

  constructor(private readonly prisma: PrismaService) {}

  async save(uploaderId: string, file: MultipartFile) {
    if (!file) throw new BadRequestException('No se recibió ningún archivo (campo "file")');
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(`Tipo de archivo no permitido: ${file.mimetype}`);
    }

    await mkdir(this.storageDir, { recursive: true });
    const storageKey = `${Date.now()}-${randomUUID()}${extname(file.filename).toLowerCase().slice(0, 12)}`;
    const fullPath = join(this.storageDir, storageKey);

    await pipeline(file.file, createWriteStream(fullPath));

    if (file.file.truncated) {
      await unlink(fullPath).catch(() => undefined);
      throw new BadRequestException(`El archivo supera el máximo de ${this.env.MAX_UPLOAD_MB} MB`);
    }

    // Checksum leyendo el archivo ya persistido (evita interferir con el stream de subida).
    const hash = createHash('sha256');
    await pipeline(createReadStream(fullPath), hash);

    const { size } = await stat(fullPath);
    return this.prisma.attachment.create({
      data: {
        uploaderId,
        storageKey,
        originalName: file.filename.slice(0, 255),
        mimeType: file.mimetype,
        sizeBytes: size,
        checksum: hash.digest('hex'),
      },
    });
  }

  async metadata(uploaderId: string, id: string) {
    const att = await this.prisma.attachment.findFirst({ where: { id, uploaderId } });
    if (!att) throw new NotFoundException('Adjunto no encontrado');
    return att;
  }

  async pathFor(uploaderId: string, id: string) {
    const att = await this.metadata(uploaderId, id);
    return { att, fullPath: join(this.storageDir, att.storageKey) };
  }

  async remove(uploaderId: string, id: string) {
    const att = await this.metadata(uploaderId, id);
    const links = await this.prisma.$transaction([
      this.prisma.taskAttachment.count({ where: { attachmentId: id } }),
      this.prisma.agendaAttachment.count({ where: { attachmentId: id } }),
      this.prisma.wikiAttachment.count({ where: { attachmentId: id } }),
      this.prisma.resource.count({ where: { attachmentId: id } }),
    ]);
    if (links.some((n) => n > 0)) {
      throw new BadRequestException('El archivo está en uso; quítalo de tareas/agenda/wiki/recursos primero');
    }
    await unlink(join(this.storageDir, att.storageKey)).catch(() => undefined);
    await this.prisma.attachment.delete({ where: { id } });
    return { ok: true };
  }

  list(uploaderId: string) {
    return this.prisma.attachment.findMany({ where: { uploaderId }, orderBy: { createdAt: 'desc' } });
  }
}
