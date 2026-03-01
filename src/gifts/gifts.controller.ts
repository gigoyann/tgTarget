import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { GiftsService } from './gifts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { PurchaseGiftDto } from './dto';

@Controller('gifts')
export class GiftsController {
  constructor(private readonly giftsService: GiftsService) {}

  /** Каталог активных подарков */
  @Get()
  async list() {
    return this.giftsService.listActive();
  }

  /** Купить подарок (списание с баланса, создание заказа) */
  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  async purchase(@CurrentUser() user: User, @Body() dto: PurchaseGiftDto) {
    return this.giftsService.purchase(
      user,
      dto.giftId,
      dto.recipientTelegramId,
    );
  }

  /** Мои заказы подарков */
  @Get('my-orders')
  @UseGuards(JwtAuthGuard)
  async myOrders(@CurrentUser() user: User) {
    return this.giftsService.getOrdersByUser(user.id);
  }
}
