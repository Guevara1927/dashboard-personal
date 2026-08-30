import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/util';
import type {
  CreateCategoryDto,
  CreatePageDto,
  UpdateCategoryDto,
  UpdatePageDto,
  WikiQueryDto,
} from './wiki.dto';

const PAGE_INCLUDE = {
  category: true,
  attachments: { include: { attachment: true } },
} satisfies Prisma.WikiPageInclude;

@Injectable()
export class WikiService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Categorías ----------

  listCategories(ownerId: string) {
    return this.prisma.wikiCategory.findMany({
      where: { ownerId },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { pages: true } } },
    });
  }

  async createCategory(ownerId: string, dto: CreateCategoryDto) {
    return this.prisma.wikiCategory.create({
      data: { ownerId, name: dto.name, position: dto.position, slug: await this.uniqueSlug('wikiCategory', ownerId, dto.name) },
    });
  }

  async updateCategory(ownerId: string, id: string, dto: UpdateCategoryDto) {
    await this.ownCategory(ownerId, id);
    return this.prisma.wikiCategory.update({
      where: { id },
      data: {
        name: dto.name,
        position: dto.position,
        ...(dto.name ? { slug: await this.uniqueSlug('wikiCategory', ownerId, dto.name, id) } : {}),
      },
    });
  }

  async removeCategory(ownerId: string, id: string) {
    await this.ownCategory(ownerId, id);
    await this.prisma.wikiCategory.delete({ where: { id } }); // páginas quedan sin categoría (SetNull)
    return { ok: true };
  }

  // ---------- Páginas ----------

  listPages(ownerId: string, q: WikiQueryDto) {
    return this.prisma.wikiPage.findMany({
      where: {
        ownerId,
        ...(q.categoryId ? { categoryId: q.categoryId } : {}),
        ...(q.includeDrafts ? {} : { isPublished: true }),
        ...(q.search
          ? {
              OR: [
                { title: { contains: q.search, mode: 'insensitive' } },
                { contentMarkdown: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ position: 'asc' }, { updatedAt: 'desc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        summary: true,
        isPublished: true,
        position: true,
        updatedAt: true,
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async getPageBySlug(ownerId: string, slug: string) {
    const page = await this.prisma.wikiPage.findFirst({ where: { ownerId, slug }, include: PAGE_INCLUDE });
    if (!page) throw new NotFoundException('Página no encontrada');
    return page;
  }

  async createPage(ownerId: string, dto: CreatePageDto) {
    if (dto.categoryId) await this.ownCategory(ownerId, dto.categoryId);
    await this.assertAttachments(ownerId, dto.attachmentIds);

    return this.prisma.wikiPage.create({
      data: {
        ownerId,
        title: dto.title,
        summary: dto.summary,
        contentMarkdown: dto.contentMarkdown,
        categoryId: dto.categoryId ?? null,
        isPublished: dto.isPublished,
        position: dto.position,
        slug: await this.uniqueSlug('wikiPage', ownerId, dto.title),
        attachments: dto.attachmentIds?.length
          ? { create: dto.attachmentIds.map((attachmentId) => ({ attachmentId })) }
          : undefined,
      },
      include: PAGE_INCLUDE,
    });
  }

  async updatePage(ownerId: string, id: string, dto: UpdatePageDto) {
    const page = await this.prisma.wikiPage.findFirst({ where: { id, ownerId }, select: { id: true, title: true } });
    if (!page) throw new NotFoundException('Página no encontrada');
    if (dto.categoryId) await this.ownCategory(ownerId, dto.categoryId);
    await this.assertAttachments(ownerId, dto.attachmentIds);

    return this.prisma.$transaction(async (tx) => {
      if (dto.attachmentIds) {
        await tx.wikiAttachment.deleteMany({ where: { pageId: id } });
        if (dto.attachmentIds.length) {
          await tx.wikiAttachment.createMany({
            data: dto.attachmentIds.map((attachmentId) => ({ pageId: id, attachmentId })),
          });
        }
      }
      return tx.wikiPage.update({
        where: { id },
        data: {
          title: dto.title,
          summary: dto.summary,
          contentMarkdown: dto.contentMarkdown,
          categoryId: dto.categoryId === undefined ? undefined : dto.categoryId,
          isPublished: dto.isPublished,
          position: dto.position,
          ...(dto.title && dto.title !== page.title
            ? { slug: await this.uniqueSlug('wikiPage', ownerId, dto.title, id) }
            : {}),
        },
        include: PAGE_INCLUDE,
      });
    });
  }

  async removePage(ownerId: string, id: string) {
    const page = await this.prisma.wikiPage.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!page) throw new NotFoundException('Página no encontrada');
    await this.prisma.wikiPage.delete({ where: { id } });
    return { ok: true };
  }

  // ---------------------------------------------------------------------------

  private async ownCategory(ownerId: string, id: string) {
    const c = await this.prisma.wikiCategory.findFirst({ where: { id, ownerId }, select: { id: true } });
    if (!c) throw new NotFoundException('Categoría no encontrada');
  }

  private async assertAttachments(ownerId: string, ids?: string[]) {
    if (!ids?.length) return;
    const c = await this.prisma.attachment.count({ where: { id: { in: ids }, uploaderId: ownerId } });
    if (c !== ids.length) throw new BadRequestException('Adjunto inválido');
  }

  private async uniqueSlug(
    model: 'wikiCategory' | 'wikiPage',
    ownerId: string,
    text: string,
    ignoreId?: string,
  ) {
    const base = slugify(text) || 'pagina';
    let candidate = base;
    let n = 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const delegate = (this.prisma as any)[model];
    while (
      await delegate.findFirst({
        where: { ownerId, slug: candidate, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${++n}`;
    }
    return candidate;
  }
}
