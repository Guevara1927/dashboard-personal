import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { createReadStream } from 'node:fs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AttachmentsService } from './attachments.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('attachments')
@ApiBearerAuth()
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Get()
  @RequirePermissions('attachment:read')
  list(@CurrentUser('id') uid: string) {
    return this.attachments.list(uid);
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @RequirePermissions('attachment:create')
  async upload(@CurrentUser('id') uid: string, @Req() req: FastifyRequest) {
    const file = await req.file();
    return this.attachments.save(uid, file!);
  }

  @Get(':id')
  @RequirePermissions('attachment:read')
  metadata(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.attachments.metadata(uid, id);
  }

  @Get(':id/download')
  @RequirePermissions('attachment:read')
  async download(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Res() res: FastifyReply,
  ) {
    const { att, fullPath } = await this.attachments.pathFor(uid, id);
    void res
      .header('Content-Type', att.mimeType)
      .header('Content-Disposition', `attachment; filename="${encodeURIComponent(att.originalName)}"`)
      .send(createReadStream(fullPath));
  }

  @Delete(':id')
  @RequirePermissions('attachment:delete')
  remove(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.attachments.remove(uid, id);
  }
}
