import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { WithdrawService } from './withdraw.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('withdraw/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class WithdrawAdminController {
  constructor(private readonly withdrawService: WithdrawService) {}

  @Get()
  async list(@Query('status') status?: 'pending' | 'approved' | 'rejected') {
    return this.withdrawService.getAdminList(status);
  }

  @Post(':id/approve')
  async approve(@Param('id') id: string, @CurrentUser() user: User) {
    return this.withdrawService.approve(parseInt(id, 10), user);
  }

  @Post(':id/reject')
  async reject(@Param('id') id: string, @CurrentUser() user: User) {
    return this.withdrawService.reject(parseInt(id, 10), user);
  }
}
