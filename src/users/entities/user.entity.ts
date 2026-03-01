import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Task } from '../../tasks/entities/task.entity';

export interface CompletedTaskRecord {
  taskId: number;
  date: string; // ISO date
  type: string;
  status: 'completed' | 'pending' | 'rejected';
  reward: number;
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 64, unique: true })
  telegramId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  username: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  firstName: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  balance: string;

  @Column({ type: 'jsonb', default: [] })
  completedTasks: CompletedTaskRecord[];

  /** Для заданий "переход по ссылке": taskId -> startedAt (ISO). Награда начисляется через 1 мин. */
  @Column({ type: 'jsonb', nullable: true })
  pendingLinkVisits: Record<string, string> | null;

  @Column({ type: 'varchar', length: 32, unique: true })
  referralCode: string;

  @Column({ nullable: true })
  referredById: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  policyAcceptedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  broadcastConsentAt: Date | null;

  @ManyToOne(() => User, (u) => u.referrals, { nullable: true })
  @JoinColumn({ name: 'referredById' })
  referredBy: User | null;

  @OneToMany(() => User, (u) => u.referredBy)
  referrals: User[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
