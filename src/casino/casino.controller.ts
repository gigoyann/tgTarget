import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CasinoService, CasinoPlayResult } from './casino.service';
import { PlayCasinoDto } from './dto/play-casino.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('casino')
export class CasinoController {
  constructor(private readonly casinoService: CasinoService) {}

  @Post('play')
  @UseGuards(JwtAuthGuard)
  async play(@CurrentUser() user: User, @Body() dto: PlayCasinoDto): Promise<CasinoPlayResult> {
    return this.casinoService.play(user.id, dto.game, dto.bet, dto.choice);
  }
}
