import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateConsentDto {
  @IsOptional()
  @IsBoolean()
  acceptPolicy?: boolean;

  @IsOptional()
  @IsBoolean()
  acceptBroadcast?: boolean;
}
