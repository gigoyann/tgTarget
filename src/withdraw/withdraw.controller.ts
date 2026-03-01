import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { WithdrawService } from './withdraw.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { WithdrawRequestDto } from './dto/withdraw-request.dto';

@Controller('withdraw')
export class WithdrawController {
  constructor(private readonly withdrawService: WithdrawService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async request(@CurrentUser() user: User, @Body() dto: WithdrawRequestDto) {
    return this.withdrawService.requestWithdraw(user, dto);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  async history(@CurrentUser() user: User) {
    return this.withdrawService.getUserHistory(user.id);
  }
}
