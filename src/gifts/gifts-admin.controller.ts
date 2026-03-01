import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { GiftsService } from './gifts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CreateGiftDto, UpdateGiftDto } from './dto';
import { GiftOrderStatus } from './entities/gift-order.entity';

@Controller('gifts/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class GiftsAdminController {
  constructor(private readonly giftsService: GiftsService) {}

  @Get()
  async listGifts() {
    return this.giftsService.listAll();
  }

  @Post()
  async createGift(@Body() dto: CreateGiftDto) {
    return this.giftsService.create(dto);
  }

  @Put(':id')
  async updateGift(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGiftDto,
  ) {
    return this.giftsService.update(id, dto);
  }

  @Delete(':id')
  async removeGift(@Param('id', ParseIntPipe) id: number) {
    await this.giftsService.remove(id);
    return { ok: true };
  }

  /** Список заказов подарков (опционально только pending) */
  @Get('orders')
  async listOrders(@Query('status') status?: GiftOrderStatus) {
    return this.giftsService.getOrders(status);
  }

  /** Отметить заказ как отправленный и уведомить пользователя в Telegram */
  @Post('orders/:id/sent')
  async markOrderSent(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { notifyUser?: boolean },
  ) {
    return this.giftsService.markOrderSent(id, body.notifyUser !== false);
  }
}
