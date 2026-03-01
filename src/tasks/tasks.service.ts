import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskType } from './entities/task.entity';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';
import { CreateTaskDto, UpdateTaskDto } from './dto';
import { CompletedTaskRecord } from '../users/entities/user.entity';

/** Из ссылки на канал (t.me/ChannelName или @ChannelName) извлекает chat_id для API. */
function parseChannelFromLink(link: string): string | null {
  const trimmed = link.trim();
  if (/^@[\w]+/.test(trimmed)) return trimmed;
  const match = trimmed.match(/t\.me\/([a-zA-Z0-9_]+)/i);
  if (match) return `@${match[1]}`;
  return null;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
  ) {}

  async create(dto: CreateTaskDto): Promise<Task> {
    const task = this.taskRepo.create({
      type: dto.type,
      link: dto.link,
      reward: String(dto.reward),
      completionLimit: dto.completionLimit ?? null,
      isActive: dto.isActive ?? true,
      title: dto.title ?? null,
    });
    return this.taskRepo.save(task);
  }

  async update(id: number, dto: UpdateTaskDto): Promise<Task> {
    const task = await this.taskRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    Object.assign(task, dto);
    if (dto.reward !== undefined) task.reward = String(dto.reward);
    return this.taskRepo.save(task);
  }

  async findActive(): Promise<Task[]> {
    return this.taskRepo.find({
      where: { isActive: true },
      order: { id: 'DESC' },
    });
  }

  async findAll(): Promise<Task[]> {
    return this.taskRepo.find({ order: { id: 'DESC' } });
  }

  async findById(id: number): Promise<Task | null> {
    return this.taskRepo.findOne({ where: { id } });
  }

  /**
   * Список заданий для пользователя: только активные и не достигнувшие лимита.
   */
  async getAvailableForUser(user: User): Promise<Task[]> {
    const active = await this.findActive();
    const result: Task[] = [];
    for (const task of active) {
      const atLimit =
        task.completionLimit != null &&
        task.completionCount >= task.completionLimit;
      if (atLimit) continue;
      const alreadyDone = await this.usersService.hasCompletedTask(
        user.id,
        task.id,
      );
      if (!alreadyDone) result.push(task);
    }
    return result;
  }

  /**
   * Выполнение задания: проверка лимита, дубликата, для подписки — проверка через getChatMember, начисление награды.
   */
  async completeTask(user: User, taskId: number): Promise<{ reward: number }> {
    const task = await this.findById(taskId);
    if (!task) throw new NotFoundException('Task not found');
    if (!task.isActive) throw new BadRequestException('Task is not active');

    if (
      task.completionLimit != null &&
      task.completionCount >= task.completionLimit
    ) {
      throw new BadRequestException('Task completion limit reached');
    }

    const alreadyDone = await this.usersService.hasCompletedTask(user.id, taskId);
    if (alreadyDone) {
      throw new BadRequestException('Task already completed');
    }

    if (task.type === TaskType.SUBSCRIBE) {
      const chatId = parseChannelFromLink(task.link);
      if (!chatId) {
        throw new BadRequestException(
          'Неверная ссылка на канал. Укажите ссылку вида t.me/ChannelName или @ChannelName',
        );
      }
      const isMember = await this.telegramService.isChatMember(chatId, user.telegramId);
      if (!isMember) {
        throw new BadRequestException(
          'Сначала подпишитесь на канал, затем нажмите «Выполнено» снова.',
        );
      }
    }

    const LINK_VISIT_REWARD_DELAY_SEC = 60;

    if (task.type === TaskType.CLICK_LINK) {
      const startedAt = await this.usersService.getPendingLinkVisit(user.id, task.id);
      const now = new Date();
      if (!startedAt) {
        await this.usersService.setPendingLinkVisit(user.id, task.id, now);
        throw new BadRequestException(
          'Перейдите по ссылке и оставайтесь на странице не менее 1 минуты, затем нажмите «Выполнено» снова.',
        );
      }
      const elapsedSec = (now.getTime() - startedAt.getTime()) / 1000;
      if (elapsedSec < LINK_VISIT_REWARD_DELAY_SEC) {
        const waitSec = Math.ceil(LINK_VISIT_REWARD_DELAY_SEC - elapsedSec);
        throw new BadRequestException(
          `Подождите ещё ${waitSec} сек. на странице по ссылке, затем нажмите «Выполнено» снова.`,
        );
      }
      await this.usersService.clearPendingLinkVisit(user.id, task.id);
    }

    const reward = parseFloat(String(task.reward));

    const record: CompletedTaskRecord = {
      taskId: task.id,
      date: new Date().toISOString(),
      type: task.type,
      status: 'completed',
      reward,
    };

    await this.usersService.addCompletedTask(user.id, record);
    await this.usersService.addBalanceAndReferralReward(user.id, reward);

    task.completionCount += 1;
    await this.taskRepo.save(task);

    return { reward };
  }
}
