import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { CompleteTaskDto } from './dto';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async list(@CurrentUser() user: User) {
    const tasks = await this.tasksService.getAvailableForUser(user);
    return tasks.map((t) => ({
      id: t.id,
      type: t.type,
      link: t.link,
      reward: parseFloat(String(t.reward)),
      title: t.title,
    }));
  }

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  async complete(@CurrentUser() user: User, @Body() dto: CompleteTaskDto) {
    return this.tasksService.completeTask(user, dto.taskId);
  }
}
