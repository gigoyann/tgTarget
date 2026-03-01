import { IsString, IsOptional, IsBoolean, MaxLength } from 'class-validator';

export class CreatePostDto {
  @IsString()
  @MaxLength(512)
  title: string;

  @IsString()
  excerpt: string;

  @IsString()
  @MaxLength(2048)
  imageUrl: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  badge?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
