import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WikiService } from './wiki.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateCategoryDto,
  CreateCategorySchema,
  CreatePageDto,
  CreatePageSchema,
  UpdateCategoryDto,
  UpdateCategorySchema,
  UpdatePageDto,
  UpdatePageSchema,
  WikiQueryDto,
  WikiQuerySchema,
} from './wiki.dto';

@ApiTags('wikiper')
@ApiBearerAuth()
@Controller('wiki')
export class WikiController {
  constructor(private readonly wiki: WikiService) {}

  // Categorías
  @Get('categories')
  @RequirePermissions('wiki:read')
  listCategories(@CurrentUser('id') uid: string) {
    return this.wiki.listCategories(uid);
  }

  @Post('categories')
  @RequirePermissions('wiki:create')
  createCategory(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreateCategorySchema)) dto: CreateCategoryDto,
  ) {
    return this.wiki.createCategory(uid, dto);
  }

  @Patch('categories/:id')
  @RequirePermissions('wiki:update')
  updateCategory(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateCategorySchema)) dto: UpdateCategoryDto,
  ) {
    return this.wiki.updateCategory(uid, id, dto);
  }

  @Delete('categories/:id')
  @RequirePermissions('wiki:delete')
  removeCategory(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.wiki.removeCategory(uid, id);
  }

  // Páginas
  @Get('pages')
  @RequirePermissions('wiki:read')
  listPages(
    @CurrentUser('id') uid: string,
    @Query(new ZodValidationPipe(WikiQuerySchema)) q: WikiQueryDto,
  ) {
    return this.wiki.listPages(uid, q);
  }

  @Get('pages/:slug')
  @RequirePermissions('wiki:read')
  getPage(@CurrentUser('id') uid: string, @Param('slug') slug: string) {
    return this.wiki.getPageBySlug(uid, slug);
  }

  @Post('pages')
  @RequirePermissions('wiki:create')
  createPage(
    @CurrentUser('id') uid: string,
    @Body(new ZodValidationPipe(CreatePageSchema)) dto: CreatePageDto,
  ) {
    return this.wiki.createPage(uid, dto);
  }

  @Patch('pages/:id')
  @RequirePermissions('wiki:update')
  updatePage(
    @CurrentUser('id') uid: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePageSchema)) dto: UpdatePageDto,
  ) {
    return this.wiki.updatePage(uid, id, dto);
  }

  @Delete('pages/:id')
  @RequirePermissions('wiki:delete')
  removePage(@CurrentUser('id') uid: string, @Param('id') id: string) {
    return this.wiki.removePage(uid, id);
  }
}
