import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TasksModule } from './tasks/tasks.module';
import { WithdrawModule } from './withdraw/withdraw.module';
import { TelegramModule } from './telegram/telegram.module';
import { ScheduleModule } from '@nestjs/schedule';
import { RaffleModule } from './raffle/raffle.module';
import { CasinoModule } from './casino/casino.module';
import { PostsModule } from './posts/posts.module';
import { GiftsModule } from './gifts/gifts.module';
import { typeOrmConfig } from './config/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeOrmConfig()),
    AuthModule,
    UsersModule,
    TasksModule,
    WithdrawModule,
    TelegramModule,
    ScheduleModule.forRoot(),
    RaffleModule,
    CasinoModule,
    PostsModule,
    GiftsModule,
  ],
})
export class AppModule {}
