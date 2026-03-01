import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';
import { Gift } from './entities/gift.entity';
import { GiftOrder, GiftOrderStatus } from './entities/gift-order.entity';
import { CreateGiftDto, UpdateGiftDto } from './dto';

@Injectable()
export class GiftsService {
  constructor(
    @InjectRepository(Gift)
    private readonly giftRepo: Repository<Gift>,
    @InjectRepository(GiftOrder)
    private readonly orderRepo: Repository<GiftOrder>,
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
  ) {}

  /** Список активных подарков для каталога */
  async listActive(): Promise<Gift[]> {
    return this.giftRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  /** Все подарки (админ) */
  async listAll(): Promise<Gift[]> {
    return this.giftRepo.find({
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Gift | null> {
    return this.giftRepo.findOne({ where: { id } });
  }

  async create(dto: CreateGiftDto): Promise<Gift> {
    const gift = this.giftRepo.create({
      name: dto.name,
      priceStars: String(dto.priceStars),
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      isActive: dto.isActive ?? true,
      sortOrder: dto.sortOrder ?? 0,
    });
    return this.giftRepo.save(gift);
  }

  async update(id: number, dto: UpdateGiftDto): Promise<Gift> {
    const gift = await this.findOne(id);
    if (!gift) throw new BadRequestException('Подарок не найден');
    if (dto.name != null) gift.name = dto.name;
    if (dto.priceStars != null) gift.priceStars = String(dto.priceStars);
    if (dto.description !== undefined) gift.description = dto.description ?? null;
    if (dto.imageUrl !== undefined) gift.imageUrl = dto.imageUrl ?? null;
    if (dto.isActive !== undefined) gift.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) gift.sortOrder = dto.sortOrder;
    return this.giftRepo.save(gift);
  }

  async remove(id: number): Promise<void> {
    await this.giftRepo.delete(id);
  }

  /** Покупка подарка: списание с баланса и создание заказа */
  async purchase(
    user: User,
    giftId: number,
    recipientTelegramId?: string,
  ): Promise<GiftOrder> {
    const gift = await this.findOne(giftId);
    if (!gift || !gift.isActive) {
      throw new BadRequestException('Подарок не найден или недоступен');
    }
    const price = parseFloat(String(gift.priceStars));
    const balance = parseFloat(String(user.balance));
    if (balance < price) {
      throw new BadRequestException(
        `Недостаточно звёзд. Нужно: ${price}, на балансе: ${balance.toFixed(0)}`,
      );
    }
    await this.usersService.deductBalance(user.id, price);
    const order = this.orderRepo.create({
      userId: user.id,
      giftId: gift.id,
      status: 'pending',
      recipientTelegramId: recipientTelegramId ?? user.telegramId,
    });
    return this.orderRepo.save(order);
  }

  /** Заказы текущего пользователя */
  async getOrdersByUser(userId: number): Promise<GiftOrder[]> {
    return this.orderRepo.find({
      where: { userId: userId },
      relations: ['gift'],
      order: { createdAt: 'DESC' },
    });
  }

  /** Все заказы (админ), опционально по статусу */
  async getOrders(status?: GiftOrderStatus): Promise<GiftOrder[]> {
    const qb = this.orderRepo
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.gift', 'gift')
      .leftJoinAndSelect('o.user', 'user')
      .orderBy('o.createdAt', 'DESC');
    if (status) {
      qb.andWhere('o.status = :status', { status });
    }
    return qb.getMany();
  }

  /** Отметить заказ как «подарок отправлен» и опционально уведомить пользователя в Telegram */
  async markOrderSent(orderId: number, notifyUser = true): Promise<GiftOrder> {
    const order = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: ['gift', 'user'],
    });
    if (!order) throw new BadRequestException('Заказ не найден');
    if (order.status === 'sent') {
      throw new BadRequestException('Заказ уже отмечен как отправленный');
    }
    order.status = 'sent';
    order.sentAt = new Date();
    await this.orderRepo.save(order);
    if (notifyUser && order.user?.telegramId) {
      const giftName = order.gift?.name ?? 'Подарок';
      await this.telegramService.sendMessage(
        order.user.telegramId,
        `🎁 Ваш подарок «${giftName}» отправлен! Спасибо, что с нами.`,
      );
    }
    return order;
  }
}
