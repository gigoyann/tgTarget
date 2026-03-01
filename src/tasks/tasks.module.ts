import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { TasksAdminController } from './tasks-admin.controller';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';

@Module({
  imports: [TypeOrmModule.forFeature([Task]), UsersModule, TelegramModule],
  controllers: [TasksController, TasksAdminController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
