import { IsString, IsOptional } from 'class-validator';

export class CreateUserDto {
  @IsString()
  telegramId: string;

  @IsString()
  @IsOptional()
  username?: string | null;

  @IsString()
  @IsOptional()
  firstName?: string | null;
}
