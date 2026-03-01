import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from './entities/post.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
  ) {}

  async findAll(): Promise<Post[]> {
    return this.postRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findPublished(): Promise<Post[]> {
    return this.postRepo.find({
      where: { isPublished: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Post | null> {
    return this.postRepo.findOne({ where: { id } });
  }

  async create(dto: CreatePostDto): Promise<Post> {
    const post = this.postRepo.create({
      title: dto.title,
      excerpt: dto.excerpt,
      imageUrl: dto.imageUrl,
      badge: dto.badge ?? 'Новость',
      isPublished: dto.isPublished ?? true,
    });
    return this.postRepo.save(post);
  }

  async update(id: number, dto: UpdatePostDto): Promise<Post> {
    const post = await this.findOne(id);
    if (!post) throw new Error('Post not found');
    Object.assign(post, dto);
    return this.postRepo.save(post);
  }

  async remove(id: number): Promise<void> {
    await this.postRepo.delete(id);
  }
}
