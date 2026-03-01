import { Module } from '@nestjs/common';
import { CasinoController } from './casino.controller';
import { CasinoService } from './casino.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [CasinoController],
  providers: [CasinoService],
})
export class CasinoModule {}
