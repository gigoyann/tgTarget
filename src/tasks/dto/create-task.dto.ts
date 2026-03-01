import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsEnum,
  Min,
} from 'class-validator';
import { TaskType } from '../entities/task.entity';

export class CreateTaskDto {
  @IsEnum(TaskType)
  type: TaskType;

  @IsString()
  link: string;

  @IsNumber()
  @Min(0)
  reward: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  completionLimit?: number | null;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  title?: string | null;
}
