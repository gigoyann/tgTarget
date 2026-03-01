import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import * as multer from 'multer';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { PostsService } from './posts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CreatePostDto, UpdatePostDto } from './dto';

const UPLOAD_DIR = join(process.cwd(), 'uploads');
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

@Controller('posts/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class PostsAdminController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  async listAll() {
    return this.postsService.findAll();
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_SIZE },
      fileFilter: (_req, file, cb) => {
        const allowed = /^image\/(jpeg|png|gif|webp)$/i.test(file.mimetype);
        if (allowed) cb(null, true);
        else cb(new Error('Только изображения: JPEG, PNG, GIF, WebP'), false);
      },
      storage: multer.diskStorage({
        destination: (_req, _file, cb) => {
          if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });
          cb(null, UPLOAD_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = file.originalname.replace(/^.+\./, '') || 'jpg';
          const safeExt = /^[a-z0-9]+$/i.test(ext) ? ext : 'jpg';
          const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${safeExt}`;
          cb(null, name);
        },
      }),
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File | undefined): { url: string } {
    if (!file) throw new BadRequestException('Файл не выбран');
    return { url: `/uploads/${file.filename}` };
  }

  @Post()
  async create(@Body() dto: CreatePostDto) {
    return this.postsService.create(dto);
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.postsService.remove(id);
    return { ok: true };
  }
}
