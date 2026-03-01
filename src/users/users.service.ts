import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto';
import { CompletedTaskRecord } from './entities/user.entity';

const REFERRAL_CODE_LENGTH = 8;
const REFERRAL_REWARD_PERCENT = 10;
/** Звёзд пригласившему за каждого приглашённого */
const REFERRAL_BONUS_REFERRER = 20;
/** Звёзд приглашённому при регистрации по ссылке */
const REFERRAL_BONUS_INVITED = 10;

function generateReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < REFERRAL_CODE_LENGTH; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async findById(id: number): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByTelegramId(telegramId: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { telegramId } });
  }

  async findOrCreateByTelegram(dto: CreateUserDto): Promise<{ user: User; created: boolean }> {
    let user = await this.findByTelegramId(dto.telegramId);
    if (user) {
      user.username = dto.username ?? user.username;
      user.firstName = dto.firstName ?? user.firstName;
      return { user: await this.userRepo.save(user), created: false };
    }
    let referralCode = generateReferralCode();
    while (await this.userRepo.findOne({ where: { referralCode } })) {
      referralCode = generateReferralCode();
    }
    user = this.userRepo.create({
      telegramId: dto.telegramId,
      username: dto.username ?? null,
      firstName: dto.firstName ?? null,
      referralCode,
    });
    return { user: await this.userRepo.save(user), created: true };
  }

  async findByReferralCode(code: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { referralCode: code } });
  }

  async addCompletedTask(
    userId: number,
    record: CompletedTaskRecord,
  ): Promise<void> {
    const user = await this.findById(userId);
    if (!user) return;
    const completed = Array.isArray(user.completedTasks) ? user.completedTasks : [];
    completed.push(record);
    user.completedTasks = completed;
    await this.userRepo.save(user);
  }

  async hasCompletedTask(userId: number, taskId: number): Promise<boolean> {
    const user = await this.findById(userId);
    if (!user || !Array.isArray(user.completedTasks)) return false;
    return user.completedTasks.some((r) => r.taskId === taskId);
  }

  /** Время начала перехода по ссылке (для задания click_link), если есть. */
  async getPendingLinkVisit(userId: number, taskId: number): Promise<Date | null> {
    const user = await this.findById(userId);
    if (!user?.pendingLinkVisits || typeof user.pendingLinkVisits !== 'object') return null;
    const startedAt = user.pendingLinkVisits[String(taskId)];
    if (!startedAt || typeof startedAt !== 'string') return null;
    const d = new Date(startedAt);
    return isNaN(d.getTime()) ? null : d;
  }

  async setPendingLinkVisit(userId: number, taskId: number, startedAt: Date): Promise<void> {
    const user = await this.findById(userId);
    if (!user) return;
    const prev = user.pendingLinkVisits && typeof user.pendingLinkVisits === 'object'
      ? { ...user.pendingLinkVisits }
      : {};
    prev[String(taskId)] = startedAt.toISOString();
    user.pendingLinkVisits = prev;
    await this.userRepo.save(user);
  }

  async clearPendingLinkVisit(userId: number, taskId: number): Promise<void> {
    const user = await this.findById(userId);
    if (!user?.pendingLinkVisits || typeof user.pendingLinkVisits !== 'object') return;
    const next = { ...user.pendingLinkVisits };
    delete next[String(taskId)];
    user.pendingLinkVisits = Object.keys(next).length ? next : null;
    await this.userRepo.save(user);
  }

  async addBalance(userId: number, amount: number): Promise<User> {
    const user = await this.findById(userId);
    if (!user) throw new Error('User not found');
    const current = parseFloat(String(user.balance));
    user.balance = String((current + amount).toFixed(2));
    return this.userRepo.save(user);
  }

  async deductBalance(userId: number, amount: number): Promise<User> {
    const user = await this.findById(userId);
    if (!user) throw new Error('User not found');
    const current = parseFloat(String(user.balance));
    if (current < amount) throw new Error('Insufficient balance');
    user.balance = String((current - amount).toFixed(2));
    return this.userRepo.save(user);
  }

  async addBalanceAndReferralReward(
    userId: number,
    amount: number,
  ): Promise<User> {
    const user = await this.addBalance(userId, amount);
    if (user.referredById) {
      const referralReward = (amount * REFERRAL_REWARD_PERCENT) / 100;
      await this.addBalance(user.referredById, referralReward);
    }
    return user;
  }

  async setReferredBy(userId: number, referrerId: number): Promise<void> {
    await this.userRepo.update(userId, { referredById: referrerId });
  }

  /** Начислить бонусы за приглашение: пригласившему REFERRAL_BONUS_REFERRER звёзд, приглашённому REFERRAL_BONUS_INVITED. */
  async applyReferralBonus(invitedUserId: number, referrerId: number): Promise<void> {
    await this.addBalance(referrerId, REFERRAL_BONUS_REFERRER);
    await this.addBalance(invitedUserId, REFERRAL_BONUS_INVITED);
  }

  async setConsents(
    userId: number,
    data: { acceptPolicy?: boolean; acceptBroadcast?: boolean },
  ): Promise<User> {
    const user = await this.findById(userId);
    if (!user) throw new Error('User not found');
    const updates: Partial<User> = {};
    if (data.acceptPolicy === true) updates.policyAcceptedAt = new Date();
    if (data.acceptBroadcast === true) updates.broadcastConsentAt = new Date();
    if (Object.keys(updates).length) Object.assign(user, updates);
    return this.userRepo.save(user);
  }

  getReferralRewardPercent(): number {
    return REFERRAL_REWARD_PERCENT;
  }

  /** Выбор до limit случайных пользователей (для розыгрыша). */
  async getRandomUsers(limit: number): Promise<User[]> {
    return this.userRepo
      .createQueryBuilder('user')
      .orderBy('RANDOM()')
      .take(limit)
      .getMany();
  }
}
