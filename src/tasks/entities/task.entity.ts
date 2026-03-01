import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum TaskType {
  VIEW_CHANNEL = 'view_channel',
  SUBSCRIBE = 'subscribe',
  CLICK_LINK = 'click_link',
}

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: TaskType,
  })
  type: TaskType;

  @Column({ type: 'varchar', length: 2048 })
  link: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  reward: string;

  @Column({ type: 'int', default: 0 })
  completionCount: number;

  @Column({ type: 'int', nullable: true })
  completionLimit: number | null; // null = без лимита

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'varchar', length: 512, nullable: true })
  title: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
