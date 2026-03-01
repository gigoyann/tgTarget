import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gift } from './entities/gift.entity';
import { GiftOrder } from './entities/gift-order.entity';
import { GiftsService } from './gifts.service';
import { GiftsController } from './gifts.controller';
import { GiftsAdminController } from './gifts-admin.controller';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Gift, GiftOrder]),
    UsersModule,
    TelegramModule,
  ],
  controllers: [GiftsController, GiftsAdminController],
  providers: [GiftsService],
  exports: [GiftsService],
})
export class GiftsModule {}
