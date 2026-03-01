import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WithdrawService } from './withdraw.service';
import { WithdrawController } from './withdraw.controller';
import { WithdrawAdminController } from './withdraw-admin.controller';
import { WithdrawRequest } from './entities/withdraw.entity';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WithdrawRequest]),
    UsersModule,
    TelegramModule,
  ],
  controllers: [WithdrawController, WithdrawAdminController],
  providers: [WithdrawService],
})
export class WithdrawModule {}
