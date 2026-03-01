import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as User | undefined;
    if (!user) return false;

    const adminIds = this.config.get<string>('ADMIN_TELEGRAM_IDS');
    if (!adminIds) return false;

    const ids = adminIds.split(',').map((s) => s.trim());
    if (ids.includes(user.telegramId)) return true;

    throw new ForbiddenException('Admin only');
  }
}
