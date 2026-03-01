import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './entities/post.entity';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { PostsAdminController } from './posts-admin.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Post])],
  controllers: [PostsController, PostsAdminController],
  providers: [PostsService],
  exports: [PostsService],
})
export class PostsModule {}
