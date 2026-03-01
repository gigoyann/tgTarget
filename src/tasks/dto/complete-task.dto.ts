import { IsNumber, Min } from 'class-validator';

export class CompleteTaskDto {
  @IsNumber()
  @Min(1)
  taskId: number;
}
